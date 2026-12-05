// The five views. Each function renders into the <main> element and wires its own events.

import { EXAM_FACTS, FIELDS, FIELD_MAP, SUBJECTS, SUBJECT_MAP } from "./data.js";
import * as store from "./store.js";
import { aiRequest, courseOptions, esc, firstLine, md, toast } from "./ui.js";

const LETTERS = ["A", "B", "C", "D"];

function fieldChoices() {
  const field = FIELD_MAP[store.state.profile.fieldId];
  return field ? field.subjects.map((id) => SUBJECT_MAP[id]) : SUBJECTS;
}

function aiBanner() {
  const ai = store.state.ai;
  if (!ai.configured) {
    return `<p class="note warn">AI is not configured yet — tools show sample output. Add
      <span class="mono">OPENROUTER_API_KEY</span> to <span class="mono">.env.local</span> and restart
      the server.</p>`;
  }
  return `<p class="note ok">AI connected · ${ai.models.length} free models available.</p>`;
}

function planRow(index, brand, title, body, href, cta) {
  return `<li>
    <span class="num${brand ? " brand" : ""}">${index}</span>
    <div class="plan-body">
      <strong>${esc(title)}</strong>
      <p>${esc(body)}</p>
    </div>
    <a class="btn outline sm" href="${href}">${esc(cta)}</a>
  </li>`;
}

/* ============================== Dashboard ============================== */

export function dashboard(root) {
  const render = () => {
    const p = store.state.profile;
    const field = FIELD_MAP[p.fieldId];
    const days = store.daysUntil(p.examDate);
    const due = store.dueCards().length;

    const subjects = (field ? field.subjects : []).map((id) => {
      const entry = store.state.progress[id];
      return {
        id,
        meta: SUBJECT_MAP[id],
        score: store.mastery(id),
        answered: entry ? entry.answered : 0,
      };
    });

    const tested = subjects.filter((s) => s.answered >= 3);
    const weakest = [...tested].sort((a, b) => a.score - b.score)[0];
    const strongest = [...tested].sort((a, b) => b.score - a.score)[0];

    const subjectCards = subjects
      .map(
        (s) => `<div class="card tight">
          <div class="subject">
            <div class="subject-top">
              <div>
                <strong>${esc(s.meta.name)}</strong>
                <div class="dari">${esc(s.meta.dari)}</div>
              </div>
              <span class="pct">${s.answered > 0 ? s.score + "%" : "new"}</span>
            </div>
            <div class="bar"><i style="width:${s.score}%"></i></div>
            <div class="tiny">${s.answered > 0 ? s.answered + " questions answered" : "Not practised yet"}</div>
            <div class="links">
              <a href="#/tutor?subject=${s.id}">Ask tutor</a>
              <a href="#/practice?subject=${s.id}">Practise</a>
            </div>
          </div>
        </div>`,
      )
      .join("");

    const fieldChips = FIELDS.map(
      (f) => `<button type="button" class="chip${p.fieldId === f.id ? " active" : ""}" data-field="${f.id}">
        <strong><span aria-hidden="true">${f.icon}</span> ${esc(f.name)}</strong>
        <small>${esc(f.dari)}</small>
      </button>`,
    ).join("");

    const today = new Date().toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    root.innerHTML = `
      <div class="stack">
        <header class="split">
          <div>
            <p class="kicker">${esc(today)}</p>
            <h1>${p.name ? `Salaam, ${esc(p.name.split(" ")[0])}.` : "Your Kankoor year, organised."}</h1>
            <p class="lede">Summarise a lesson, turn it into flashcards, then test yourself on
              exam-style questions — all in one place, built around your field.</p>
          </div>
          <div class="countdown">
            <p class="kicker">Days to Kankoor</p>
            <b>${days !== null && days >= 0 ? days : "—"}</b>
            <p class="tiny">${p.examDate ? esc(store.formatDate(p.examDate)) : "Set your date"}</p>
          </div>
        </header>

        <div class="grid2">
          <section class="card">
            <h2>Your exam plan</h2>
            <p class="tiny" style="margin-bottom:14px">Saved on this device only.</p>

            <div class="grid-2">
              <label class="field"><span>Your name</span>
                <input type="text" id="name" placeholder="e.g. Ahmad" value="${esc(p.name)}" />
              </label>
              <label class="field"><span>Exam date</span>
                <input type="date" id="examDate" value="${esc(p.examDate)}" />
              </label>
            </div>

            <p class="field"><span>Your field</span></p>
            <div class="chips">${fieldChips}</div>

            ${
              field
                ? `<p class="note info" style="margin-top:12px">${esc(field.summary)} Competition:
                    <strong>${esc(field.competition)}</strong>.</p>`
                : ""
            }
          </section>

          <section class="card">
            <h2>Do this today</h2>
            <p class="tiny" style="margin-bottom:14px">Three small wins beat one long session.</p>
            <ul class="plan">
              ${planRow(
                1,
                due > 0,
                due > 0 ? `Review ${due} due flashcard${due === 1 ? "" : "s"}` : "Start your first deck",
                due > 0
                  ? "Spaced repetition keeps yesterday's facts fresh."
                  : "Paste a lesson into the builder and let it make the cards.",
                "#/flashcards",
                due > 0 ? "Review now" : "Build a deck",
              )}
              ${planRow(
                2,
                false,
                weakest ? `Re-test ${weakest.meta.name}` : "Take a first practice test",
                weakest
                  ? `You are at ${weakest.score}% here — the fastest points to gain.`
                  : "Five questions show where you actually stand.",
                "#/practice",
                "Practise",
              )}
              ${planRow(
                3,
                false,
                "Summarise one lesson",
                "A one-page summary is the fastest way to revise a whole chapter later.",
                "#/summarize",
                "Summarise",
              )}
            </ul>
            ${
              strongest
                ? `<p class="note ok" style="margin-top:14px">Strongest so far:
                    <strong>${esc(strongest.meta.name)}</strong> at ${strongest.score}%. Keep it warm
                    with a short review every few days.</p>`
                : ""
            }
            <div style="margin-top:14px">${aiBanner()}</div>
          </section>
        </div>

        ${
          field
            ? `<section>
                <div class="section-head">
                  <div>
                    <h2>${esc(field.name)} subjects</h2>
                    <p class="tiny">${field.subjects.length} papers in this year's Kankoor for your field.</p>
                  </div>
                  <span class="badge brand">${esc(field.dari)}</span>
                </div>
                <div class="grid-3">${subjectCards}</div>
              </section>`
            : `<section class="card">
                <p class="muted" style="font-size:14px">Pick your field above and your exam subjects —
                  with progress and revision targets — appear here.</p>
                <div class="grid-3" style="margin-top:16px">
                  ${EXAM_FACTS.map(
                    (f) => `<div class="stat"><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`,
                  ).join("")}
                </div>
              </section>`
        }

        <section>
          <div class="section-head">
            <div>
              <h2>The four tools</h2>
              <p class="tiny">Each one targets a different step of studying.</p>
            </div>
          </div>
          <div class="grid-2">
            ${[
              ["Tutor", "Ask about any concept and get a step-by-step explanation.", "#/tutor", "Open tutor"],
              ["Summarise", "Paste a chapter: key points, exam traps, a memory hook.", "#/summarize", "Summarise a lesson"],
              ["Flashcards", "Turn a summary into cards and review with spaced repetition.", "#/flashcards", "Start memorising"],
              ["Practice", "Exam-style multiple choice questions with explanations.", "#/practice", "Take a test"],
            ]
              .map(
                ([title, body, href, cta]) => `<a class="card link" href="${href}" style="display:block;color:inherit;text-decoration:none">
                  <p class="card-title">${title}</p>
                  <p class="muted" style="font-size:13px;margin-top:4px">${body}</p>
                  <p style="margin-top:14px;color:var(--brand-700);font-size:13px;font-weight:500">${cta} →</p>
                </a>`,
              )
              .join("")}
          </div>
        </section>

        <p class="tiny" style="text-align:center;max-width:64ch;margin:0 auto">
          Kankoor Exam Assistant · first draft. Content is AI-generated study support — always check it
          against your textbook and teacher.
        </p>
      </div>`;

    const nameInput = root.querySelector("#name");
    nameInput.addEventListener("input", () => {
      store.state.profile.name = nameInput.value;
      store.saveProfile();
    });

    const dateInput = root.querySelector("#examDate");
    dateInput.addEventListener("change", () => {
      store.state.profile.examDate = dateInput.value;
      store.saveProfile();
      render();
    });

    root.querySelectorAll("[data-field]").forEach((chip) => {
      chip.addEventListener("click", () => {
        store.state.profile.fieldId = chip.dataset.field;
        store.saveProfile();
        render();
      });
    });
  };

  render();
}

/* ============================== Tutor ============================== */

let tutorSubject = "";
let tutorError = "";
let tutorBusy = false;
let tutorDemo = false;

export function tutor(root) {
  const choices = fieldChoices();
  const render = () => {
    const field = FIELD_MAP[store.state.profile.fieldId];
    const messages = store.state.chat;

    const body =
      messages.length === 0
        ? `<div class="card">
            <p class="card-title">How to use the tutor</p>
            <p class="muted" style="font-size:13.5px">Paste a paragraph from your book and ask it to
              explain, or start from one of these:</p>
            <div class="grid-2" style="margin-top:14px">
              ${[
                "Explain this topic from the beginning, with an example.",
                "Give me the 5 facts from this chapter that exam questions use most.",
                "I keep forgetting this. Build me a memory hook.",
                "Ask me 3 questions to check if I really understand it.",
              ]
                .map(
                  (s) =>
                    `<button type="button" class="chip" data-starter="${esc(s)}"><strong>${esc(s)}</strong></button>`,
                )
                .join("")}
            </div>
            <p class="tiny" style="margin-top:14px">Tip: name the chapter and the subject —
              “Chapter 4, refraction, Physics” gets a much better answer.</p>
          </div>`
        : `<div class="chat" id="chat">
            ${messages
              .map(
                (m) => `<div class="msg ${m.role}">
                  <div class="bubble" dir="auto">${m.role === "assistant" ? md(m.content) : esc(m.content)}</div>
                </div>`,
              )
              .join("")}
            ${
              tutorBusy
                ? `<div class="msg ai"><div class="bubble"><span class="loading-line">
                     <span class="spinner dark"></span> Thinking…</span></div></div>`
                : ""
            }
          </div>`;

    root.innerHTML = `
      <div class="stack">
        <header class="split">
          <div>
            <p class="kicker">Tutor</p>
            <h1>Ask about any lesson</h1>
            <p class="lede">Explain it simply, work through an example, or check your understanding —
              in English, Dari or Pashto.</p>
          </div>
          ${messages.length ? `<button type="button" class="btn outline sm" id="clear">New conversation</button>` : ""}
        </header>

        <div class="card tight">
          <div class="row">
            <span class="kicker">Subject</span>
            <select class="select-inline" id="subject">
              <option value="">All subjects</option>
              ${courseOptions(choices, tutorSubject)}
            </select>
            ${field ? `<span class="badge brand">${esc(field.name)}</span>` : ""}
          </div>
        </div>

        ${body}
        ${tutorDemo ? `<p class="note ok">Demo response — no API key is configured, so this is sample text.</p>` : ""}
        ${tutorError ? `<p class="note warn">${esc(tutorError)}</p>` : ""}

        <div class="composer">
          <textarea id="input" rows="1" dir="auto"
            placeholder="Type your question, or paste a paragraph from your book…"></textarea>
          <button type="button" class="btn" id="send">Send</button>
        </div>
      </div>`;

    root.querySelector("#subject").addEventListener("change", (e) => {
      tutorSubject = e.target.value;
      document.getElementById("input")?.focus();
    });

    root.querySelectorAll("[data-starter]").forEach((btn) => {
      btn.addEventListener("click", () => void send(btn.dataset.starter));
    });

    const clear = root.querySelector("#clear");
    if (clear) {
      clear.addEventListener("click", () => {
        store.state.chat = [];
        store.saveChat();
        tutorDemo = false;
        render();
      });
    }

    const input = root.querySelector("#input");
    const sendBtn = root.querySelector("#send");

    const submit = () => {
      const value = input.value;
      input.value = "";
      input.style.height = "auto";
      void send(value);
    };

    sendBtn.addEventListener("click", submit);
    sendBtn.disabled = tutorBusy;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    });
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 160) + "px";
    });

    const chatEl = root.querySelector("#chat");
    if (chatEl) chatEl.lastElementChild?.scrollIntoView({ block: "nearest" });
    input.focus({ preventScroll: true });
  };

  async function send(text) {
    const question = String(text || "").trim();
    if (!question || tutorBusy) return;

    tutorError = "";
    tutorBusy = true;
    store.state.chat.push({ role: "user", content: question });
    store.saveChat();
    render();

    try {
      const data = await aiRequest({
        task: "chat",
        subject: tutorSubject,
        field: store.state.profile.fieldId,
        messages: store.state.chat,
      });
      store.state.chat.push({ role: "assistant", content: data.text });
      store.saveChat();
      tutorDemo = Boolean(data.demo);
    } catch (err) {
      tutorError = err.message;
      // drop the unanswered question so the student can retry
      store.state.chat = store.state.chat.slice(0, -1);
      store.saveChat();
    } finally {
      tutorBusy = false;
      render();
    }
  }

  render();
}

/* ============================== Summarise ============================== */

let sumText = "";
let sumSubject = "";
let sumLanguage = "english";
let sumBusy = false;
let sumCardsBusy = false;
let sumError = "";
let sumNotice = "";
let sumDemo = false;

export function summarize(root) {
  const choices = fieldChoices();

  const render = () => {
    const summary = store.state.summary;
    const field = FIELD_MAP[store.state.profile.fieldId];

    root.innerHTML = `
      <div class="stack">
        <header>
          <p class="kicker">Summarise</p>
          <h1>Turn a chapter into one page</h1>
          <p class="lede">Paste the lesson text — key points, exam traps and a memory hook come back in
            seconds. Then convert it straight into flashcards.</p>
        </header>

        <div class="grid2">
          <section class="card">
            <h2>Your material</h2>
            <p class="tiny" style="margin-bottom:14px">Paste text from your book or your own notes.</p>

            <div class="grid-2">
              <label class="field"><span>Subject</span>
                <select id="subject">
                  <option value="">Not sure / mixed</option>
                  ${courseOptions(choices, sumSubject)}
                </select>
              </label>
              <label class="field"><span>Summary language</span>
                <select id="language">
                  <option value="english"${sumLanguage === "english" ? " selected" : ""}>English</option>
                  <option value="dari"${sumLanguage === "dari" ? " selected" : ""}>Dari (دری)</option>
                </select>
              </label>
            </div>

            <textarea id="source" rows="14" dir="auto"
              placeholder="Paste a lesson, a chapter or your class notes here…">${esc(sumText)}</textarea>

            <div class="row" style="justify-content:space-between;margin-top:8px">
              <span class="tiny">${sumText.trim() ? sumText.trim().length.toLocaleString() + " characters" : "Empty"}${
                sumText.length > 12000 ? " · only the first 12,000 are read" : ""
              }</span>
              <span class="btn-row">
                <button type="button" class="btn outline sm" id="clear">Clear</button>
                <button type="button" class="btn" id="run" ${sumBusy ? "disabled" : ""}>
                  ${sumBusy ? '<span class="spinner"></span> Summarising…' : "Summarise"}
                </button>
              </span>
            </div>

            <p class="note info" style="margin-top:14px">Kankoor books are mostly scanned PDFs.
              Photo/PDF import with OCR is on the roadmap — for now, copy the text or type the important
              paragraphs.</p>
          </section>

          <section class="card">
            <div class="section-head" style="margin-bottom:10px">
              <div>
                <h2>Summary</h2>
                <p class="tiny">${summary && summary.createdAt ? "Last summary is kept on this device." : "Nothing yet."}</p>
              </div>
              ${summary ? '<span class="badge brand">Ready</span>' : ""}
            </div>

            ${
              summary
                ? `<div id="result" style="max-height:32rem;overflow:auto;padding-right:4px">${md(summary.text)}</div>
                   <div class="btn-row" style="border-top:1px solid var(--sand-200);margin-top:14px;padding-top:12px">
                     <button type="button" class="btn sm" id="cards" ${sumCardsBusy ? "disabled" : ""}>
                       ${sumCardsBusy ? '<span class="spinner"></span> Building cards…' : "Make flashcards from this"}
                     </button>
                     <button type="button" class="btn outline sm" id="copy">Copy</button>
                     <a class="btn ghost sm" href="#/flashcards">Go to flashcards</a>
                   </div>`
                : `<div class="empty">
                     <h3>No summary yet</h3>
                     <p>Paste a lesson on the left and press Summarise. You get key points, exam traps,
                       a memory hook and likely questions.</p>
                   </div>`
            }

            ${sumDemo ? '<p class="note ok" style="margin-top:12px">Demo response — no API key is configured.</p>' : ""}
            ${sumNotice ? `<p class="note ok" style="margin-top:12px">${esc(sumNotice)}</p>` : ""}
            ${sumError ? `<p class="note warn" style="margin-top:12px">${esc(sumError)}</p>` : ""}
            ${
              store.state.cards.length
                ? `<p class="tiny" style="margin-top:12px">Your deck has ${store.state.cards.length} card${
                    store.state.cards.length === 1 ? "" : "s"
                  } in total.</p>`
                : ""
            }
          </section>
        </div>
      </div>`;

    const source = root.querySelector("#source");
    source.addEventListener("input", () => {
      sumText = source.value;
    });

    root.querySelector("#subject").addEventListener("change", (e) => {
      sumSubject = e.target.value;
    });
    root.querySelector("#language").addEventListener("change", (e) => {
      sumLanguage = e.target.value;
    });
    root.querySelector("#clear").addEventListener("click", () => {
      sumText = "";
      render();
    });
    root.querySelector("#run").addEventListener("click", () => void run());

    const cardsBtn = root.querySelector("#cards");
    if (cardsBtn) cardsBtn.addEventListener("click", () => void buildCards());

    const copyBtn = root.querySelector("#copy");
    if (copyBtn)
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(store.state.summary?.text || "");
          toast("Summary copied.");
        } catch {
          toast("Copy failed — select the text instead.");
        }
      });

    if (field && !sumSubject && !summary) {
      // gentle default: keep "not sure" so mixed material is handled
    }
  };

  async function run() {
    if (sumText.trim().length < 40) {
      sumError = "Paste at least a few sentences of the lesson first.";
      render();
      return;
    }
    sumBusy = true;
    sumError = "";
    sumNotice = "";
    render();
    try {
      const data = await aiRequest({
        task: "summarize",
        subject: sumSubject,
        field: store.state.profile.fieldId,
        mode: sumLanguage,
        input: sumText,
      });
      store.state.summary = {
        text: data.text,
        subject: sumSubject,
        createdAt: new Date().toISOString(),
      };
      store.saveSummary();
      sumDemo = Boolean(data.demo);
    } catch (err) {
      sumError = err.message;
    } finally {
      sumBusy = false;
      render();
    }
  }

  async function buildCards() {
    if (!store.state.summary) return;
    sumCardsBusy = true;
    sumError = "";
    sumNotice = "";
    render();
    try {
      const data = await aiRequest({
        task: "flashcards",
        subject: sumSubject,
        field: store.state.profile.fieldId,
        input: sumText.trim() || store.state.summary.text,
        count: 10,
      });
      const cards = data.cards.map((c) =>
        store.makeCard({ subject: sumSubject || "general", front: c.front, back: c.back, hint: c.hint }),
      );
      store.state.cards.push(...cards);
      store.saveCards();
      sumNotice = `${cards.length} cards added to your deck. Open Flashcards to review them.`;
      sumDemo = Boolean(data.demo);
      toast(`${cards.length} cards added.`);
    } catch (err) {
      sumError = err.message;
    } finally {
      sumCardsBusy = false;
      render();
    }
  }

  render();
}

/* ============================== Flashcards ============================== */

let fcTab = "review";
let fcQueue = [];
let fcRevealed = false;
let fcDone = 0;
let fcError = "";
let fcBusy = false;
let fcBuildText = "";
let fcBuildSubject = "";
let fcPreview = [];

function buildQueue() {
  fcQueue = store
    .dueCards()
    .slice()
    .sort((a, b) => (a.due < b.due ? -1 : 1))
    .slice(0, 20);
  fcRevealed = false;
  fcDone = 0;
}

export function flashcards(root) {
  if (fcQueue.length === 0 && !fcDone) buildQueue();

  const render = () => {
    const total = store.state.cards.length;
    const due = store.dueCards().length;
    const current = fcQueue[0];

    const tabBody = () => {
      if (fcTab === "review") {
        if (!current) {
          return `<div class="empty">
            <h3>${total === 0 ? "No cards yet" : "Nothing due right now"}</h3>
            <p>${
              total === 0
                ? "Summarise a lesson and press “Make flashcards from this”, or build a deck from the Build tab."
                : `All ${total} cards are scheduled for later reviews. Come back tomorrow — spacing is what makes it stick.`
            }</p>
            <div class="btn-row" style="justify-content:center;margin-top:14px">
              <button type="button" class="btn outline sm" data-tab="build">Build cards</button>
              <button type="button" class="btn outline sm" data-tab="deck">See the deck</button>
            </div>
          </div>`;
        }
        return `
          <div class="split" style="margin-bottom:10px">
            <span class="tiny">${fcDone} reviewed · ${fcQueue.length} in this session</span>
            <span class="badge">${esc(SUBJECT_MAP[current.subject]?.name || "General")}</span>
          </div>
          <div class="flashcard">
            <div class="front" dir="auto">${esc(current.front)}</div>
            ${
              fcRevealed
                ? `<div class="back" dir="auto">${esc(current.back)}</div>${current.hint ? `<p class="tiny">Hint: ${esc(current.hint)}</p>` : ""}`
                : `<button type="button" class="btn outline sm" id="reveal" style="align-self:center">Show answer</button>`
            }
          </div>
          ${
            fcRevealed
              ? `<div class="grades" style="margin-top:12px">
                   <button type="button" class="btn grade-again" data-grade="again">Again</button>
                   <button type="button" class="btn grade-hard" data-grade="hard">Hard</button>
                   <button type="button" class="btn grade-good" data-grade="good">Good</button>
                   <button type="button" class="btn grade-easy" data-grade="easy">Easy</button>
                 </div>
                 <p class="tiny" style="text-align:center;margin-top:8px">Again = today · Hard = soon ·
                   Good = in a few days · Easy = further out</p>`
              : ""
          }`;
      }

      if (fcTab === "deck") {
        if (total === 0) {
          return `<div class="empty"><h3>The deck is empty</h3><p>Cards you create appear here with
            their next review date.</p></div>`;
        }
        const rows = store.state.cards
          .slice()
          .sort((a, b) => (a.due < b.due ? -1 : 1))
          .map(
            (c) => `<div class="card-row">
              <div>
                <p class="q" dir="auto">${esc(firstLine(c.front, 110))}</p>
                <p class="a" dir="auto">${esc(firstLine(c.back, 130))}</p>
              </div>
              <div style="text-align:right">
                <p class="meta">${store.isDue(c) ? "due now" : "due " + esc(store.formatDate(c.due, { day: "numeric", month: "short" }))}</p>
                <button type="button" class="btn ghost sm" data-del="${c.id}" title="Delete card">✕</button>
              </div>
            </div>`,
          )
          .join("");
        return `<div class="card-list">${rows}</div>
          <div class="row" style="justify-content:space-between;margin-top:12px">
            <span class="tiny">${total} card${total === 1 ? "" : "s"} · ${due} due</span>
            <button type="button" class="btn danger sm" id="wipe">Delete all cards</button>
          </div>`;
      }

      // build tab
      return `
        <div class="grid-2">
          <label class="field"><span>Subject</span>
            <select id="buildSubject">
              <option value="">General</option>
              ${courseOptions(fieldChoices(), fcBuildSubject)}
            </select>
          </label>
          <label class="field"><span>Number of cards</span>
            <select id="buildCount">
              <option value="8">8</option>
              <option value="10" selected>10</option>
              <option value="15">15</option>
            </select>
          </label>
        </div>
        <label class="field"><span>Study material</span>
          <textarea id="buildSource" rows="8" dir="auto"
            placeholder="Paste the lesson you want to memorise…">${esc(fcBuildText)}</textarea>
        </label>
        <div class="row" style="justify-content:flex-end">
          <button type="button" class="btn" id="generate" ${fcBusy ? "disabled" : ""}>
            ${fcBusy ? '<span class="spinner"></span> Building…' : "Generate cards"}
          </button>
        </div>
        ${
          fcPreview.length
            ? `<div class="divider"></div>
               <div class="card-list">
                 ${fcPreview
                   .map(
                     (c) => `<div class="card-row">
                       <div>
                         <p class="q" dir="auto">${esc(c.front)}</p>
                         <p class="a" dir="auto">${esc(c.back)}</p>
                       </div>
                     </div>`,
                   )
                   .join("")}
               </div>
               <div class="btn-row" style="margin-top:12px">
                 <button type="button" class="btn" id="addAll">Add ${fcPreview.length} cards</button>
                 <button type="button" class="btn ghost" id="discard">Discard</button>
               </div>`
            : ""
        }
        ${fcError ? `<p class="note warn" style="margin-top:10px">${esc(fcError)}</p>` : ""}
      `;
    };

    root.innerHTML = `
      <div class="stack">
        <header class="split">
          <div>
            <p class="kicker">Flashcards</p>
            <h1>Memorise it properly</h1>
            <p class="lede">Cards come back right before you would forget them — the same method used by
              medical students, scaled down for Kankoor.</p>
          </div>
          <div class="row">
            <span class="badge">${store.dueCards().length} due</span>
            <span class="badge brand">${store.state.cards.length} total</span>
          </div>
        </header>

        <div class="tabs" role="tablist">
          <button type="button" class="tab${fcTab === "review" ? " active" : ""}" data-tab="review">Review</button>
          <button type="button" class="tab${fcTab === "deck" ? " active" : ""}" data-tab="deck">Deck</button>
          <button type="button" class="tab${fcTab === "build" ? " active" : ""}" data-tab="build">Build</button>
        </div>

        <section class="card">${tabBody()}</section>
      </div>`;

    root.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        fcTab = btn.dataset.tab;
        if (fcTab === "review") buildQueue();
        render();
      });
    });

    const reveal = root.querySelector("#reveal");
    if (reveal)
      reveal.addEventListener("click", () => {
        fcRevealed = true;
        render();
      });

    root.querySelectorAll("[data-grade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = fcQueue.shift();
        if (card) {
          store.reviewCard(card, btn.dataset.grade);
          fcDone += 1;
        }
        fcRevealed = false;
        render();
      });
    });

    root.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.state.cards = store.state.cards.filter((c) => c.id !== btn.dataset.del);
        store.saveCards();
        buildQueue();
        render();
      });
    });

    const wipe = root.querySelector("#wipe");
    if (wipe)
      wipe.addEventListener("click", () => {
        if (!confirm("Delete every flashcard? This cannot be undone.")) return;
        store.state.cards = [];
        store.saveCards();
        buildQueue();
        toast("Deck cleared.");
        render();
      });

    const source = root.querySelector("#buildSource");
    if (source)
      source.addEventListener("input", () => {
        fcBuildText = source.value;
      });
    const subj = root.querySelector("#buildSubject");
    if (subj)
      subj.addEventListener("change", () => {
        fcBuildSubject = subj.value;
      });

    const generate = root.querySelector("#generate");
    if (generate)
      generate.addEventListener("click", async () => {
        if (fcBuildText.trim().length < 40) {
          fcError = "Paste at least a few sentences first.";
          render();
          return;
        }
        fcBusy = true;
        fcError = "";
        render();
        try {
          const data = await aiRequest({
            task: "flashcards",
            subject: fcBuildSubject,
            field: store.state.profile.fieldId,
            input: fcBuildText,
            count: Number(root.querySelector("#buildCount")?.value || 10),
          });
          fcPreview = data.cards;
        } catch (err) {
          fcError = err.message;
        } finally {
          fcBusy = false;
          render();
        }
      });

    const addAll = root.querySelector("#addAll");
    if (addAll)
      addAll.addEventListener("click", () => {
        const cards = fcPreview.map((c) =>
          store.makeCard({ subject: fcBuildSubject || "general", front: c.front, back: c.back, hint: c.hint }),
        );
        store.state.cards.push(...cards);
        store.saveCards();
        fcPreview = [];
        fcBuildText = "";
        buildQueue();
        toast(`${cards.length} cards added.`);
        fcTab = "review";
        render();
      });

    const discard = root.querySelector("#discard");
    if (discard)
      discard.addEventListener("click", () => {
        fcPreview = [];
        render();
      });
  };

  render();
}

/* ============================== Practice ============================== */

let prSubject = "";
let prCount = 5;
let prDifficulty = "standard";
let prQuestions = [];
let prAnswers = [];
let prSubmitted = false;
let prBusy = false;
let prError = "";
let prScore = null;

export function practice(root) {
  const choices = fieldChoices();
  if (!prSubject && choices.length) prSubject = choices[0].id;

  const render = () => {
    const field = FIELD_MAP[store.state.profile.fieldId];

    const masteryList = (field ? field.subjects : choices.map((s) => s.id))
      .map((id) => {
        const entry = store.state.progress[id];
        return { id, score: store.mastery(id), answered: entry ? entry.answered : 0 };
      })
      .sort((a, b) => b.answered - a.answered);

    const quiz = () => {
      if (prBusy) {
        return `<p class="loading-line"><span class="spinner dark"></span> Writing questions…</p>`;
      }
      if (!prQuestions.length) {
        return `<div class="empty">
          <h3>Ready when you are</h3>
          <p>Pick a subject and a length, then generate a set of Kankoor-style questions. You get the
            explanation after submitting, so the test doubles as a lesson.</p>
        </div>`;
      }

      return `
        <div class="stack-sm">
          ${prQuestions
            .map((q, qi) => {
              const chosen = prAnswers[qi];
              return `<div class="q-block">
                <h3>${qi + 1}. ${esc(q.question)}</h3>
                <div class="options">
                  ${q.options
                    .map((opt, oi) => {
                      let cls = "option";
                      if (prSubmitted) {
                        if (oi === q.answer) cls += " correct";
                        else if (chosen === oi) cls += " wrong";
                      } else if (chosen === oi) {
                        cls += " selected";
                      }
                      return `<button type="button" class="${cls}" data-q="${qi}" data-o="${oi}"
                        ${prSubmitted ? "disabled" : ""}>
                        <span class="letter">${LETTERS[oi]}</span>
                        <span dir="auto">${esc(opt)}</span>
                      </button>`;
                    })
                    .join("")}
                </div>
                ${
                  prSubmitted
                    ? `<p class="explain" dir="auto"><strong>Why:</strong> ${esc(q.explanation)}</p>`
                    : ""
                }
              </div>`;
            })
            .join("")}
        </div>
        <div class="row" style="justify-content:space-between;margin-top:14px">
          <span class="tiny">${
            prSubmitted
              ? `Score: ${prScore} / ${prQuestions.length}`
              : `${prAnswers.filter((a) => a !== undefined && a !== null).length} of ${prQuestions.length} answered`
          }</span>
          ${
            prSubmitted
              ? `<button type="button" class="btn outline sm" id="again">New test</button>`
              : `<button type="button" class="btn" id="submit">Submit answers</button>`
          }
        </div>`;
    };

    root.innerHTML = `
      <div class="stack">
        <header class="split">
          <div>
            <p class="kicker">Practice</p>
            <h1>Test yourself, not just re-read</h1>
            <p class="lede">Exam-style multiple choice questions with an explanation for every answer.
              Your weak topics are tracked per subject.</p>
          </div>
          ${field ? `<span class="badge brand">${esc(field.name)}</span>` : ""}
        </header>

        <div class="grid2">
          <section class="card">
            <div class="grid-2">
              <label class="field"><span>Subject</span>
                <select id="prSubject">${courseOptions(choices, prSubject)}</select>
              </label>
              <label class="field"><span>Questions</span>
                <select id="prCount">
                  ${[5, 8, 10, 15]
                    .map((n) => `<option value="${n}"${n === prCount ? " selected" : ""}>${n}</option>`)
                    .join("")}
                </select>
              </label>
            </div>
            <label class="field"><span>Difficulty</span>
              <select id="prDifficulty">
                <option value="standard"${prDifficulty === "standard" ? " selected" : ""}>Standard</option>
                <option value="hard"${prDifficulty === "hard" ? " selected" : ""}>Hard (top scores)</option>
              </select>
            </label>
            <button type="button" class="btn block" id="generate" ${prBusy ? "disabled" : ""}>
              ${prBusy ? "Writing questions…" : "Generate test"}
            </button>
            ${prError ? `<p class="note warn" style="margin-top:10px">${esc(prError)}</p>` : ""}
          </section>

          <section class="card">
            <h2>Where you stand</h2>
            <p class="tiny" style="margin-bottom:12px">Based on answered questions.</p>
            ${
              masteryList.every((m) => m.answered === 0)
                ? `<p class="muted" style="font-size:13px">No tests yet. Your weakest subject will show
                   up here after the first set.</p>`
                : `<div class="stack-sm">
                     ${masteryList
                       .filter((m) => m.answered > 0)
                       .map(
                         (m) => `<div>
                           <div class="row" style="justify-content:space-between">
                             <span style="font-size:13px">${esc(SUBJECT_MAP[m.id]?.name || m.id)}</span>
                             <span class="tiny">${m.score}% · ${m.answered} q</span>
                           </div>
                           <div class="bar" style="margin-top:5px"><i style="width:${m.score}%"></i></div>
                         </div>`,
                       )
                       .join("")}
                   </div>`
            }
          </section>
        </div>

        <section class="card">${quiz()}</section>
      </div>`;

    const subjectSel = root.querySelector("#prSubject");
    subjectSel.addEventListener("change", () => {
      prSubject = subjectSel.value;
    });
    const countSel = root.querySelector("#prCount");
    countSel.addEventListener("change", () => {
      prCount = Number(countSel.value);
    });
    const diffSel = root.querySelector("#prDifficulty");
    diffSel.addEventListener("change", () => {
      prDifficulty = diffSel.value;
    });

    root.querySelector("#generate").addEventListener("click", async () => {
      prBusy = true;
      prError = "";
      prQuestions = [];
      prAnswers = [];
      prSubmitted = false;
      prScore = null;
      render();
      try {
        const data = await aiRequest({
          task: "quiz",
          subject: prSubject,
          field: store.state.profile.fieldId,
          count: prCount,
          mode: prDifficulty,
        });
        prQuestions = data.questions;
        prAnswers = data.questions.map(() => undefined);
      } catch (err) {
        prError = err.message;
      } finally {
        prBusy = false;
        render();
      }
    });

    root.querySelectorAll("[data-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (prSubmitted) return;
        prAnswers[Number(btn.dataset.q)] = Number(btn.dataset.o);
        render();
      });
    });

    const submit = root.querySelector("#submit");
    if (submit)
      submit.addEventListener("click", () => {
        let correct = 0;
        prQuestions.forEach((q, i) => {
          const ok = prAnswers[i] === q.answer;
          if (ok) correct += 1;
          store.recordAnswer(prSubject, ok);
        });
        prScore = correct;
        prSubmitted = true;
        toast(`Score: ${correct} / ${prQuestions.length}`);
        render();
      });

    const again = root.querySelector("#again");
    if (again)
      again.addEventListener("click", () => {
        prQuestions = [];
        prAnswers = [];
        prSubmitted = false;
        prScore = null;
        render();
      });
  };

  render();
}
