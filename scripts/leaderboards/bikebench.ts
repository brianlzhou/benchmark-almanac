// BikeBench evaluates generative models and LLMs on bicycle frame design synthesis.
// Reads the live backing dataset model_scores.csv and model_ratings.csv, keeping the base
// unconditional unmasked design task so all entries share the same problem setting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/Lyleregenwetter/BikeBench_Leaderboard';
const FEED = 'https://huggingface.co/datasets/Lyleregenwetter/BikeBench_Leaderboard_Data/raw/main/model_scores.csv';
const RATINGS_FEED = 'https://huggingface.co/datasets/Lyleregenwetter/BikeBench_Leaderboard_Data/raw/main/model_ratings.csv';

const board: Leaderboard = {
  benchmark: 'bikebench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face leaderboard dataset, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Unconditional unmasked Design Quality hypervolume score, where higher is better, with constraint violations, validity, novelty, MMD, and DPP diversity in stats.',
  verified: 'admin-verified by the BikeBench maintainers',
  notModels: /^(?:Random|Rejection) Sample from Dataset/i,
  stats: {
    meanViolations: { name: 'Mean constraint violations', unit: 'score', better: 'lower' },
    simToDataMmd: { name: 'Similarity to data (MMD)', unit: 'score', better: 'lower' },
    meanNovelty: { name: 'Mean novelty', unit: 'score', better: 'higher' },
    binaryValidity: { name: 'Binary validity', unit: '%', better: 'higher' },
    diversityDpp: { name: 'Diversity (DPP)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [scoresText, ratingsText] = await Promise.all([fetchText(FEED), fetchText(RATINGS_FEED)]);
    const verifiedByUuid = new Map<string, boolean>();
    for (const r of cleanCsv(ratingsText)) {
      if (r.uuid) verifiedByUuid.set(r.uuid.trim(), r.admin_verified?.trim().toLowerCase() === 'true');
    }

    const rows: LeaderboardRow[] = [];
    for (const r of cleanCsv(scoresText)) {
      if (r.conditional?.trim().toLowerCase() !== 'false' || r.masked?.trim().toLowerCase() !== 'false') continue;
      const rawName = (r.model_name ?? '').trim();
      if (!rawName || /^(?:Random|Rejection) Sample from Dataset/i.test(rawName)) continue;
      const score = Number(r.design_quality);
      if (!Number.isFinite(score)) continue;

      let model = rawName;
      let setting: string | undefined;
      const gptMatch = rawName.match(/^GPT-5 \((.+)\)$/i);
      if (gptMatch) {
        model = 'GPT-5';
        setting = gptMatch[1].trim();
      }

      const metrics: Record<string, number> = {};
      const add = (key: string, raw: string | undefined, scale = 1, dp = 4) => {
        const v = Number(raw);
        if (Number.isFinite(v)) metrics[key] = round(v * scale, dp);
      };
      add('meanViolations', r.mean_violations);
      add('simToDataMmd', r.sim_to_data_mmd);
      add('meanNovelty', r.mean_novelty);
      add('binaryValidity', r.binary_validity, 100, 2);
      add('diversityDpp', r.diversity_dpp);

      rows.push({
        model: guardSnapshot(model),
        setting,
        score: round(score, 6),
        date: isoDate(r.submission_time),
        verified: r.uuid ? verifiedByUuid.get(r.uuid.trim()) : undefined,
        link: r.github_link?.trim() || r.paper_link?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`BikeBench unconditional row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
