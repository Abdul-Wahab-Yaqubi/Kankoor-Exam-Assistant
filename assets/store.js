// Local-first storage: everything the student does lives in localStorage.
// No accounts in this draft — for a shared device the deck and chat can be cleared.

export const KEYS = {
  profile: "kankoor.profile.v1",
  cards: "kankoor.cards.v1",
  progress: "kankoor.progress.v1",
  chat: "kankoor.chat.v1",
  summary: "kankoor.summary.v1",
};

export const state = {
  // theme: "" follows the operating system; "light"/"dark" are explicit.
  // lang: interface language — "en", "fa" (Dari) or "ps" (Pashto).
  profile: { name: "", fieldId: "", examDate: "", theme: "", lang: "en" },
  cards: [],
  progress: {},
  chat: [],
  summary: null,
  ai: { configured: false, models: [], defaultModel: "" },
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveProfile() {
  write(KEYS.profile, state.profile);
}
export function saveCards() {
  write(KEYS.cards, state.cards);
}
export function saveProgress() {
  write(KEYS.progress, state.progress);
}
export function saveChat() {
  write(KEYS.chat, state.chat);
}
export function saveSummary() {
  write(KEYS.summary, state.summary);
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function loadAll() {
  state.profile = { ...state.profile, ...read(KEYS.profile, {}) };
  state.cards = read(KEYS.cards, []);
  state.progress = read(KEYS.progress, {});
  state.chat = read(KEYS.chat, []);
  state.summary = read(KEYS.summary, null);
}

// ---------- dates ----------

const DAY = 86400000;

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(days) {
  return new Date(Date.now() + days * DAY).toISOString().slice(0, 10);
}

export function daysUntil(dateString) {
  if (!dateString) return null;
  const target = new Date(dateString + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - start.getTime()) / DAY);
}

export function formatDate(dateString, opts) {
  if (!dateString) return "";
  const d = new Date(dateString + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", opts || { day: "numeric", month: "short", year: "numeric" });
}

// ---------- progress ----------

export function recordAnswer(subjectId, correct) {
  const entry = state.progress[subjectId] || { answered: 0, correct: 0, reviews: 0 };
  entry.answered += 1;
  if (correct) entry.correct += 1;
  state.progress[subjectId] = entry;
  saveProgress();
}

export function mastery(subjectId) {
  const p = state.progress[subjectId];
  if (!p || p.answered === 0) return 0;
  return Math.round((p.correct / p.answered) * 100);
}

// ---------- flashcards (SM-2 lite) ----------

export function makeCard({ subject, front, back, hint }) {
  return {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    subject: subject || "general",
    front: String(front).trim(),
    back: String(back).trim(),
    hint: hint ? String(hint).trim() : "",
    ease: 2.3,
    intervalDays: 0,
    due: today(),
    reps: 0,
    lapses: 0,
  };
}

export function isDue(card) {
  return card.due <= today();
}

export function dueCards() {
  return state.cards.filter(isDue);
}

export function reviewCard(card, grade) {
  let ease = card.ease;
  let intervalDays = card.intervalDays;
  let lapses = card.lapses;

  if (grade === "again") {
    ease = Math.max(1.3, ease - 0.25);
    intervalDays = 0;
    lapses += 1;
  } else if (grade === "hard") {
    ease = Math.max(1.3, ease - 0.1);
    intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
  } else if (grade === "good") {
    intervalDays = intervalDays <= 0 ? 1 : Math.round(intervalDays * ease);
  } else if (grade === "easy") {
    ease = Math.min(3.2, ease + 0.1);
    intervalDays = intervalDays <= 0 ? 3 : Math.round(intervalDays * ease * 1.3);
  }

  const updated = {
    ...card,
    ease,
    intervalDays,
    lapses,
    reps: card.reps + 1,
    due: addDays(intervalDays),
  };

  state.cards = state.cards.map((c) => (c.id === card.id ? updated : c));
  saveCards();

  const entry = state.progress[card.subject] || { answered: 0, correct: 0, reviews: 0 };
  entry.reviews += 1;
  state.progress[card.subject] = entry;
  saveProgress();

  return updated;
}
