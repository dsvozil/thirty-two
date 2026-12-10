// Sprint feature-document renderer (TASK-010 / REQ-004).
//
// A tiny, dependency-free Markdown -> HTML converter for the *constrained* Markdown
// used by docs/sprints/sprint-NN/features.md:
//   * ATX headings `#` / `##`
//   * paragraphs, blockquotes, tables (GFM pipe tables)
//   * images `![alt](relative/path.svg)`, bold `**x**`, italic `*x*`, inline code `` `x` ``
//
// Security (RVW-012 / design.md): **raw HTML is disabled** — every piece of text is
// HTML-escaped, so any `<tag>` in the source is shown literally instead of executed.
// The page is a static file, never inlined into the React app, so there is no untrusted
// input path. A level-2 heading becomes a `<section class="feature">`; a heading suffix
// `(R1)` becomes a `<span class="tag">`. Exactly one `<img>` per feature is expected by
// TST-019 (tests/docs/features.test.ts).
//
// Usage: node tools/render-features.mjs [input.md] [output.html]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Escape the five HTML-significant characters so no raw HTML can survive. */
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Render the inline spans of a Markdown fragment (content is escaped first). */
function inline(text) {
  const token = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let out = "";
  let last = 0;
  let match;
  while ((match = token.exec(text)) !== null) {
    out += escapeHtml(text.slice(last, match.index));
    const value = match[0];
    if (value.startsWith("`")) {
      out += `<code>${escapeHtml(value.slice(1, -1))}</code>`;
    } else if (value.startsWith("**")) {
      out += `<strong>${escapeHtml(value.slice(2, -2))}</strong>`;
    } else {
      out += `<em>${escapeHtml(value.slice(1, -1))}</em>`;
    }
    last = match.index + value.length;
  }
  out += escapeHtml(text.slice(last));
  return out;
}

/** Turn a heading `Display text (R1)` into text plus a key tag, when a tag is present. */
function renderHeading(level, text) {
  if (level === 1) return `<h1>${inline(text)}</h1>`;
  const tag = /^(.*?)\s*\((R\d)\)$/.exec(text);
  const body = tag
    ? `${inline(tag[1])} <span class="tag">${escapeHtml(tag[2])}</span>`
    : inline(text);
  return `<h2>${body}</h2>`;
}

/** Split the source into blank-line-separated blocks of consecutive lines. */
function blocks(markdown) {
  const out = [];
  let current = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim() === "") {
      if (current.length) out.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) out.push(current);
  return out;
}

/** Render a GFM pipe table (first row = header, second row = separator). */
function renderTable(rows) {
  const cells = (row) =>
    row
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((cell) => cell.trim());
  const head = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  const th = head.map((cell) => `<th>${inline(cell)}</th>`).join("");
  const trs = body
    .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
    .join("\n        ");
  return `<table class="at-a-glance">\n        <thead><tr>${th}</tr></thead>\n        <tbody>${trs}</tbody>\n      </table>`;
}

/** Render one block (heading, table, blockquote, list, image, caption or paragraph). */
function renderBlock(block) {
  const first = block[0];
  const heading = /^(#{1,6})\s+(.*)$/.exec(first);
  if (heading) return { html: renderHeading(heading[1].length, heading[2].trim()), kind: "heading" };

  if (block.every((line) => line.trim().startsWith("|"))) {
    return { html: renderTable(block.map((line) => line.trim())), kind: "table" };
  }

  if (block.every((line) => /^>\s?/.test(line))) {
    const text = block.map((line) => line.replace(/^>\s?/, "")).join(" ");
    return { html: `<p>${inline(text)}</p>`, kind: "quote" };
  }

  const text = block.join(" ").trim();

  const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(text);
  if (image) {
    return {
      html: `<img class="pic" src="${escapeHtml(image[2])}" alt="${escapeHtml(image[1])}" />`,
      kind: "image",
    };
  }

  const caption = /^\*([^*]+)\*$/.exec(text);
  if (caption) return { html: `<p class="cap">${inline(caption[1])}</p>`, kind: "caption" };

  return { html: `<p>${inline(text)}</p>`, kind: "paragraph" };
}

const STYLE = `:root { --ink:#1a1a1a; --muted:#555; --line:#e4e4e7; --accent:#2563eb; --bg:#fafafa; }
      * { box-sizing: border-box; }
      body { margin:0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color:var(--ink); background:var(--bg); }
      header { background:#1e293b; color:#fff; padding:1.5rem 2rem; }
      header h1 { margin:0; font-size:1.5rem; }
      header p { margin:.3rem 0 0; color:#cbd5e1; font-size:.95rem; }
      main { max-width:820px; margin:0 auto; padding:2rem; }
      main > p { color:var(--muted); line-height:1.5; }
      .feature { background:#fff; border:1px solid var(--line); border-radius:12px; padding:1.5rem; margin-bottom:1.5rem; }
      .feature h2 { margin:0 0 .3rem; font-size:1.2rem; }
      .tag { display:inline-block; font-size:.75rem; color:#fff; background:var(--accent); border-radius:999px; padding:.1rem .6rem; vertical-align:middle; margin-left:.5rem; }
      .feature p { color:var(--muted); line-height:1.5; }
      .pic { display:block; margin:1rem auto .2rem; max-width:100%; }
      .cap { text-align:center; color:var(--muted); font-size:.85rem; margin:0 0 .5rem; }
      code { background:#f1f5f9; padding:.1rem .35rem; border-radius:4px; font-size:.9em; }
      header p code { background:#334155; color:#e2e8f0; }
      table.at-a-glance { border-collapse:collapse; width:100%; margin:1rem 0; }
      table.at-a-glance th, table.at-a-glance td { border:1px solid var(--line); padding:.4rem .6rem; text-align:left; font-size:.9rem; }
      table.at-a-glance th { background:#f1f5f9; }`;

/** Render the feature-document Markdown into a full, styled HTML page. */
export function renderFeatures(markdown) {
  const parsed = blocks(markdown).map(renderBlock);

  const titleBlock = parsed.find((block) => block.kind === "heading" && /^<h1>/.test(block.html));
  const title = titleBlock ? /<h1>([\s\S]*?)<\/h1>/.exec(titleBlock.html)[1] : "Features";

  const body = [];
  const header = [`<h1>${title}</h1>`];
  let inSection = false;
  for (const block of parsed) {
    if (block === titleBlock) continue;
    if (block.kind === "quote" && header.length === 1) {
      header.push(block.html);
      continue;
    }
    if (block.kind === "heading") {
      if (inSection) body.push("      </section>");
      body.push(`      <section class="feature">`);
      body.push(`        ${block.html}`);
      inSection = true;
      continue;
    }
    if (inSection) {
      body.push(`        ${block.html}`);
    } else {
      body.push(`      ${block.html}`);
    }
  }
  if (inSection) body.push("      </section>");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <style>
      ${STYLE}
    </style>
  </head>
  <body>
    <header>
      ${header.join("\n      ")}
    </header>
    <main>
${body.join("\n")}
    </main>
  </body>
</html>
`;
}

function main() {
  const input = process.argv[2] ?? path.join(REPO_ROOT, "docs", "sprints", "sprint-01", "features.md");
  const output = process.argv[3] ?? path.join(REPO_ROOT, "docs", "sprints", "sprint-01", "features.html");
  const html = renderFeatures(readFileSync(input, "utf8"));
  writeFileSync(output, html, "utf8");
  process.stdout.write(`rendered ${path.relative(REPO_ROOT, input)} -> ${path.relative(REPO_ROOT, output)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
