# Kankoor Exam Assistant

A study app for Afghan students preparing for the Kankoor (کانکور) university entrance exam.

> **Draft.** Content is AI-generated study support. Always check it against your textbook and teacher.
>
> Free and open source under the [MIT License](LICENSE). Copy it, change it, ship it — a pull request
> or an issue is welcome.

## What it does

| Tool | What it gives you |
| --- | --- |
| **Tutor** | Ask about any concept, pasted paragraph or chapter and get a step-by-step explanation. |
| **Summarise** | Paste a lesson → key points, exam traps, a memory hook and likely questions in Markdown. |
| **Flashcards** | Turn the summary (or any text) into cards, reviewed with an SM-2-lite spaced schedule. |
| **Practice** | Exam-style multiple choice with an explanation for each answer, plus per-subject mastery. |

The **Your plan** page holds the three facts every tool uses: your name, your exam date
(with a countdown) and your exam field (which decides the subject list).

The interface speaks **English, Dari and Pashto** (the segmented control in the header switches
language and right-to-left layout), and has a **light/dark** toggle that remembers your choice.

## Run it

No install, no build step — Node 18+ and a browser:

```bash
node server.mjs          # http://127.0.0.1:5173
```

`npm start` does the same. Everything you create is stored in `localStorage` on that device;
there are no accounts and no database in this draft.

## Connect a free AI model (OpenRouter)

Without a key the app runs in **demo mode**: every tool returns clearly-labelled sample content so
the interface can be used. With a key the tutor, summariser, flashcard builder and quiz generator
call a real model.

1. Sign in at [openrouter.ai](https://openrouter.ai) and create a key at
   [openrouter.ai/keys](https://openrouter.ai/keys). Free models need no payment.
2. Open `.env.local` (already created, git-ignored) and put the key after `=`:

   ```
   OPENROUTER_API_KEY=sk-or-v1-...
   ```

   No quotes, no spaces. Never commit this file or paste the key into the browser — the server
   proxies every request so the key never reaches the page.
3. Restart the server (`Ctrl+C`, then `node server.mjs`). The banner should print
   `AI: enabled (openrouter/free)`.
4. Reload the page: the "AI is not connected" notes disappear.

Free-tier limits on OpenRouter are roughly 20 requests/minute and 50/day until the account has
bought $10 of credit; adding credit raises the daily cap to 1,000.

`AI_MODEL` in the same file pins one model instead of the automatic free router. Allowlisted free
models: `openrouter/free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`,
`baidu/ernie-5.5-flash-preview:free`, `nvidia/nemotron-3.5-lightning:free`.

## Layout

```
index.html            shell: header, language switch, theme toggle, #view mount
assets/styles.css     design tokens, light/dark themes, Quizlet-shaped components
assets/data.js        subjects (20) and exam fields (8) — the single source of truth
assets/i18n.js        English / Dari / Pashto interface strings
assets/store.js       localStorage profile, progress, chat, summary, SM-2-lite scheduling
assets/ui.js          escaping, Markdown subset, toasts, AI fetch
assets/views.js       home, plan, tutor, summarise, flashcards, practice
assets/app.js         hash router + language/theme application
server.mjs            static server + /api/ai proxy (key stays server-side)
```

`server.mjs` imports the subject and field tables from `assets/data.js`, so prompt context and the
browser can never drift apart. `package.json` exists only to mark the project as ES modules.

## Limits of this draft

- Kankoor books are mostly scanned PDFs. Photo/PDF import with OCR is **not** implemented; text is
  pasted in by hand (the ministry's own e-library at moe.edu.af publishes the grade 10–12 books in
  both languages once you can reach it).
- No accounts or sync: clearing browser data clears your deck, notes and progress.
- Single user, single device; no sharing, no teacher view.
- Free models vary in quality and can be rate-limited; answers are study support, not a syllabus.
