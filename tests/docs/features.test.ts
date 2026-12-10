// TST-019 — the sprint feature document is complete (REQ-004, level: policy).
// Static contract check over every sprint's Markdown source and its rendered HTML:
//   * one named section per feature implemented in the sprint (sprint 1: R1, R2, R3, R5;
//     sprint 2: R4 — the bot opponent);
//   * exactly one `<img>` element per feature in the rendered HTML;
//   * every image is an SVG committed in the repository, referenced with a relative path.
// TST-019 is the shared doc-contract policy test for REQ-004, the *recurring* per-sprint
// feature document: the same contract is checked against each sprint's instance. The sprint-2
// instance checks docs/sprints/sprint-02/features.md + features.html (the bot opponent).
// Source: REQ-004 acceptance criteria 1-3 + docs/sprints/sprint-01/test-strategy.md (TST-019)
// and docs/sprints/sprint-02/test-strategy.md (TST-020..029, the bot).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** A feature implemented in a sprint, with a stable key and a fragment of its section heading. */
interface FeatureRef {
  key: string;
  headingIncludes: string;
}

/** One sprint instance of the recurring feature document (REQ-004). */
interface SprintDoc {
  sprint: number;
  /** Sprint artefact directory, relative to the repository root. */
  dir: string;
  /** The features implemented in that sprint — one named section + one image each. */
  features: readonly FeatureRef[];
}

/**
 * Every sprint instance of the feature document, in order. Add a sprint here when a new
 * feature document is produced; the same TST-019 contract then applies to it unchanged.
 */
const SPRINTS: readonly SprintDoc[] = [
  {
    sprint: 1,
    dir: "docs/sprints/sprint-01",
    features: [
      { key: "R1", headingIncludes: "Deck, shuffle" },
      { key: "R2", headingIncludes: "Trick resolution" },
      { key: "R3", headingIncludes: "Round & match scoring" },
      { key: "R5", headingIncludes: "Turn order" },
    ],
  },
  {
    sprint: 2,
    dir: "docs/sprints/sprint-02",
    features: [{ key: "R4", headingIncludes: "bot opponent" }],
  },
  {
    sprint: 3,
    dir: "docs/sprints/sprint-03",
    features: [
      { key: "U1", headingIncludes: "Playable match page" },
      { key: "U2", headingIncludes: "keyboard" },
    ],
  },
];

interface Section {
  heading: string;
  body: string;
}

/** Split a Markdown document into its level-2 (`## `) sections. */
function featureSections(markdown: string): Section[] {
  const sections: Section[] = [];
  let current: { heading: string; body: string[] } | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      if (current) sections.push({ heading: current.heading, body: current.body.join("\n") });
      current = { heading: heading[1]!, body: [] };
    } else if (current) {
      current.body.push(line);
    }
  }
  if (current) sections.push({ heading: current.heading, body: current.body.join("\n") });
  return sections;
}

/** Every Markdown image reference `![alt](src)` in a fragment. */
function markdownImages(text: string): { alt: string; src: string }[] {
  return [...text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((m) => ({ alt: m[1]!, src: m[2]! }));
}

/** The `<section>…</section>` blocks of the rendered page. */
function htmlSections(html: string): string[] {
  return [...html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)].map((m) => m[1]!);
}

/** Decode the entities the renderer emits, so heading text can be matched in the HTML. */
function decodeEntities(html: string): string {
  return html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/** True for a repository-relative image path (no scheme, no absolute root). */
function isRelativePath(src: string): boolean {
  return !/^[a-z][a-z0-9+.-]*:/i.test(src) && !src.startsWith("//") && !src.startsWith("/");
}

for (const sprint of SPRINTS) {
  const DOC_DIR = path.join(ROOT, sprint.dir);
  const MD_PATH = path.join(DOC_DIR, "features.md");
  const HTML_PATH = path.join(DOC_DIR, "features.html");
  const EXPECTED_FEATURES = sprint.features;

  describe(`TST-019 sprint ${sprint.sprint} feature document (REQ-004)`, () => {
    it("TST-019 both the Markdown source and the rendered HTML exist", () => {
      expect(existsSync(MD_PATH), `missing ${path.relative(ROOT, MD_PATH)}`).toBe(true);
      expect(existsSync(HTML_PATH), `missing ${path.relative(ROOT, HTML_PATH)}`).toBe(true);
    });

    it("TST-019 has a document title and one named section per implemented feature (REQ-004 AC1)", () => {
      const markdown = readFileSync(MD_PATH, "utf8");
      expect(markdown, "expected a level-1 title").toMatch(/^#\s+\S/m);

      const sections = featureSections(markdown);
      expect(sections).toHaveLength(EXPECTED_FEATURES.length);
      for (const feature of EXPECTED_FEATURES) {
        const matches = sections.filter((s) => s.heading.includes(feature.headingIncludes));
        expect(matches, `expected one ${feature.key} section titled “${feature.headingIncludes}”`).toHaveLength(1);
        expect(matches[0]!.body.trim().length, `${feature.key} section needs a “how it works” paragraph`).toBeGreaterThan(0);
      }
    });

    it("TST-019 each Markdown section references exactly one SVG by relative path (REQ-004 AC3)", () => {
      const markdown = readFileSync(MD_PATH, "utf8");
      for (const section of featureSections(markdown)) {
        const images = markdownImages(section.body);
        expect(images, `section “${section.heading}” needs exactly one image`).toHaveLength(1);
        const { src } = images[0]!;
        expect(src.toLowerCase(), `image “${src}” must be an SVG`).toMatch(/\.svg$/);
        expect(isRelativePath(src), `image “${src}” must be a relative path`).toBe(true);
        expect(existsSync(path.resolve(DOC_DIR, src)), `image “${src}” must be committed in the repo`).toBe(true);
        expect(readFileSync(path.resolve(DOC_DIR, src), "utf8"), `image “${src}” must be an SVG document`).toContain("<svg");
      }
    });

    it("TST-019 the rendered HTML has the same sections with exactly one <img> each (REQ-004 AC2)", () => {
      const html = readFileSync(HTML_PATH, "utf8");
      const sections = htmlSections(html);
      expect(sections).toHaveLength(EXPECTED_FEATURES.length);

      for (const feature of EXPECTED_FEATURES) {
        const withHeading = sections.filter((s) => new RegExp(feature.headingIncludes, "i").test(decodeEntities(s)));
        expect(withHeading, `expected the HTML to render the ${feature.key} section`).toHaveLength(1);
      }

      const totalImages = [...html.matchAll(/<img\b[^>]*>/g)];
      expect(totalImages, "exactly one <img> per feature, no extras").toHaveLength(EXPECTED_FEATURES.length);

      const markdown = readFileSync(MD_PATH, "utf8");
      const mdImages = featureSections(markdown).flatMap((s) => markdownImages(s.body).map((i) => i.src));

      sections.forEach((section, index) => {
        const images = [...section.matchAll(/<img\b[^>]*>/g)];
        expect(images, `section ${index + 1} must contain exactly one <img>`).toHaveLength(1);
        const src = /<img\b[^>]*\bsrc="([^"]+)"/.exec(images[0]![0])?.[1] ?? "";
        expect(src.toLowerCase(), `image “${src}” must be an SVG`).toMatch(/\.svg$/);
        expect(isRelativePath(src), `image “${src}” must be a relative path`).toBe(true);
        expect(src, "each feature must show its own image").toBe(mdImages[index]);
        expect(existsSync(path.resolve(DOC_DIR, src)), `image “${src}” must be committed in the repo`).toBe(true);
      });
    });
  });
}
