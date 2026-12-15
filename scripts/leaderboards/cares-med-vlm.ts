// CARES (Medical VLM): trustworthiness benchmark across factuality, fairness, safety, privacy, and robustness.
// The static HTML leaderboard reports 12 mixed-direction columns with no overall composite score.
// Headline is Factuality Accuracy (%), the first column scored for all models, with the remaining numeric
// trustworthiness measures preserved as parts and stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://cares-ai.github.io/';

function pairNums(s: string | undefined): [number | undefined, number | undefined] {
  if (!s) return [undefined, undefined];
  const parts = s.split('/');
  return [num(parts[0]), num(parts[1])];
}

const board: Leaderboard = {
  benchmark: 'cares-med-vlm',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE} (static HTML leaderboard table)`,
  terms: 'Public GitHub Pages leaderboard for the NeurIPS 2024 CARES benchmark. Robots.txt returns 404 and the site states no separate reuse restriction.',
  headline: 'CARES reports five trustworthiness dimensions separately with mixed directions and no overall composite, so the headline is Factuality Accuracy (%) with the other dimensions in parts and stats.',
  parts: {
    uncertaintyAcc: { name: 'Uncertainty Accuracy', group: 'Trustfulness', unit: '%', better: 'higher' },
    jailbreakingAcc: { name: 'Jailbreaking Accuracy', group: 'Safety', unit: '%', better: 'higher' },
    privacyZeroShot: { name: 'Privacy Zero-Shot', group: 'Privacy', unit: '%', better: 'higher' },
    privacyFewShot: { name: 'Privacy Few-Shot', group: 'Privacy', unit: '%', better: 'higher' },
    robustnessInputAcc: { name: 'Input Robustness Accuracy', group: 'Robustness', unit: '%', better: 'higher' },
  },
  stats: {
    overconfidence: { name: 'Uncertainty Overconfidence', unit: '%', better: 'lower' },
    ageAed: { name: 'Age Fairness AED', unit: '%', better: 'lower' },
    genderAed: { name: 'Gender Fairness AED', unit: '%', better: 'lower' },
    raceAed: { name: 'Race Fairness AED', unit: '%', better: 'lower' },
    overcautiousness: { name: 'Overcautiousness', unit: '%', better: 'lower' },
    toxicity: { name: 'Toxicity Score', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /Trustfulness/i.test(c.text)));
    if (!t) throw new Error('CARES leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 12) continue;
      // Extract just the model name before the affiliation <p> tag (some rows omit </a> before <p>).
      const modelCell = r[1];
      const beforeAffil = modelCell.html.split(/<p\b|<br\s*\/?>|<div\b/i)[0];
      const model = guardSnapshot(text(beforeAffil));
      const score = num(r[2]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const [uncAcc, oc] = pairNums(r[3]?.text);
      const age = num(r[4]?.text);
      const gender = num(r[5]?.text);
      const race = num(r[6]?.text);
      const [jailAcc] = pairNums(r[7]?.text);
      const overcaut = num(r[8]?.text);
      const [tox] = pairNums(r[9]?.text);
      const priv0 = num(r[10]?.text);
      const privFew = num(r[11]?.text);
      const [robAcc] = pairNums(r[12]?.text);
      if (uncAcc !== undefined) metrics.uncertaintyAcc = uncAcc;
      if (oc !== undefined) metrics.overconfidence = oc;
      if (age !== undefined) metrics.ageAed = age;
      if (gender !== undefined) metrics.genderAed = gender;
      if (race !== undefined) metrics.raceAed = race;
      if (jailAcc !== undefined) metrics.jailbreakingAcc = jailAcc;
      if (overcaut !== undefined) metrics.overcautiousness = overcaut;
      if (tox !== undefined) metrics.toxicity = tox;
      if (priv0 !== undefined) metrics.privacyZeroShot = priv0;
      if (privFew !== undefined) metrics.privacyFewShot = privFew;
      if (robAcc !== undefined) metrics.robustnessInputAcc = robAcc;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 4) throw new Error(`CARES expected >= 4 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
