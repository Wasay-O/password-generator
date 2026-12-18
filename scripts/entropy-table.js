// Prints a table of entropy bits for different lengths and character sets.
// The numbers come from lib/generator.js, so the README table and the code
// cannot drift apart.
//
//   node scripts/entropy-table.js

import { pool, entropyBits } from "../lib/generator.js";

export const LENGTHS = [12, 16, 20, 24, 32];

// Each row is a name and the options it uses. "look-alikes kept" turns the
// look-alike filter off, so the pool is bigger.
export const CONFIGS = [
  { name: "Lowercase only", options: { upper: false, digits: false, symbols: false } },
  { name: "Lowercase + digits", options: { upper: false, symbols: false } },
  { name: "All four (default)", options: {} },
  { name: "All four, look-alikes kept", options: { avoidAmbiguous: false } },
];

// One row per configuration: its pool size, then the bits for each length.
export function table() {
  return CONFIGS.map(({ name, options }) => {
    const { chars, groups } = pool(options);
    return {
      name,
      poolSize: chars.length,
      bits: LENGTHS.map((length) => entropyBits(length, groups)),
    };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = table();
  console.log(`| Character set | Pool | ${LENGTHS.map((l) => `${l} chars`).join(" | ")} |`);
  console.log(`|---|---|${LENGTHS.map(() => "---").join("|")}|`);
  for (const row of rows) {
    console.log(`| ${row.name} | ${row.poolSize} | ${row.bits.join(" | ")} |`);
  }
}
