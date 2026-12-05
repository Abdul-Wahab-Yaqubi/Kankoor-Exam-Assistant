// Shared helpers: escaping, a tiny Markdown renderer, toasts and the AI fetch.

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(text) {
  let out = esc(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return out;
}

/** Markdown subset: headings, bullets, bold, inline code, paragraphs. */
export function md(text) {
  const blocks = String(text || "").split(/\n{2,}/);
  const html = [];

  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim().length > 0);
    if (lines.length === 0) continue;

    const heading = lines[0].match(/^(#{1,4})\s+(.*)$/);
    if (heading && lines.length === 1) {
      html.push(`<h3>${inline(heading[2])}</h3>`);
      continue;
    }

    const isList = lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
    if (isList) {
      const items = lines
        .map((l) => `<li>${inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""))}</li>`)
        .join("");
      html.push(`<ul>${items}</ul>`);
      continue;
    }

    if (heading) {
      html.push(`<h3>${inline(heading[2])}</h3>`);
    }
    const rest = heading ? lines.slice(1) : lines;
    for (const line of rest) html.push(`<p>${inline(line)}</p>`);
  }

  return `<div class="md">${html.join("")}</div>`;
}

let toastTimer;
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

export async function aiRequest(body) {
  let res;
  try {
    res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Is it still running?");
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }

  if (!res.ok) {
    throw new Error(data.error || `The AI request failed (${res.status}).`);
  }
  return data;
}

export async function loadAiStatus() {
  try {
    const res = await fetch("/api/ai");
    if (!res.ok) throw new Error("bad status");
    return await res.json();
  } catch {
    return { configured: false, models: [], defaultModel: "" };
  }
}

export function firstLine(text, max = 120) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1) + "…" : clean;
}

export function courseOptions(subjects, selected) {
  return subjects
    .map(
      (s) =>
        `<option value="${s.id}"${s.id === selected ? " selected" : ""}>${esc(s.name)}</option>`,
    )
    .join("");
}
