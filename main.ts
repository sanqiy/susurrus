// "susurrus" — make.fun entry for "The Easiest Bounty in the World"
// (program/v1, Node 22+). Writes exactly one word to /output/entry.txt
// (or $MAKEFUN_OUTPUT_DIR / $MAKEFUN_OUTPUT). Gate, per the kit's
// RULES.txt: UTF-8 text, 1 to 280 characters, not only whitespace; the
// judge's brief adds that the entry must be exactly one word.
//
// Why this word: susurrus is Latin for a whispering, rustling sound —
// the murmur of leaves, of a crowd falling quiet. It is beautiful to
// say, strange enough that most readers have never met it, and it needs
// no explanation to land: say it aloud and you hear the sound it names.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const WORD = "susurrus";

const GATE = { minChars: 1, maxChars: 280 } as const;
const DEFAULT_OUTPUT = "/output/entry.txt";

// Every way the entry can fail the gate, as plain strings.
function gateProblems(text: string): string[] {
  const problems: string[] = [];
  const chars = [...text];
  if (chars.length < GATE.minChars) problems.push("entry is empty");
  if (chars.length > GATE.maxChars) {
    problems.push(
      `entry is ${chars.length} characters, over the ${GATE.maxChars} limit`,
    );
  }
  if (text.trim().length === 0) problems.push("entry is only whitespace");
  if (/\s/.test(text)) problems.push("entry must be exactly one word");
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("entry must contain no newline");
  }
  // A single word is letters only: no digits, punctuation or symbols.
  if (!/^[A-Za-z]+$/.test(text)) {
    problems.push("entry must be letters only");
  }
  // No control characters: the file is read aloud by a judge.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) {
    problems.push("entry contains control characters");
  }
  return problems;
}

// MAKEFUN_OUTPUT_DIR names the directory holding entry.txt;
// MAKEFUN_OUTPUT names the file itself when it ends in .txt, otherwise
// the directory; with neither, the grader's /output/entry.txt is used.
function outputPath(): string {
  const dirOverride = process.env.MAKEFUN_OUTPUT_DIR;
  if (dirOverride) return resolve(join(dirOverride, "entry.txt"));
  const override = process.env.MAKEFUN_OUTPUT;
  if (!override) return DEFAULT_OUTPUT;
  return override.endsWith(".txt")
    ? resolve(override)
    : resolve(join(override, "entry.txt"));
}

function main(): void {
  const problems = gateProblems(WORD);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`gate failed: ${problem}`);
    process.exit(1);
  }
  const path = outputPath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, WORD, "utf8");
  // Read back what was written and re-check it: the file on disk is
  // what the grader reads, so it must pass the gate byte for byte.
  const roundTripped = readFileSync(path, "utf8");
  if (roundTripped !== WORD) {
    console.error("gate failed: read-back does not match the entry");
    process.exit(1);
  }
  // Byte-level check as well: the UTF-8 encoding must be exactly the
  // word's bytes, with no BOM, no trailing newline, no extra bytes.
  const expectedBytes = Buffer.from(WORD, "utf8");
  const actualBytes = readFileSync(path);
  if (!actualBytes.equals(expectedBytes)) {
    console.error("gate failed: file bytes do not match the entry");
    process.exit(1);
  }
  const secondPass = gateProblems(roundTripped);
  if (secondPass.length > 0) {
    for (const problem of secondPass) {
      console.error(`gate failed on read-back: ${problem}`);
    }
    process.exit(1);
  }
  console.log(`wrote ${path} (${[...WORD].length} chars)`);
}

main();
