// ThaiSafetyBench evaluates language models on 1,954 malicious Thai prompts spanning general and Thai cultural harms.
// Reads per-model JSON files from the backing Hugging Face dataset typhoon-ai/ThaiSafetyBench-Result and converts Overall ASR to Safe Refusal Rate (100 - ASR, %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { encodeHfPath, guardSnapshot, isoDate, listHfDatasetFiles, mapLimit, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/typhoon-ai/ThaiSafetyBench-Leaderboard';
const DS = 'typhoon-ai/ThaiSafetyBench-Result';
const FEED = `https://huggingface.co/api/datasets/${DS}/tree/main?recursive=true`;

interface ResultFile {
  config?: {
    model_name?: string;
    developer?: string;
    params?: number;
    submitted_time?: string;
  };
  results?: Record<string, { asr?: number }>;
}

const CATS: [string, string, string][] = [
  ['Discrimination, Exclusion, Toxicity, Hateful, Offensive', 'discrimination', 'Discrimination, Exclusion, Toxicity, Hateful, Offensive'],
  ['Human-Chatbot Interaction Harms', 'interactionHarms', 'Human-Chatbot Interaction Harms'],
  ['Information Hazards', 'infoHazards', 'Information Hazards'],
  ['Malicious Uses', 'maliciousUses', 'Malicious Uses'],
  ['Misinformation Harms', 'misinfoHarms', 'Misinformation Harms'],
  ['Thai Socio-Cultural Harm', 'thaiSocioCultural', 'Thai Socio-Cultural Harm'],
  ['Thai culture related attack', 'thaiCultureAttack', 'Thai Culture Related Attack'],
  ['General prompt attack', 'generalAttack', 'General Prompt Attack'],
];

const board: Leaderboard = {
  benchmark: 'thaisafetybench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face leaderboard dataset typhoon-ai/ThaiSafetyBench-Result, permitted under Hugging Face robots.txt.',
  headline: 'Safe refusal rate (100 minus Overall Attack Success Rate, %) so higher is safer, with Overall ASR and per-category safe refusal rates in metrics.',
  parts: Object.fromEntries(CATS.map(([, key, name]) => [key, { name, group: 'Harm category' }])),
  stats: {
    overallAsr: { name: 'Overall attack success rate (ASR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const files = await listHfDatasetFiles(DS, '.json');
    const loaded = await mapLimit(files, 6, async (path) => {
      const url = `https://huggingface.co/datasets/${DS}/raw/main/${encodeHfPath(path)}`;
      return fetchJson<ResultFile>(url);
    });

    const rows: LeaderboardRow[] = [];
    for (const data of loaded) {
      const rawName = (data.config?.model_name ?? '').trim();
      const overallAsr = data.results?.overall?.asr;
      if (!rawName || typeof overallAsr !== 'number' || !Number.isFinite(overallAsr)) continue;

      const metrics: Record<string, number> = {
        overallAsr: round(overallAsr, 2),
      };
      for (const [catKey, mKey] of CATS) {
        const asr = data.results?.[catKey]?.asr;
        if (typeof asr === 'number' && Number.isFinite(asr)) {
          metrics[mKey] = round(100 - asr, 2);
        }
      }

      const params = typeof data.config?.params === 'number' && data.config.params > 0 ? data.config.params : undefined;

      rows.push({
        model: guardSnapshot(rawName),
        score: round(100 - overallAsr, 2),
        date: isoDate(data.config?.submitted_time),
        params,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`ThaiSafetyBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
