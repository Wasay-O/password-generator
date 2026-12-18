# Write-up: Password Generator

> **Authorship:** Written by AI (Claude) as a practice project.

## The problem

Most "password generator" code looks fine and is subtly wrong. Two mistakes are common:

1. **`Math.random()`.** It is fast and convenient, and it is not unpredictable. A password built from it can be reproduced by someone who knows roughly when it was made.
2. **Modulo bias.** `randomValue % poolSize` is the obvious way to pick a character. When the pool size does not divide the random range evenly, the first few characters come up more often than the rest. The loss is small per character and real over twenty characters.

Neither mistake shows up in a demo. Both show up in tests, if the tests are written to catch them.

## What I built

- A core module (`lib/generator.js`) with the random source injected, so tests can force exact outcomes.
- A command-line tool and a browser page on top of it.
- A table of entropy for different settings, generated from the real character sets rather than typed by hand.
- A passphrase mode (`lib/passphrase.js` plus a 250-word list), and a comparison of what a word is worth against what a character is worth.
- Tests cover rejection sampling, the character mix, validation, min-entropy, the word list, and Node/browser parity.

## Decisions worth explaining

- **The random source is a parameter.** `randomInt(max, fill)` takes the fill function, defaulting to the cryptographic one. That is what makes the bias test possible: the test supplies a scripted value and asserts it is thrown away.
- **The test bans `Math.random` by making it throw.** A test that merely checks the output looks random would pass with `Math.random`. Replacing it with a function that throws turns "did we use the right source" into a hard pass or fail.
- **The README table is tested.** `scripts/entropy-table.js` computes the table from `lib/generator.js`, and `test/entropy-table.test.js` pins the numbers the README quotes. Documentation that disagrees with the code is a bug, so it is tested like one.
- **The browser and Node use the same generator.** Both call the shared core; the Node adapter provides the cryptographic random source on Node 18.
- **Look-alikes are removed by default.** A password a person has to type into a device is worse if `l` and `1` are indistinguishable. The table shows the cost: 2 bits at 20 characters.

## What the numbers show

- Length beats complexity. 12 → 24 characters in the default set adds 77 bits; switching from lowercase only to all four sets at 12 characters adds 19.
- The look-alike filter is nearly free: 87 characters down to 81 costs 2 bits at 20 characters.
- The default 20 characters reach 125 bits, which clears the project's "Very strong" threshold of 100.

## The passphrase result, which is not the one I expected

I added passphrase mode expecting to show that words beat characters for anything a person has to remember. The comparison table says otherwise, and I left it that way.

Eight words from the 250-word list are worth 63 bits and take 45 characters to type. Twelve random characters are worth 74 bits and take twelve. Per keystroke, random characters win by about four to one, and no number of words from this list closes the gap: 10 words reach 79 bits at 56 characters.

The reason is the list size. A word carries log₂(list size) bits, so 250 words is 7.97 bits and Diceware's 7776 is 12.93. Six words from this list are worth 47 bits; six Diceware words are worth 77. Same typing, 30 bits more. Word count feels like the dial that matters and is not: the list is.

So the honest conclusion is narrower than the usual claim. A passphrase is worth using when a human has to memorise it, because 63 bits of memorable beats 126 bits of written-on-a-sticky-note. It is not a way to get more entropy per character, and a small list is not a cheap version of a good one.

## What I learned

- The interesting bugs in a generator are invisible in its output. Testing them needs the randomness to be injectable, which changes the design, not just the tests.
- Entropy is arithmetic, not opinion. Writing the table as a script that reads the real character sets removed a whole class of "the README says 120" errors. It said 120; the real figure was 126.
- Sharing one generator across Node and the browser avoids having to keep two implementations in sync.

## Limits

- The entropy figure describes the generator, not the password's fate. A 126-bit password that is reused, phished, or typed into a compromised machine is still lost.
- No defence against a bad random source in the browser. If the platform's crypto is broken, this project is broken with it.
- The word list is too small to recommend. 250 words is 7.97 bits per word; the table shows exactly what that costs, but someone reading only the feature list might still use it. Real passphrase use needs a list of several thousand words.
- Not audited. The character sets and thresholds are reasonable choices, not a standard.

## Next steps I would take

- Ship a real 7776-word list, or generate one from a public word list, so passphrase mode is usable rather than demonstrative.
- Add the standalone browser smoke test to CI.
- Add a check that no generated password is ever written to a log or a file, as a regression test.
