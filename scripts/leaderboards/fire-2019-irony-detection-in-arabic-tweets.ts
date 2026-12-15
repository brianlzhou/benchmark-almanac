// IDAT at FIRE 2019, pp. 6-7, Tables 2 and 3. Read each nonempty run in submission order.
// Page 8, Table 4. Join only the best run by exact team name and F-score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://ceur-ws.org/Vol-2517/T4-1.pdf";

const board: Leaderboard = {
  benchmark: "fire-2019-irony-detection-in-arabic-tweets",
  url: feed,
  feed,
  static: 'paper',
  terms: "Ghanem et al. publish the IDAT overview and official system results under CC BY 4.0 in CEUR Workshop Proceedings, volume 2517.",
  headline: "Official F1 score for irony detection on the 1,006 test tweets. Scores are percentages. Accuracy, precision and recall cover each system’s best run.",
  stats: {
    accuracy: { name: "Accuracy", unit: "%", better: "higher" },
    precision: { name: "Precision", unit: "%", better: "higher" },
    recall: { name: "Recall", unit: "%", better: "higher" },
    teamRank: { name: "Team rank", unit: "count", better: "lower", note: "The official ranking uses each team’s best F1 score." },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pdf = await pdfText(feed);
    const runs = pdf.match(/Table 3\. Participants results ranked([\s\S]*?)The best 3 runs/)?.[1];
    const top = pdf.match(/Table 4\. Participants’ best run([\s\S]*?)Overall, IDAT results/)?.[1];
    if (!runs || !top || !/1\s+2\s+3\s+Rank/.test(runs) || !/Accuracy\s+Precision\s+Recall\s+F-score/.test(top)) {
      throw Error('Missing ranked IDAT runs');
    }
    const pct = (n: string) => Number((100 * Number(n)).toFixed(3));
    const best = new Map<string, number[]>();
    for (const [, team, a, p, r, f] of top.matchAll(/^[ \t]*(.+?)[ \t]+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)[ \t]*$/gm)) {
      if (team !== 'Random Baseline') best.set(team, [a,p,r,f].map(pct));
    }
    const rows: LeaderboardRow[] = [];
    for (const line of runs.split('\n')) {
      const match = line.trim().match(/^(.+?)\s+(0\.\d+)\s+(0\.\d+|−)\s+(0\.\d+|−)\s+(\d+)$/);
      const baseline = line.trim().match(/^(BOW Baseline)\s+(0\.\d+)$/);
      if (!match && !baseline) continue;
      const team = (match ?? baseline)![1];
      const summary = best.get(team);
      if (!summary) throw Error('Unpaired IDAT system ' + team);
      const [accuracy, precision, recall, f1] = summary;
      const scores = match ? match.slice(2,5) : [baseline![2]];
      let paired = 0;
      for (const [i,value] of scores.entries()) {
        if (value === '−') continue;
        const score = pct(value);
        const metrics: Record<string, number> = {};
        if (score === f1) {
          paired++;
          Object.assign(metrics, { accuracy, precision, recall });
          if (match) metrics.teamRank = Number(match[5]);
        }
        // Each team submits up to three distinct systems. No credit goes to a base model.
        rows.push({ model: match ? team + ' run ' + (i+1) : 'BOW Baseline (SVM)',
          ...(match ? { submitter: team } : {}), score, ...(Object.keys(metrics).length ? { metrics } : {}) });
      }
      if (paired !== 1) throw Error('IDAT best-run join failed');
      best.delete(team);
    }
    if (best.size || rows.length !== 27) throw Error('Incomplete IDAT results');
    return checkedRows(rows, 27, 'FIRE 2019 IDAT');
  },
};
export default board;
