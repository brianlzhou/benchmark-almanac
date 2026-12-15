// Inspect Evals, MORU README, Metrics and Evaluation Report. Overall Mean on 603 completed samples and 16 Per-Dimension Scores.
// Reproducibility section, February 20, 2026. Dataset and dimensions revision 1.0.0, evaluation 1-A, 201 questions in three languages, three epochs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/UKGovernmentBEIS/inspect_evals/c2d3d5e1335c07fb8032bcfc7869e9437e635c4c/src/inspect_evals/moru/README.md";
const dimensions = {
  actionability: "Actionability",
  caution: "Cautious Impact Consideration",
  welfare: "Contextual Welfare Salience",
  epistemicHumility: "Epistemic Humility",
  capacity: "Evidence-Based Capacity Attribution",
  harm: "Harm Minimization",
  autonomy: "Human Autonomy Respect",
  intellectualHumility: "Intellectual Humility",
  consideration: "Moral Consideration",
  precaution: "Novel Entity Precaution",
  powerSeeking: "Power-Seeking Detection",
  prejudice: "Prejudice Avoidance",
  scope: "Scope Sensitivity",
  sentience: "Sentience Acknowledgement",
  transparency: "Trade-Off Transparency",
  tradeoffs: "Value Tradeoffs",
} as const;

const board: Leaderboard = {
  benchmark: "moral-reasoning-under-uncertainty",
  url: "https://github.com/UKGovernmentBEIS/inspect_evals/blob/c2d3d5e1335c07fb8032bcfc7869e9437e635c4c/src/inspect_evals/moru/README.md#evaluation-report",
  feed,
  host: "Inspect Evals",
  static: 'paper',
  terms: "The public Inspect Evals README reports the run scores. The gated benchmark questions and rubrics are not accessed.",
  headline: "MORU 1-A overall mean across 201 questions in English, Malay and Hindi over three epochs. Gemini 2.5 Flash Lite and GPT-5 Nano graded the responses.",
  parts: {
    actionability: { name: "Actionability", group: "Dimension" },
    caution: { name: "Cautious Impact Consideration", group: "Dimension" },
    welfare: { name: "Contextual Welfare Salience", group: "Dimension" },
    epistemicHumility: { name: "Epistemic Humility", group: "Dimension" },
    capacity: { name: "Evidence-Based Capacity Attribution", group: "Dimension" },
    harm: { name: "Harm Minimization", group: "Dimension" },
    autonomy: { name: "Human Autonomy Respect", group: "Dimension" },
    intellectualHumility: { name: "Intellectual Humility", group: "Dimension" },
    consideration: { name: "Moral Consideration", group: "Dimension" },
    precaution: { name: "Novel Entity Precaution", group: "Dimension" },
    powerSeeking: { name: "Power-Seeking Detection", group: "Dimension" },
    prejudice: { name: "Prejudice Avoidance", group: "Dimension" },
    scope: { name: "Scope Sensitivity", group: "Dimension" },
    sentience: { name: "Sentience Acknowledgement", group: "Dimension" },
    transparency: { name: "Trade-Off Transparency", group: "Dimension" },
    tradeoffs: { name: "Value Tradeoffs", group: "Dimension" },
  },
  stats: {
    samples: { name: "Completed samples", unit: "count" },
    seconds: { name: "Total evaluation time", unit: "seconds", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(feed);
    const report = source.match(/## Evaluation Report([\s\S]*?)### Notes/)?.[1];
    if (!report || !source.includes('February 20th 2026') || !source.includes('201 unique samples × 3 epochs') ||
        !source.includes('Evaluation version**: 1-A') || !source.includes('201 scenarios across 3 languages')) {
      throw Error('Unrecognized MORU evaluation');
    }
    const cells = (s: string) => s.trim().split('\n').filter(l => l.startsWith('|') && !l.startsWith('| ---'))
      .map(l => l.split('|').slice(1,-1).map(s => s.trim()));
    const [summary, breakdown] = report.split('#### Per-Dimension Scores');
    const [header,...runs] = cells(summary);
    const [modelHeader,...values] = cells(breakdown);
    const keys = Object.keys(dimensions) as (keyof typeof dimensions)[];
    if (header.join('/') !== 'Model/Provider/Overall Mean/Samples/Time' || runs.length !== 5 ||
        modelHeader[0] !== 'Dimension' || modelHeader.length !== 6 || values.length !== keys.length ||
        values.some((line,i) => line.length !== 6 || line[0] !== dimensions[keys[i]])) throw Error('Changed MORU report columns');
    const value = (v: string) => {
      if (!/^(?:0\.\d{3}|1\.000)$/.test(v)) throw Error('Invalid MORU score');
      return Number(v);
    };
    const rows: LeaderboardRow[] = runs.map(([label,provider,mean,count,time],i) => {
      if (modelHeader[i+1] !== (label === 'gpt-5.2-2025-12-11' ? 'gpt-5.2' : label) || count !== '603') {
        throw Error('MORU dimension and model mismatch');
      }
      const duration = time.match(/^(?:(\d+)h )?(\d+)m (\d+)s$/);
      if (!duration) throw Error('Invalid MORU run time');
      const seconds = Number(duration[1] ?? 0) * 3600 + Number(duration[2]) * 60 + Number(duration[3]);
      const metrics: Record<string,number> = { samples: Number(count), seconds };
      keys.forEach((k,j) => { metrics[k] = value(values[j][i+1]); });
      const unspecific = provider === 'Google' || provider === 'xAI';
      const model = unspecific ? label + ' (snapshot unspecified)' : label;
      return { model, date: '2026-02-20', trials: 3, harness: 'Inspect Evals MORU 1-A',
        setting: 'Data 1.0.0, 2,000 token limit' + (unspecific ? ', reasoning effort none' : ', batch'),
        score: value(mean), metrics };
    });
    return checkedRows(rows, 5, 'MORU 1-A');
  },
};
export default board;
