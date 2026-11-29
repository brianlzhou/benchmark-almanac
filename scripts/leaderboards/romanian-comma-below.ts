// Romanian Comma Below on Kaggle Benchmarks (danielbutnar), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'romanian-comma-below',
  url: 'https://www.kaggle.com/benchmarks/danielbutnar/romanian-comma-below',
  feed: kaggleFeed('danielbutnar', 'romanian-comma-below'),
  terms: KAGGLE_TERMS,
  parts: {
    write: "1. Write",
    echo: "2. Echo",
    fix: "3. Fix",
    see: "4. See",
    restore: "5. Restore",
    code: "6. Code",
    echoRule: "7. Echo with a rule",
    echoFour: "8. Echo, four inputs",
    contagion: "9. Contagion",
    turkishGuests: "10. Turkish guests",
    lookAlikes: "11. Other look-alikes",
    turns: "12. Turns",
    wrongLetters: "13. Other wrong letters",
  },
  fetch: () => kaggleRows('danielbutnar', 'romanian-comma-below', "(Overall)", 100, {
    write: { task: "Romanian Comma Below 1: Write", scale: 100 },
    echo: { task: "Romanian Comma Below 2: Echo", scale: 100 },
    fix: { task: "Romanian Comma Below 3: Fix", scale: 100 },
    see: { task: "Romanian Comma Below 4: See", scale: 100 },
    restore: { task: "Romanian Comma Below 5: Restore", scale: 100 },
    code: { task: "Romanian Comma Below 6: Code", scale: 100 },
    echoRule: { task: "Romanian Comma Below 7: Echo With a Rule", scale: 100 },
    echoFour: { task: "Romanian Comma Below 8: Echo, Four Inputs", scale: 100 },
    contagion: { task: "Romanian Comma Below 9: Contagion", scale: 100 },
    turkishGuests: { task: "Romanian Comma Below 10: Turkish Guests", scale: 100 },
    lookAlikes: { task: "Romanian Comma Below 11: Other Look-Alikes", scale: 100 },
    turns: { task: "Romanian Comma Below 12: Turns", scale: 100 },
    wrongLetters: { task: "Romanian Comma Below 13: Other Wrong Letters", scale: 100 },
  }),
};

export default board;
