# Kankoor Exam Assistant

An AI study assistant for Afghan students preparing for the **Kankoor** (کانکور) university
entrance exam — 100,000+ candidates a year, 8 fields, 20+ subjects, and almost no tooling built
for them.

This is the **first working draft**: a single-page web app that runs with no build step and no
dependencies, plus a small Node server that keeps the AI key off the browser.

---

## What it does

| Tool | What it is for |
| --- | --- |
| **Dashboard** | Pick your field and exam date, see a countdown, per-subject mastery and a three-step plan for today. |
| **Tutor** | Ask about any concept in any Kankoor subject and get a step-by-step explanation in English, Dari or Pashto. |
| **Summarise** | Paste a lesson (or your notes) and get: core idea, key points, exam traps, a memory hook, and likely questions. |
| **Flashcards** | Turn a summary or any text into cards, then review them with spaced repetition (SM-2 style scheduling). |
| **Practice** | Generate Kankoor-style multiple-choice questions with an explanation for every answer; weak subjects are tracked. |

Everything a student creates — profile, deck, quiz history, chat — is stored in the browser's
`localStorage`. There are no accounts and no database in this draft.

## Why this shape

- **No OCR yet.** Kankoor books are mostly scanned PDFs, which is exactly why generic AI tools fail
  on them. This draft works on pasted text; OCR/PDF import is the next milestone (see Roadmap).
- **Zero dependencies.** The whole app is plain HTML/CSS/ES modules. It starts in a second, works on
  a slow connection, and is easy to hand to a contributor.
- **Key stays server-side.** The browser calls `/api/ai`; only the Node process holds
  `OPENROUTER_API_KEY`.

## Run it

Requires **Node 18+** (uses the built-in `fetch`). Nothing to install.

```bash
node server.mjs
# → http://127.0.0.1:5173
```

The app runs immediately in **demo mode**: the AI tools return clearly-labelled sample output so
you can click through every screen.

### Turn on real AI (free)

1. Create a key at <https://openrouter.ai/settings/keys> (no card needed).
2. Copy the example env file and paste the key:

   ```bash
   cp .env.example .env.local
   # then edit .env.local
   ```

   ```
   OPENROUTER_API_KEY=sk-or-v1-...
   ```

3. Restart `node server.mjs`.

Free models are allowlisted in `server.mjs`; the app defaults to `openrouter/free` (auto-routes to
whatever free model is available). You can pin one with `AI_MODEL`, for example:

```
AI_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
```

Free-tier limits on OpenRouter are **20 requests/minute and 50 requests/day** per account (1,000/day
once the account has bought $10 of credits in total). Plans, flashcards and quizzes each spend one
request — that is enough for a single student, not for a whole school, so a paid key or per-user keys
come before any multi-user release.

## Project layout

```
index.html          app shell: sidebar, mobile nav, #view mount
assets/styles.css   all styling (design tokens at the top)
assets/data.js      the 8 Kankoor fields and 20+ subjects
assets/store.js     localStorage persistence + spaced-repetition scheduler
assets/ui.js        Markdown renderer, toasts, AI fetch helpers
assets/views.js     dashboard, tutor, summarise, flashcards, practice
assets/app.js       hash router + boot
server.mjs          static server + /api/ai proxy (OpenRouter)
.env.example        the two variables the server reads
```

Routes are hash-based: `#/`, `#/tutor`, `#/summarize`, `#/flashcards`, `#/practice`.

## AI request contract

`POST /api/ai` with one of four tasks — `chat`, `summarize`, `flashcards`, `quiz`. Structured tasks
are validated and normalised on the server (four options, 0-based answer index, non-empty cards), so
a bad model reply surfaces as a clear error instead of a broken screen.

## Roadmap

1. **OCR / photo import** — camera or PDF → text, so scanned textbooks work without typing.
2. **Past-paper grounding** — index real Kankoor questions per subject so practice matches the paper.
3. **Accounts + sync** — currently device-only; students lose their deck when they change phones.
4. **Offline mode** — installable PWA, queue reviews and sync later; many students have unstable data.
5. **Dari/Pashto UI** — full RTL interface, not just RTL content.
6. **Teacher/centre mode** — shared decks and class-level weak-topic reports.
7. **Deploy** — port the server surface to a Cloudflare Worker so it can be hosted for free.

## Limits of this draft

- Content is AI-generated study support. Students must check it against their textbook and teacher —
  the app says so, and it should keep saying so.
- No accounts, no server database, no multi-device sync.
- Not yet tested on low-end Android devices or offline.
