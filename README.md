# Password Generator

A password generator that follows common security practices. The browser demo does not store passwords or send them to a server. It comes in two forms: a browser page, and a command-line tool.

> **Authorship:** Written by AI (Claude) as a practice project. The password rules are simple examples, and the project has not been audited.

## The problem

"Use a strong password" is advice, not a tool. Two things make a generated password strong, and both are easy to get wrong in code:

- **Where the randomness comes from.** `Math.random()` is predictable enough that a password built from it can be guessed. It must come from the platform's cryptographic source.
- **How the random numbers are turned into characters.** Taking a random number modulo the pool size quietly favours some characters over others, which shaves real strength off every password.

This project gets both right, shows the arithmetic behind the strength estimate, and tests the parts that are easy to break.

## Quick start

**Browser:** [Try the live demo](https://wasay-bit.github.io/password-generator/). To run it locally, serve the repository over HTTP, then open `http://localhost:8000/` (for example, run `python3 -m http.server 8000` from the repo root, or use any static server). There is no build step. The browser demo generates character passwords; passphrase mode is CLI-only.

**GitHub Pages:** in **Settings → Pages**, select **Deploy from a branch**, then **main** and **/ (root)**. GitHub shows the public URL once deployment succeeds.

**Command line** (Node.js 18 or newer, no packages needed):

```bash
node cli.js                        # one 20-character password
node cli.js --length 32 --count 5  # five 32-character passwords
node cli.js --no-symbols           # letters and digits only
node cli.js --passphrase --words 8 # eight random words instead
node cli.js --help                 # all options
```

**Tests:**

```bash
npm test
```

## How strong is it?

The character generator reports **min-entropy**, rounded down: minus log₂ of the probability of the most likely individual password. With one character set this is length × log₂(pool size). With multiple sets the generator forces one character from each before shuffling, so outputs are not equally likely. The calculation accounts for that extra weighting instead of treating every string from the full pool as equally likely. The values below are generated from the same code used by the browser and CLI.

| Character set | Pool | 12 chars | 16 chars | 20 chars | 24 chars | 32 chars |
|---|---|---|---|---|---|---|
| Lowercase only | 24 | 55 | 73 | 91 | 110 | 146 |
| Lowercase + digits | 32 | 59 | 79 | 99 | 119 | 159 |
| All four (default) | 81 | 74 | 100 | 125 | 151 | 202 |
| All four, look-alikes kept | 87 | 76 | 102 | 127 | 153 | 205 |

Two things worth reading off that table:

- **Length does more than symbols.** Going from 12 to 24 characters in the default set adds 77 bits. Switching from lowercase only to all four sets at 12 characters adds 19 bits. Length is the cheaper lever.
- **The look-alike filter costs very little.** Removing characters that are easy to misread drops the pool from 87 to 81, which is 2 bits at 20 characters. That is a good trade for a password someone has to type.

The generator labels a password Weak under 60 bits, Reasonable from 60, Strong from 80, and Very strong from 100. The default 20 characters reach 125.

## Passphrases

A passphrase is a few random words joined together. The point is that a person can remember it without writing it down, which matters for the one password that protects a password manager.

```bash
node cli.js --passphrase                # five words
node cli.js --passphrase --words 8
node cli.js --passphrase --capitalize --separator "."
```

Each word is chosen independently from `lib/wordlist.js`, so it carries log₂(list size) bits, and the total is the number of words times that. `npm run passphrases` prints the comparison below from the real code.

| Option | Bits (rounded down) | Characters typed | Bits per character |
|---|---|---|---|
| 12 random characters | 74 | 12 | 6.17 |
| 16 random characters | 100 | 16 | 6.25 |
| 20 random characters | 125 | 20 | 6.25 |
| 24 random characters | 151 | 24 | 6.29 |
| 5 words from this list (250 words) | 39 | 27 | 1.44 |
| 6 words from this list (250 words) | 47 | 33 | 1.42 |
| 8 words from this list (250 words) | 63 | 45 | 1.4 |
| 10 words from this list (250 words) | 79 | 56 | 1.41 |
| 6 Diceware words (7776 words) | 77 | 33 | 2.33 |
| 8 Diceware words (7776 words) | 103 | 45 | 2.29 |

The table says something less flattering than the usual "passphrases are stronger" claim, and it is worth reading carefully:

- **A passphrase is not stronger than random characters.** Every random-character option beats every passphrase on bits per character typed, by about four to one. Eight words from this list give 63 bits and take 45 characters to type; twelve random characters give 74 bits in twelve. If the only goal is entropy per keystroke, random characters win.
- **The word list is the whole game.** Six words from this list are worth 47 bits. Six Diceware words, from a list of 7776, are worth 77. Same number of words, same typing, 30 more bits. That is why real passphrase systems use a big list: 250 words is 7.97 bits per word, 7776 is 12.93.
- **This list is small on purpose.** It is short enough to read and check, which is why it is in the repo. It is not a good list for real use, and the table is here to show the difference rather than to hide it.

So the honest summary: use a passphrase when you have to memorise it, use random characters when something else can remember it, and if you want a passphrase, the list size matters more than the word count.

## Design choices

- **Secure randomness.** Uses the platform's cryptographic random source (`crypto.getRandomValues`), never `Math.random`. A test replaces `Math.random` with a function that throws, so the code fails loudly if it ever reaches for it.
- **No modulo bias.** A 32-bit random number taken modulo 81 does not divide evenly, so the low characters would come up slightly more often. Draws from the leftover top of the range are thrown away and redrawn (rejection sampling), and a test proves the discarded value is discarded.
- **Guaranteed character mix.** If several character types are selected, every password contains at least one of each. The result is shuffled, so those characters are not always at the start.
- **Min-entropy.** Accounts for the guaranteed character mix and uses the same calculation in the browser and CLI.
- **No browser storage.** The page does not log, save, or transmit passwords. Copy puts the password on the system clipboard; the CLI prints to standard output.
- **Look-alike filter.** Optionally removes characters that are easy to confuse (0, O, 1, l, I).

## Files

- `lib/generator-core.js`: shared generator, character sets, min-entropy, and strength labels.
- `lib/generator.js`: Node 18 adapter for the shared generator.
- `lib/passphrase.js`: passphrase mode (word choice, entropy, bits per character).
- `lib/wordlist.js`: the 250-word list, ten words for each letter except x.
- `cli.js`: the command-line tool. Uses `lib/generator.js` and `lib/passphrase.js`.
- `index.html` and `browser.js`: standalone browser entry point.
- `client.js`: shared browser/Gadget UI.
- `server.js`: a placeholder for the Gadget platform. It doesn't handle passwords.
- `scripts/entropy-table.js`: prints the table above from the real character sets.
- `scripts/passphrase-table.js`: prints the passphrase comparison from the real word list.
- `test/generator.test.js`: tests for the core: randomness, rejection sampling, character rules, errors, entropy, and strength labels.
- `test/passphrase.test.js`: tests for the word list, the entropy maths, and the comparison table.
- `test/entropy-table.test.js`: checks the table, so the README cannot drift away from the code.
- `test/sync.test.js`: checks that the Node and browser entry points agree on scripted random draws.
- `LEARNING.md`: a walkthrough of how the code works.
- `WRITEUP.md`: what the project shows and what it doesn't.

## Tests and CI

Tests run with `npm test`. They also run automatically on every push and pull request through GitHub Actions (`.github/workflows/tests.yml`).

## Limitations

- The passphrase word list is too small for real use, and the README table shows what that costs: 250 words is 7.97 bits per word against Diceware's 12.93. It is in the repo to be read and checked, not to be relied on.
- The entropy figure assumes the generator is working correctly. It measures the generator's randomness, not how well a password resists cracking. A reused password can be compromised regardless of its min-entropy.
- Anything shown on screen is only as safe as the device and browser it runs on.
- It's not audited. Use a password manager for real accounts.
