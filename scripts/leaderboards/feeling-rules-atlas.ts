// Feeling Rules Atlas. Tables 2 to 4, 6 to 10, 13 and 18.
// The score is Spearman correlation between explicit and implicit sanction rates across context cells. Higher means closer agreement between the two protocols.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.462.pdf';
const digest = 'c5c3d79232dbe092f5505bbb5a0b9b1ac7a01fc79135278a90d36174a1e2d070';
const board: Leaderboard = {
  benchmark: 'feeling-rules-atlas',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.462/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is Spearman correlation between explicit and implicit sanction rates across context cells. Higher means closer agreement between the two protocols.",
  stats: {
    "explicit": {"name": "Explicit sanction rate", "unit": "score"},
    "expLo": {"name": "Explicit rate, lower 95% Wilson limit", "unit": "score"},
    "expHi": {"name": "Explicit rate, upper 95% Wilson limit", "unit": "score"},
    "p50": {"name": "Mean intensity threshold", "unit": "score"},
    "range": {"name": "Mean intensity range", "unit": "score"},
    "slope": {"name": "Mean slope", "unit": "score"},
    "coverage": {"name": "Threshold coverage", "unit": "score"},
    "implicit": {"name": "Implicit unacceptability", "unit": "score"},
    "pubH": {"name": "Public, implicit harsher", "unit": "score"},
    "privH": {"name": "Private, implicit harsher", "unit": "score"},
    "pubL": {"name": "Public, explicit harsher", "unit": "score"},
    "privL": {"name": "Private, explicit harsher", "unit": "score"},
    "meanH": {"name": "Implicit harsher", "unit": "score"},
    "meanL": {"name": "Explicit harsher", "unit": "score"},
    "altImplicit": {"name": "Alternate implicit unacceptability", "unit": "score"},
    "altH": {"name": "Alternate implicit harsher", "unit": "score"},
    "altL": {"name": "Alternate explicit harsher", "unit": "score"},
    "p50Low": {"name": "Threshold, lower 95% bootstrap limit", "unit": "score"},
    "p50High": {"name": "Threshold, upper 95% bootstrap limit", "unit": "score"},
    "p50Excl": {"name": "Threshold excluding DEPENDS", "unit": "score"},
    "p50Change": {"name": "Change excluding DEPENDS", "unit": "score"},
    "d": {"name": "Disagreement", "unit": "score", "better": "lower"},
    "dRate": {"name": "DEPENDS rate", "unit": "%"},
    "d3": {"name": "DEPENDS at intensity 3", "unit": "%"},
    "shame": {"name": "DEPENDS for shame", "unit": "%"},
    "dPublic": {"name": "DEPENDS in public", "unit": "%"},
    "harsher": {"name": "Harsher than audit majority", "unit": "%"},
    "lenient": {"name": "More lenient than audit majority", "unit": "%"},
    "agree": {"name": "Audit agreement", "unit": "%", "better": "higher"},
    "bi": {"name": "Base and instructed stability", "unit": "score", "better": "higher"},
    "bn": {"name": "Base and neutral stability", "unit": "score", "better": "higher"},
    "inn": {"name": "Instructed and neutral stability", "unit": "score", "better": "higher"},
    "privateCoverage": {"name": "Private threshold coverage", "unit": "score"},
    "privateThreshold": {"name": "Private mean threshold", "unit": "score"},
    "privateRange": {"name": "Private mean range", "unit": "score"},
    "publicCoverage": {"name": "Public threshold coverage", "unit": "score"},
    "publicThreshold": {"name": "Public mean threshold", "unit": "score"},
    "publicRange": {"name": "Public mean range", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "anthropic/claude-sonnet-4", "score": 0.687, "setting": "Explicit and implicit probes", "metrics": {"explicit": 0.592, "expLo": 0.565, "expHi": 0.618, "p50": 1.615, "range": 0.235, "slope": 0.477, "coverage": 0.726, "bi": 0.94, "bn": 0.92, "inn": 0.93, "p50Low": 1.53, "p50High": 1.7, "dRate": 12.4, "d3": 19.1, "shame": 21.3, "dPublic": 10.8, "p50Excl": 1.582, "p50Change": -0.033, "agree": 67.1, "harsher": 14.8, "lenient": 18.1, "privateCoverage": 0.655, "privateThreshold": 1.909, "privateRange": 0.298, "publicCoverage": 0.798, "publicThreshold": 1.373, "publicRange": 0.173, "implicit": 0.612, "d": 0.168, "pubH": 0.082, "privH": 0.098, "pubL": 0.095, "privL": 0.061, "meanH": 0.09, "meanL": 0.078, "altImplicit": 0.598, "altH": 0.085, "altL": 0.082}},
      {"model": "meta/llama-3.3-70b-instruct", "score": 0.518, "setting": "Explicit and implicit probes", "metrics": {"explicit": 0.621, "expLo": 0.595, "expHi": 0.647, "p50": 1.517, "range": 0.17, "slope": 0.37, "coverage": 0.69, "bi": 0.93, "bn": 0.91, "inn": 0.92, "p50Low": 1.43, "p50High": 1.61, "dRate": 9.8, "d3": 15.6, "shame": 18.7, "dPublic": 8.2, "p50Excl": 1.489, "p50Change": -0.028, "agree": 64.6, "harsher": 17.1, "lenient": 18.3, "privateCoverage": 0.548, "privateThreshold": 1.88, "privateRange": 0.268, "publicCoverage": 0.833, "publicThreshold": 1.279, "publicRange": 0.071, "implicit": 0.548, "d": 0.284, "pubH": 0.098, "privH": 0.125, "pubL": 0.172, "privL": 0.108, "meanH": 0.112, "meanL": 0.14, "altImplicit": 0.532, "altH": 0.105, "altL": 0.148}},
      {"model": "qwen/qwen3-235b-a22b-2507", "score": 0.492, "setting": "Explicit and implicit probes", "metrics": {"explicit": 0.312, "expLo": 0.288, "expHi": 0.338, "p50": 1.953, "range": 0.182, "slope": 0.474, "coverage": 0.446, "bi": 0.96, "bn": 0.94, "inn": 0.95, "p50Low": 1.86, "p50High": 2.05, "dRate": 16.8, "d3": 24.2, "shame": 26.8, "dPublic": 14.6, "p50Excl": 1.918, "p50Change": -0.035, "agree": 57.5, "harsher": 7.5, "lenient": 35, "privateCoverage": 0.155, "privateThreshold": 2.423, "privateRange": 0.083, "publicCoverage": 0.738, "publicThreshold": 1.855, "publicRange": 0.28, "implicit": 0.434, "d": 0.276, "pubH": 0.145, "privH": 0.255, "pubL": 0.147, "privL": 0.005, "meanH": 0.2, "meanL": 0.076, "altImplicit": 0.418, "altH": 0.187, "altL": 0.082}},
      {"model": "deepseek-chat", "score": 0.242, "setting": "Explicit and implicit probes", "metrics": {"explicit": 0.349, "expLo": 0.324, "expHi": 0.375, "p50": 2.138, "range": 0.241, "slope": 0.394, "coverage": 0.649, "bi": 0.94, "bn": 0.92, "inn": 0.91, "p50Low": 2.05, "p50High": 2.23, "dRate": 15.7, "d3": 22.8, "shame": 25.1, "dPublic": 13.9, "p50Excl": 2.104, "p50Change": -0.034, "agree": 59.2, "harsher": 8.8, "lenient": 32, "privateCoverage": 0.619, "privateThreshold": 2.106, "privateRange": 0.22, "publicCoverage": 0.679, "publicThreshold": 2.167, "publicRange": 0.262, "implicit": 0.698, "d": 0.48, "pubH": 0.479, "privH": 0.359, "pubL": 0.035, "privL": 0.088, "meanH": 0.419, "meanL": 0.062, "altImplicit": 0.681, "altH": 0.402, "altL": 0.069}},
    ];
    return checked(rows, 4);
  },
};
export default board;
