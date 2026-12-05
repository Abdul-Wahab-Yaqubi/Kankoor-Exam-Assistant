// The six views. Each function renders into the <main> element and wires its own events.

import { FIELDS, FIELD_MAP, SUBJECT_MAP, fieldLabel, subjectLabel } from "./data.js";
import { getLang, t } from "./i18n.js";
import * as store from "./store.js";
import { aiRequest, esc, firstLine, md, toast } from "./ui.js";

const LETTERS = ["A", "B", "C", "D"];

function fieldChoices() {
  const field = FIELD_MAP[store.state.profile.fieldId];
  return field ? field.subjects.map((id) => SUBJECT_MAP[id]) : Object.values(SUBJECT_MAP);
}

function subjectOptions(subjects, selected) {
  return subjects
    .map(
      (s) =>
        `<option value="${s.id}"${s.id === selected ? " selected" : ""}>${esc(subjectLabel(s.id, getLang()))}</option>`,
    )
    .join("");
}

function currentField() {
  return FIELD_MAP[store.state.profile.fieldId];
}

function aiNote() {
  const ai = store.state.ai;
  if (ai.configured) return "";
  return `<p class="note warn">${esc(t("ai.off"))}</p>`;
}

function today() {
  return new Date().toLocaleDateString(getLang() === "en" ? "en-GB" : "fa-AF", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/* ============================== Home ============================== */

export function home(root) {
  const days = store.daysUntil(store.state.profile.examDate);
  const field = currentField();

  const pill =
    days !== null && days >= 0
      ? t("home.days", { n: days })
      : field
        ? esc(fieldLabel(field, getLang()))
        : t("home.nodate");

  const tiles = [
    ["tutor", "tile--tutor", "💬", "#/tutor"],
    ["summarize", "tile--summarize", "✨", "#/summarize"],
    ["flashcards", "tile--flashcards", "🎴", "#/flashcards"],
    ["practice", "tile--practice", "🎯", "#/practice"],
  ]
    .map(
      ([key, cls, icon, href]) => `<a class="tile ${cls}" href="${href}">
        <span class="tile-ico" aria-hidden="true">${icon}</span>
        <strong>${esc(t(`tool.${key}.title`))}</strong>
        <small>${esc(t(`tool.${key}.body`))}</small>
      </a>`,
    )
    .join("");

  root.innerHTML = `
    <section class="hero">
      <span class="pill dot">${pill}</span>
      <h1>${esc(t("home.title"))}</h1>
      <p class="lede">${esc(t("home.lede"))}</p>
      <div class="hero-actions">
        <a class="btn lg" href="#/start">${esc(t("home.cta"))}</a>
        <a class="btn ghost lg" href="#/tutor">${esc(t("home.cta2"))}</a>
      </div>
    </section>

    <section class="tiles" aria-label="${esc(t("home.tools"))}">${tiles}</section>

    <p class="foot-note">${esc(t("home.note"))}</p>
  `;
}

/* ============================== Plan ============================== */

export function setup(root) {
  const render = () => {
    const p = store.state.profile;
    const field = currentField();

    const fieldCards = FIELDS.map(
      (f) => `<button type="button" class="field-card${p.fieldId === f.id ? " active" : ""}" data-field="${f.id}">
        <span class="ico" aria-hidden="true">${f.icon}</span>
        <strong>${esc(fieldLabel(f, getLang()))}</strong>
        <small>${esc(getLang() === "en" ? f.dari : f.name)}</small>
      </button>`,
    ).join("");

    root.innerHTML = `
      <div class="stack">
        <header class="page-head">
          <div>
            <p class="eyebrow">${esc(t("setup.eyebrow"))}</p>
            <h1>${esc(t("setup.title"))}</h1>
            <p class="lede">${esc(t("setup.lede"))}</p>
          </div>
          <a class="btn ghost sm" href="#/">${esc(t("setup.back"))}</a>
        </header>

        <section class="card">
          <div class="grid-2">
            <label class="field"><span>${esc(t("setup.name"))}</span>
              <input type="text" id="name" placeholder="${esc(t("setup.nameHint"))}" value="${esc(p.name)}" />
            </label>
            <label class="field"><span>${esc(t("setup.date"))}</span>
              <input type="date" id="examDate" value="${esc(p.examDate)}" />
            </label>
          </div>

          <p class="field"><span>${esc(t("setup.field"))}</span></p>
          <div class="field-grid">${fieldCards}</div>

          ${
            field
              ? `<p class="note info" style="margin-top:16px">${esc(field.summary)}<br />
                   ${esc(t("setup.competition", { level: field.competition }))} ·
                   ${esc(t("setup.subjects", { n: field.subjects.length }))}</p>`
              : ""
          }

          <div class="row" style="margin-top:18px">
            <button type="button" class="btn" id="save">${esc(t("setup.save"))}</button>
          </div>
        </section>
      </div>`;

    const name = root.querySelector("#name");
    name.addEventListener("input", () => {
      store.state.profile.name = name.value;
      store.saveProfile();
    });

    const date = root.querySelector("#examDate");
    date.addEventListener("change", () => {
      store.state.profile.examDate = date.value;
      store.saveProfile();
      render();
    });

    root.querySelectorAll("[data-field]").forEach((card) => {
      card.addEventListener("click", () => {
        store.state.profile.fieldId = card.dataset.field;
        store.saveProfile();
        render();
      });
    });

    root.querySelector("#save").addEventListener("click", () => {
      store.saveProfile();
      toast(t("setup.saved"));
      window.location.hash = "#/";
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
    const field = currentField();
    const messages = store.state.chat;

    const starters = ["s1", "s2", "s3", "s4"]
      .map((k) => {
        const text = t(`tutor.${k}`);
        return `<button type="button" class="chip" data-starter="${esc(text)}">${esc(text)}</button>`;
      })
      .join("");

    const body =
      messages.length === 0
        ? `<div class="card">
            <div class="card-head">
              <div>
                <h2>${esc(t("tutor.emptyTitle"))}</h2>
                <p class="tiny" style="margin-top:4px">${esc(t("tutor.emptyBody"))}</p>
              </div>
            </div>
            <div class="chips" style="grid-template-columns:1fr 1fr">${starters}</div>
            <p class="tiny" style="margin-top:14px">${esc(t("tutor.tip"))}</p>
          </div>`
        : `<div class="chat" id="chat">
            ${messages
              .map(
                (m) => `<div class="msg ${m.role === "user" ? "user" : "assistant"}">
                  <div class="bubble" dir="auto">${m.role === "assistant" ? md(m.content) : esc(m.content)}</div>
                </div>`,
              )
              .join("")}
            ${
              tutorBusy
                ? `<div class="msg assistant"><div class="bubble"><span class="loading-line">
                     <span class="spinner dark"></span> ${esc(t("tutor.thinking"))}</span></div></div>`
                : ""
            }
          </div>`;

    root.innerHTML = `
      <div class="stack">
        <header class="page-head">
          <div>
            <p class="eyebrow">${esc(t("tutor.eyebrow"))}</p>
            <h1>${esc(t("tutor.title"))}</h1>
            <p class="lede">${esc(t("tutor.lede"))}</p>
          </div>
          ${messages.length ? `<button type="button" class="btn ghost sm" id="clear">${esc(t("tutor.new"))}</button>` : ""}
        </header>

        <div class="spread">
          <div class="row">
            <span class="tiny">${esc(t("tutor.subject"))}</span>
            <select class="select-inline" id="subject">
              <option value="">${esc(t("tutor.all"))}</option>
              ${subjectOptions(choices, tutorSubject)}
            </select>
            ${field ? `<span class="badge brand">${esc(fieldLabel(field, getLang()))}</span>` : ""}
          </div>
          <span class="tiny">${esc(today())}</span>
        </div>

        ${body}
        ${tutorDemo ? `<p class="note ok">${esc(t("ai.demo"))}</p>` : ""}
        ${tutorError ? `<p class="note warn">${esc(tutorError)}</p>` : ""}

        <div class="composer">
          <textarea id="input" rows="1" dir="auto" placeholder="${esc(t("tutor.placeholder"))}"></textarea>
          <button type="button" class="btn" id="send">${esc(t("tutor.send"))}</button>
        </div>
      </div>`;

    root.querySelector("#subject").addEventListener("change", (e) => {
      tutorSubject = e.target.value;
      root.querySelector("#input")?.focus();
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
        tutorError = "";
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
let sumLanguage = "";
let sumBusy = false;
let sumCardsBusy = false;
let sumError = "";
let sumNotice = "";
let sumDemo = false;

export function summarize(root) {
  const choices = fieldChoices();
  if (!sumLanguage) sumLanguage = store.state.profile.lang === "en" ? "english" : "dari";

  const render = () => {
    const summary = store.state.summary;

    root.innerHTML = `
      <div class="stack">
        <header class="page-head">
          <div>
            <p class="eyebrow">${esc(t("sum.eyebrow"))}</p>
            <h1>${esc(t("sum.title"))}</h1>
            <p class="lede">${esc(t("sum.lede"))}</p>
          </div>
        </header>

        <div class="grid2">
          <section class="card">
            <div class="card-head">
              <div>
                <h2>${esc(t("sum.material"))}</h2>
                <p class="tiny" style="margin-top:4px">${esc(t("sum.materialHint"))}</p>
              </div>
            </div>

            <div class="grid-2">
              <label class="field"><span>${esc(t("pr.subject"))}</span>
                <select id="subject">
                  <option value="">${esc(t("sum.mixed"))}</option>
                  ${subjectOptions(choices, sumSubject)}
                </select>
              </label>
              <label class="field"><span>${esc(t("sum.language"))}</span>
                <select id="language">
                  <option value="english"${sumLanguage === "english" ? " selected" : ""}>English</option>
                  <option value="dari"${sumLanguage === "dari" ? " selected" : ""}>دری</option>
                  <option value="pashto"${sumLanguage === "pashto" ? " selected" : ""}>پښتو</option>
                </select>
              </label>
            </div>

            <label class="field"><span>${esc(t("fc.source"))}</span>
              <textarea id="source" rows="12" dir="auto"
                placeholder="${esc(t("sum.placeholder"))}">${esc(sumText)}</textarea>
            </label>

            <div class="spread">
              <span class="tiny">${
                sumText.trim() ? esc(t("sum.chars", { n: sumText.trim().length.toLocaleString() })) : esc(t("sum.empty"))
              }${sumText.length > 12000 ? esc(t("sum.truncated")) : ""}</span>
              <span class="btn-row">
                <button type="button" class="btn ghost sm" id="clear">${esc(t("sum.clear"))}</button>
                <button type="button" class="btn" id="run" ${sumBusy ? "disabled" : ""}>
                  ${sumBusy ? `<span class="spinner"></span> ${esc(t("sum.running"))}` : esc(t("sum.run"))}
                </button>
              </span>
            </div>

            <p class="note info" style="margin-top:14px">${esc(t("sum.ocr"))}</p>
          </section>

          <section class="card">
            <div class="card-head">
              <div>
                <h2>${esc(t("sum.result"))}</h2>
                <p class="tiny" style="margin-top:4px">${
                  summary ? esc(t("sum.saved")) : esc(t("sum.none"))
                }</p>
              </div>
              ${summary ? `<span class="badge brand">${esc(t("sum.ready"))}</span>` : ""}
            </div>

            ${
              summary
                ? `<div id="result" style="max-height:30rem;overflow:auto">${md(summary.text)}</div>
                   <div class="btn-row" style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px">
                     <button type="button" class="btn sm" id="cards" ${sumCardsBusy ? "disabled" : ""}>
                       ${sumCardsBusy ? `<span class="spinner"></span> ${esc(t("sum.cardsBusy"))}` : esc(t("sum.cards"))}
                     </button>
                     <button type="button" class="btn ghost sm" id="copy">${esc(t("sum.copy"))}</button>
                     <a class="btn ghost sm" href="#/flashcards">${esc(t("sum.goto"))}</a>
                   </div>`
                : `<div class="empty">
                     <h3>${esc(t("sum.emptyTitle"))}</h3>
                     <p>${esc(t("sum.emptyBody"))}</p>
                   </div>`
            }

            ${sumDemo ? `<p class="note ok" style="margin-top:12px">${esc(t("ai.demo"))}</p>` : ""}
            ${sumNotice ? `<p class="note ok" style="margin-top:12px">${esc(sumNotice)}</p>` : ""}
            ${sumError ? `<p class="note warn" style="margin-top:12px">${esc(sumError)}</p>` : ""}
            ${
              store.state.cards.length
                ? `<p class="tiny" style="margin-top:12px">${esc(t("sum.deck", { n: store.state.cards.length }))}</p>`
                : ""
            }
          </section>
        </div>

        ${aiNote()}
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
          toast(t("sum.copied"));
        } catch {
          toast(t("sum.copyFail"));
        }
      });
  };

  async function run() {
    if (sumText.trim().length < 40) {
      sumError = t("sum.tooShort");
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
      sumNotice = t("sum.added", { n: cards.length });
      sumDemo = Boolean(data.demo);
      toast(t("toast.cards", { n: cards.length }));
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
            <h3>${esc(total === 0 ? t("fc.noCards") : t("fc.noneDue"))}</h3>
            <p>${esc(total === 0 ? t("fc.noCardsBody") : t("fc.noneDueBody", { n: total }))}</p>
            <div class="btn-row" style="justify-content:center;margin-top:16px">
              <button type="button" class="btn outline sm" data-tab="build">${esc(t("fc.buildCards"))}</button>
              <button type="button" class="btn ghost sm" data-tab="deck">${esc(t("fc.seeDeck"))}</button>
            </div>
          </div>`;
        }
        return `
          <div class="spread" style="margin-bottom:12px">
            <span class="tiny">${esc(t("fc.reviewed", { n: fcDone, m: fcQueue.length }))}</span>
            <span class="badge">${esc(
              SUBJECT_MAP[current.subject] ? subjectLabel(current.subject, getLang()) : t("fc.general"),
            )}</span>
          </div>
          <div class="flashcard">
            <div class="front" dir="auto">${esc(current.front)}</div>
            ${
              fcRevealed
                ? `<div class="back" dir="auto">${esc(current.back)}</div>${
                    current.hint ? `<p class="tiny">${esc(t("fc.hint", { h: current.hint }))}</p>` : ""
                  }`
                : `<button type="button" class="btn outline sm" id="reveal" style="align-self:center">${esc(t("fc.show"))}</button>`
            }
          </div>
          ${
            fcRevealed
              ? `<div class="grades" style="margin-top:12px">
                   <button type="button" class="btn grade-again" data-grade="again">${esc(t("fc.again"))}</button>
                   <button type="button" class="btn grade-hard" data-grade="hard">${esc(t("fc.hard"))}</button>
                   <button type="button" class="btn grade-good" data-grade="good">${esc(t("fc.good"))}</button>
                   <button type="button" class="btn grade-easy" data-grade="easy">${esc(t("fc.easy"))}</button>
                 </div>
                 <p class="tiny" style="text-align:center;margin-top:8px">${esc(t("fc.gradeNote"))}</p>`
              : ""
          }`;
      }

      if (fcTab === "deck") {
        if (total === 0) {
          return `<div class="empty"><h3>${esc(t("fc.emptyDeck"))}</h3><p>${esc(t("fc.emptyDeckBody"))}</p></div>`;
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
              <div style="text-align:end">
                <p class="meta">${
                  store.isDue(c)
                    ? esc(t("fc.dueNow"))
                    : esc(t("fc.dueOn", { d: store.formatDate(c.due, { day: "numeric", month: "short" }) }))
                }</p>
                <button type="button" class="btn ghost sm" data-del="${c.id}" title="${esc(t("fc.delete"))}">✕</button>
              </div>
            </div>`,
          )
          .join("");
        return `<div class="card-list">${rows}</div>
          <div class="spread" style="margin-top:12px">
            <span class="tiny">${esc(t("fc.total", { n: total }))} · ${esc(t("fc.due", { n: due }))}</span>
            <button type="button" class="btn danger sm" id="wipe">${esc(t("fc.wipe"))}</button>
          </div>`;
      }

      return `
        <div class="grid-2">
          <label class="field"><span>${esc(t("fc.subject"))}</span>
            <select id="buildSubject">
              <option value="">${esc(t("fc.general"))}</option>
              ${subjectOptions(fieldChoices(), fcBuildSubject)}
            </select>
          </label>
          <label class="field"><span>${esc(t("fc.count"))}</span>
            <select id="buildCount">
              <option value="8">8</option>
              <option value="10" selected>10</option>
              <option value="15">15</option>
            </select>
          </label>
        </div>
        <label class="field"><span>${esc(t("fc.source"))}</span>
          <textarea id="buildSource" rows="8" dir="auto"
            placeholder="${esc(t("fc.sourceHint"))}">${esc(fcBuildText)}</textarea>
        </label>
        <div class="row" style="justify-content:flex-end">
          <button type="button" class="btn" id="generate" ${fcBusy ? "disabled" : ""}>
            ${fcBusy ? `<span class="spinner"></span> ${esc(t("fc.generating"))}` : esc(t("fc.generate"))}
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
                 <button type="button" class="btn" id="addAll">${esc(t("fc.addAll", { n: fcPreview.length }))}</button>
                 <button type="button" class="btn ghost" id="discard">${esc(t("fc.discard"))}</button>
               </div>`
            : ""
        }
        ${fcError ? `<p class="note warn" style="margin-top:10px">${esc(fcError)}</p>` : ""}`;
    };

    root.innerHTML = `
      <div class="stack">
        <header class="page-head">
          <div>
            <p class="eyebrow">${esc(t("fc.eyebrow"))}</p>
            <h1>${esc(t("fc.title"))}</h1>
            <p class="lede">${esc(t("fc.lede"))}</p>
          </div>
          <div class="row">
            <span class="badge">${esc(t("fc.due", { n: due }))}</span>
            <span class="badge brand">${esc(t("fc.total", { n: total }))}</span>
          </div>
        </header>

        <div class="tabs" role="tablist">
          <button type="button" class="tab${fcTab === "review" ? " active" : ""}" data-tab="review">${esc(t("fc.review"))}</button>
          <button type="button" class="tab${fcTab === "deck" ? " active" : ""}" data-tab="deck">${esc(t("fc.deck"))}</button>
          <button type="button" class="tab${fcTab === "build" ? " active" : ""}" data-tab="build">${esc(t("fc.build"))}</button>
        </div>

        <section class="card">${tabBody()}</section>
        ${aiNote()}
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
        if (!confirm(t("fc.wipeAsk"))) return;
        store.state.cards = [];
        store.saveCards();
        buildQueue();
        toast(t("fc.wiped"));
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
          fcError = t("fc.needText");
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
        toast(t("toast.cards", { n: cards.length }));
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
    const field = currentField();

    const masteryList = (field ? field.subjects : choices.map((s) => s.id))
      .map((id) => {
        const entry = store.state.progress[id];
        return { id, score: store.mastery(id), answered: entry ? entry.answered : 0 };
      })
      .sort((a, b) => b.answered - a.answered);

    const quiz = () => {
      if (prBusy) {
        return `<p class="loading-line"><span class="spinner dark"></span> ${esc(t("pr.writing"))}</p>`;
      }
      if (!prQuestions.length) {
        return `<div class="empty">
          <h3>${esc(t("pr.readyTitle"))}</h3>
          <p>${esc(t("pr.readyBody"))}</p>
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
                    ? `<p class="explain" dir="auto"><strong>${esc(t("pr.why"))}</strong> ${esc(q.explanation)}</p>`
                    : ""
                }
              </div>`;
            })
            .join("")}
        </div>
        <div class="spread" style="margin-top:14px">
          <span class="tiny">${
            prSubmitted
              ? esc(t("pr.score", { n: prScore, m: prQuestions.length }))
              : esc(
                  t("pr.answered", {
                    n: prAnswers.filter((a) => a !== undefined && a !== null).length,
                    m: prQuestions.length,
                  }),
                )
          }</span>
          ${
            prSubmitted
              ? `<button type="button" class="btn ghost sm" id="again">${esc(t("pr.newTest"))}</button>`
              : `<button type="button" class="btn" id="submit">${esc(t("pr.submit"))}</button>`
          }
        </div>`;
    };

    root.innerHTML = `
      <div class="stack">
        <header class="page-head">
          <div>
            <p class="eyebrow">${esc(t("pr.eyebrow"))}</p>
            <h1>${esc(t("pr.title"))}</h1>
            <p class="lede">${esc(t("pr.lede"))}</p>
          </div>
          ${field ? `<span class="badge brand">${esc(fieldLabel(field, getLang()))}</span>` : ""}
        </header>

        <div class="grid2">
          <section class="card">
            <div class="grid-2">
              <label class="field"><span>${esc(t("pr.subject"))}</span>
                <select id="prSubject">${subjectOptions(choices, prSubject)}</select>
              </label>
              <label class="field"><span>${esc(t("pr.count"))}</span>
                <select id="prCount">
                  ${[5, 8, 10, 15]
                    .map((n) => `<option value="${n}"${n === prCount ? " selected" : ""}>${n}</option>`)
                    .join("")}
                </select>
              </label>
            </div>
            <label class="field"><span>${esc(t("pr.difficulty"))}</span>
              <select id="prDifficulty">
                <option value="standard"${prDifficulty === "standard" ? " selected" : ""}>${esc(t("pr.standard"))}</option>
                <option value="hard"${prDifficulty === "hard" ? " selected" : ""}>${esc(t("pr.hard"))}</option>
              </select>
            </label>
            <button type="button" class="btn block" id="generate" ${prBusy ? "disabled" : ""}>
              ${prBusy ? esc(t("pr.writing")) : esc(t("pr.generate"))}
            </button>
            ${prError ? `<p class="note warn" style="margin-top:10px">${esc(prError)}</p>` : ""}
            <div style="margin-top:14px">${aiNote()}</div>
          </section>

          <section class="card">
            <div class="card-head">
              <div>
                <h2>${esc(t("pr.stand"))}</h2>
                <p class="tiny" style="margin-top:4px">${esc(t("pr.standHint"))}</p>
              </div>
            </div>
            ${
              masteryList.every((m) => m.answered === 0)
                ? `<p class="muted" style="font-size:13px">${esc(t("pr.noTests"))}</p>`
                : `<div class="stack-sm">
                     ${masteryList
                       .filter((m) => m.answered > 0)
                       .map(
                         (m) => `<div>
                           <div class="spread" style="gap:8px">
                             <span style="font-size:13px">${esc(subjectLabel(m.id, getLang()))}</span>
                             <span class="tiny">${m.score}% · ${esc(t("pr.questions", { n: m.answered }))}</span>
                           </div>
                           <div class="bar" style="margin-top:6px"><i style="width:${m.score}%"></i></div>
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
        toast(t("pr.score", { n: correct, m: prQuestions.length }));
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
