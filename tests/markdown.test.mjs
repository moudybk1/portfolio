import assert from "node:assert/strict";
import { test } from "node:test";
import { createLoader } from "./helpers/load-ts.mjs";

const { splitParagraphs } = createLoader()("src/lib/markdown.ts");

test("each line typed with Enter becomes its own paragraph", () => {
  assert.equal(
    splitParagraphs("First.\r\nSecond.\r\n\r\nThird.\nFourth."),
    "First.\n\nSecond.\n\nThird.\n\nFourth.",
  );
});

test("lists, quotes, tables and code keep their single line breaks", () => {
  const blocks = [
    "Intro:\n- one\n- two\n  still two",
    "1. one\n2. two",
    "> quoted\n> more",
    "| a | b |\n| - | - |\n| 1 | 2 |",
    "```\nline one\nline two\n```",
  ];
  for (const block of blocks) {
    assert.equal(splitParagraphs(block), block);
  }
});

test("a line break inside a paragraph stays a line break", () => {
  assert.equal(splitParagraphs("Roses are red,  \nviolets are blue."), "Roses are red,  \nviolets are blue.");
  assert.equal(splitParagraphs("One\\\nTwo"), "One\\\nTwo");
});

test("text after a list or code block starts a new paragraph", () => {
  assert.equal(splitParagraphs("- item\nAfter."), "- item\n\nAfter.");
  assert.equal(splitParagraphs("```\ncode\n```\nAfter."), "```\ncode\n```\n\nAfter.");
});

const { excerptFrom } = createLoader()("src/lib/markdown.ts");

test("the excerpt is plain text from the opening, skipping headings and images", () => {
  assert.equal(
    excerptFrom("![cover](/media/x)\n\n## Intro\n\nMost **traders** lose, says [the data](https://x.y).\n- Fewer trades win."),
    "Most traders lose, says the data. Fewer trades win.",
  );
});

test("a long excerpt stops at a word with an ellipsis", () => {
  const out = excerptFrom("word ".repeat(80), 40);
  assert.ok(out.length <= 40 && out.endsWith("word…"), out);
});

test("HTML entities in pasted text become the characters they stand for", () => {
  assert.equal(excerptFrom("The S&amp;P 500 fell &#8212; again &lt;3"), "The S&P 500 fell — again <3");
});
