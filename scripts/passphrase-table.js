// Compares passphrases with random characters: how many bits each option is
// worth, and how many characters a person has to type to get them.
//
// The numbers come from lib/passphrase.js and lib/generator.js, so the README
// table and the code cannot drift apart.
//
//   node scripts/passphrase-table.js

import { passphraseEntropy, DICEWARE_WORDS, DEFAULT_SEPARATOR } from "../lib/passphrase.js";
import { WORDS } from "../lib/wordlist.js";
import { pool, entropyBits } from "../lib/generator.js";

// The average word in the list, plus a separator, is how long one word of a
// passphrase is on screen.
const AVG_WORD = WORDS.reduce((sum, w) => sum + w.length, 0) / WORDS.length;
const AVG_STEP = AVG_WORD + DEFAULT_SEPARATOR.length;

const typedLength = (words) => Math.round(words * AVG_STEP - DEFAULT_SEPARATOR.length);

export function rows() {
  const { groups } = pool();
  const out = [];

  for (const length of [12, 16, 20, 24]) {
    const bits = entropyBits(length, groups);
    out.push({
      name: `${length} random characters`,
      bits,
      typed: length,
      bitsPerCharacter: Math.round((bits / length) * 100) / 100,
    });
  }

  for (const words of [5, 6, 8, 10]) {
    const bits = passphraseEntropy(words, WORDS.length);
    const typed = typedLength(words);
    out.push({
      name: `${words} words from this list (${WORDS.length} words)`,
      bits,
      typed,
      bitsPerCharacter: Math.round((bits / typed) * 100) / 100,
    });
  }

  for (const words of [6, 8]) {
    const bits = passphraseEntropy(words, DICEWARE_WORDS);
    const typed = typedLength(words);
    out.push({
      name: `${words} Diceware words (${DICEWARE_WORDS} words)`,
      bits,
      typed,
      bitsPerCharacter: Math.round((bits / typed) * 100) / 100,
    });
  }

  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("| Option | Bits (rounded down) | Characters typed | Bits per character |");
  console.log("|---|---|---|---|");
  for (const row of rows()) {
    console.log(`| ${row.name} | ${row.bits} | ${row.typed} | ${row.bitsPerCharacter} |`);
  }
}
