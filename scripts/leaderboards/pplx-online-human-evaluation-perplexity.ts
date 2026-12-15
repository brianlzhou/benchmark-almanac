import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Figure 2. Rows win against columns. A blank diagonal denotes no comparison.
const names = [
  "pplx-7b-online",
  "pplx-70b-online",
  "llama2-70b-chat",
  "gpt-3.5-turbo-1106"
];
const keys = [
  "pplx7",
  "pplx70",
  "llama70",
  "gpt35"
];
const rates: Record<string, (number | null)[][]> = {
  "holistic": [
    [
      null,
      32,
      53,
      59
    ],
    [
      28,
      null,
      51,
      64
    ],
    [
      29,
      24,
      null,
      42
    ],
    [
      22,
      24,
      33,
      null
    ]
  ],
  "freshness": [
    [
      null,
      12,
      56,
      72
    ],
    [
      14,
      null,
      59,
      66
    ],
    [
      8,
      8,
      null,
      27
    ],
    [
      4,
      6,
      18,
      null
    ]
  ],
  "factuality": [
    [
      null,
      4,
      32,
      36
    ],
    [
      16,
      null,
      40,
      30
    ],
    [
      10,
      12,
      null,
      14
    ],
    [
      10,
      8,
      24,
      null
    ]
  ],
  "helpfulness": [
    [
      null,
      24,
      28,
      28
    ],
    [
      34,
      null,
      40,
      32
    ],
    [
      46,
      32,
      null,
      34
    ],
    [
      46,
      36,
      40,
      null
    ]
  ]
};
const image = "https://cdn.sanity.io/images/aqo64vfr/production/61165ee5843b7d2d9dfa1d3df1d48ce96912bf4b-2387x2350.png?w=2387&q=80&fit=max&auto=format";

const board: Leaderboard = {
  "benchmark": "pplx-online-human-evaluation-perplexity",
  "url": "https://www.perplexity.ai/hub/blog/introducing-pplx-online-llms",
  "feed": "https://cdn.sanity.io/images/aqo64vfr/production/61165ee5843b7d2d9dfa1d3df1d48ce96912bf4b-2387x2350.png?w=2387&q=80&fit=max&auto=format",
  "static": "paper",
  "terms": "Public aggregate chart labels from the original publisher. Attribution and publisher terms apply.",
  "headline": "The Almanac averages the three rounded holistic win rates for each model in Figure 2. Ties count as zero wins. Perplexity reports Elo separately.",
  "parts": {
    "freshness": {
      "name": "Freshness",
      "group": "Preference by criterion",
      "unit": "%",
      "better": "higher",
      "note": "The Almanac averages the three published opponent win rates."
    },
    "factuality": {
      "name": "Factuality",
      "group": "Preference by criterion",
      "unit": "%",
      "better": "higher",
      "note": "The Almanac averages the three published opponent win rates."
    },
    "helpfulness": {
      "name": "Helpfulness",
      "group": "Preference by criterion",
      "unit": "%",
      "better": "higher",
      "note": "The Almanac averages the three published opponent win rates."
    }
  },
  "stats": {
    "holisticVsPplx70": {
      "name": "Holistic wins against pplx-70b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "holisticVsLlama70": {
      "name": "Holistic wins against llama2-70b-chat",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "holisticVsGpt35": {
      "name": "Holistic wins against gpt-3.5-turbo-1106",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "freshnessVsPplx70": {
      "name": "Freshness wins against pplx-70b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "freshnessVsLlama70": {
      "name": "Freshness wins against llama2-70b-chat",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "freshnessVsGpt35": {
      "name": "Freshness wins against gpt-3.5-turbo-1106",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "factualityVsPplx70": {
      "name": "Factuality wins against pplx-70b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "factualityVsLlama70": {
      "name": "Factuality wins against llama2-70b-chat",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "factualityVsGpt35": {
      "name": "Factuality wins against gpt-3.5-turbo-1106",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "helpfulnessVsPplx70": {
      "name": "Helpfulness wins against pplx-70b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "helpfulnessVsLlama70": {
      "name": "Helpfulness wins against llama2-70b-chat",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "helpfulnessVsGpt35": {
      "name": "Helpfulness wins against gpt-3.5-turbo-1106",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "holisticVsPplx7": {
      "name": "Holistic wins against pplx-7b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "freshnessVsPplx7": {
      "name": "Freshness wins against pplx-7b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "factualityVsPplx7": {
      "name": "Factuality wins against pplx-7b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    },
    "helpfulnessVsPplx7": {
      "name": "Helpfulness wins against pplx-7b-online",
      "unit": "%",
      "better": "higher",
      "note": "Outright wins. Ties remain in the denominator."
    }
  },
  "aliases": {
    "llama2-70b-chat": "llama-2-chat-70b"
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = names.map((model, i) => {
      const metrics: Record<string, number> = {};
      let score = 0;
      for (const [criterion, matrix] of Object.entries(rates)) {
        let sum = 0;
        for (const [o, value] of matrix[i].entries()) {
          if (o === i) {
            if (value !== null) throw Error('Unexpected diagonal comparison');
            continue;
          }
          if (value === null || !Number.isFinite(value)) throw Error('Missing win rate');
          sum += value;
          const label = keys[o].slice(0,1).toUpperCase() + keys[o].slice(1);
          metrics[criterion + 'Vs' + label] = value;
        }
        if (criterion === 'holistic') score = sum / 3;
        else metrics[criterion] = sum / 3;
      }
      return { model, score, metrics, link: image };
    });
    return chartRows(image, "1863f63af18d7ff3b3452b5f0b3db1096a9d488e396b36fae5201aa94ab080fb", rows);
  },
};
export default board;
