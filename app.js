"use strict";
const bots = JSON.parse(document.getElementById("data").textContent);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LABEL = { training: "AI training", search: "AI search", user: "User fetch", other: "Other AI" };

// Lookup: whole-token, case-insensitive, longest token first (the same rule as the server files).
const byToken = new Map();
for (const b of bots) if (!b.r) for (const t of [b.n.toLowerCase(), ...b.t]) byToken.set(t, b);
const tokens = [...byToken.keys()].sort((a, b) => b.length - a.length).map(esc).join("|");
const pattern = new RegExp("(^|[^a-z0-9])(" + tokens + ")([^a-z0-9]|$)", "i");
const ua = document.getElementById("ua");
const result = document.getElementById("ua-result");
ua.addEventListener("input", () => {
  const text = ua.value.trim();
  if (!text) { result.textContent = ""; return; }
  const m = pattern.exec(text);
  const bot = m && byToken.get(m[2].toLowerCase());
  result.innerHTML = "";
  if (!bot) { result.textContent = "Not a known AI bot."; return; }
  const a = document.createElement("a");
  a.href = "/bots/" + slug(bot.n) + ".html";
  a.textContent = bot.n;
  result.append(a, " · " + bot.o + " · " + LABEL[bot.p]);
});

// Search and filter.
const rows = [...document.querySelectorAll("tbody tr")];
const q = document.getElementById("q");
const chips = [...document.querySelectorAll("[data-purpose]").values()].filter((el) => el.tagName === "BUTTON");
let purpose = "";
const apply = () => {
  const text = q.value.trim().toLowerCase();
  let shown = 0;
  for (const r of rows) {
    const ok = (!purpose || r.dataset.purpose === purpose) && (!text || r.dataset.text.includes(text));
    r.hidden = !ok;
    if (ok) shown++;
  }
  document.getElementById("empty").hidden = shown > 0;
};
q.addEventListener("input", apply);
for (const c of chips) c.addEventListener("click", () => {
  purpose = c.dataset.purpose;
  for (const o of chips) o.setAttribute("aria-pressed", String(o === c));
  apply();
});

// robots.txt builder.
const boxes = [...document.querySelectorAll("#robots input[type=checkbox]")];
const outEl = document.getElementById("robots-out");
const build = () => {
  const block = boxes.filter((b) => b.checked).map((b) => b.value);
  const list = bots.filter((b) => block.includes(b.p));
  outEl.textContent = list.length
    ? "# AI bots, from https://known-ai-bots.github.io\n" + list.map((b) => "User-agent: " + b.n).join("\n") + "\nDisallow: /"
    : "# Nothing blocked";
};
for (const b of boxes) b.addEventListener("change", build);
build();
document.getElementById("copy").addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText(outEl.textContent); e.target.textContent = "Copied"; }
  catch { e.target.textContent = "Select and copy the text above"; }
  setTimeout(() => (e.target.textContent = "Copy"), 2000);
});
