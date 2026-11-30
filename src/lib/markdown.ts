// Shared by the article page and the admin preview, so it must stay pure.

// Lines that carry on the block above them: lists, quotes, tables, indents.
const CONTINUES = /^(\s|[-*+] |\d+[.)] |>|\|)/;
const FENCE = /^\s*(```|~~~)/;
// A line break inside a paragraph (Shift+Enter in the editor).
const HARD_BREAK = /( {2}|\\)$/;

// Writers press Enter once to start a new paragraph, as in any editor, but
// Markdown joins such lines into one paragraph. Give each line its own block,
// except lines that continue a list, quote, table or code block.
// ponytail: hard-wrapped Markdown (lines broken at 80 columns) splits too.
export function splitParagraphs(markdown: string): string {
  const lines = markdown.split(/\r\n?|\n/);
  let inFence = false;
  return lines
    .map((line, index) => {
      const keep =
        inFence ||
        index === 0 ||
        !lines[index - 1].trim() ||
        HARD_BREAK.test(lines[index - 1]) ||
        !line.trim() ||
        CONTINUES.test(line);
      if (FENCE.test(line)) inFence = !inFence;
      return keep ? line : `\n${line}`;
    })
    .join("\n");
}

// A plain-text summary for search results and link previews, taken from the
// opening of the article when no short description was written.
export function excerptFrom(markdown: string, limit = 160): string {
  const text = splitParagraphs(markdown)
    .split(/\n{2,}/)
    .filter((block) => !/^\s*(#|!\[|```|~~~|\|)/.test(block))
    .join(" ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-*+]|\d+[.)]|>)\s+/gm, "")
    .replace(/[*_`~]/g, "")
    // Pasted text can carry HTML entities, which Markdown shows as characters.
    .replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code: string) => {
      const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
      if (code[0] !== "#") return named[code.toLowerCase()];
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isNaN(point) ? entity : String.fromCodePoint(point);
    })
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.-]+$/, "")}…`;
}
