import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2605.01077';

const board: Leaderboard = {
  benchmark: 'healthbench-br',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2605.01077)',
  harnesses: 'system',
  headline: 'True/false clinical guideline accuracy (%) on the HealthBench-BR test split (Table 1)',
  stats: {
    cptCorpusTokens: { name: 'CPT training corpus tokens', unit: 'millions', note: 'Tokens generated for continued pretraining, in millions. Table 3 reports each generator separately.' },
  },
  parts: {
    hbTrain: { name: 'HealthBench-BR Train', group: 'HealthBench-BR', unit: '%', better: 'higher' },
    pcdtTest: { name: 'PCDT-QA Test', group: 'PCDT-QA', unit: '%', better: 'higher' },
    pcdtTrain: { name: 'PCDT-QA Train', group: 'PCDT-QA', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5.2 (instant)': 'gpt-5-2-instant',
    'GPT-5.2': 'gpt-5-2',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const formats = tables.find(t => /^Table 2: Effect of generation format/.test(t.caption) && /GPT-4\.1-mini only/.test(t.caption));
    const combined = formats?.rows.find(r => r[0] === 'Rephrase + Wiki + QA');
    const generator = tables.find(t => /^Table 3: Effect of the generator model/.test(t.caption) && t.rows[0]?.[1] === 'Tokens')
      ?.rows.find(r => r[0] === 'GPT-4.1-mini');
    const tbl = tables.find((t) => /Table 1/i.test(t.caption) && /HealthBench-BR/i.test(t.caption));
    if (!tbl) throw new Error('HealthBench-BR Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|Ours|Frontier models|RAG)$/i.test(raw)) continue;
      const hbTrain = firstNum(r[1]);
      const hbTest = firstNum(r[2]);
      const pcdtTrain = firstNum(r[3]);
      const pcdtTest = firstNum(r[4]);
      if (hbTest === undefined) continue;

      let model = raw;
      let setting: string | undefined;
      let harness: string | undefined;

      if (/^Baseline\s*\(no training\)$/i.test(raw)) {
        model = 'Qwen2.5-14B-Instruct';
      } else if (/^\+/.test(raw)) {
        // Domain-adapted fine-tuned checkpoints on Qwen2.5-14B-Instruct stay isolated in others
        model = `Qwen2.5-14B-Instruct ${raw}`;
      } else if (/^GPT-5\.2\s*\(high\)$/i.test(raw)) {
        model = 'GPT-5.2';
        setting = 'high';
      } else if (/^Baseline\s*\+\s*RAG\s*\((BM25|embeddings)\)$/i.test(raw)) {
        const m = raw.match(/\((BM25|embeddings)\)/i);
        model = 'Qwen2.5-14B-Instruct';
        harness = `RAG (${m?.[1] ?? ''})`;
      } else if (/^CPT\b/i.test(raw)) {
        model = `Qwen2.5-14B-Instruct + ${raw}`;
      }

      const metrics: Record<string, number> = {};
      // Only the single-generator CPT-only row repeats this exact Table 2 configuration.
      if (raw === '+ CPT') {
        if (!combined || !generator || !/^\d+(\.\d+)?M$/.test(generator[1]) ||
            Number(combined[2]) !== hbTest || Number(combined[3]) !== pcdtTest ||
            Number(generator[3]) !== hbTest || Number(generator[4]) !== pcdtTest)
          throw new Error('HealthBench-BR single-generator configuration changed');
        metrics.cptCorpusTokens = parseFloat(generator[1]);
      }
      if (hbTrain !== undefined) metrics.hbTrain = hbTrain;
      if (pcdtTest !== undefined) metrics.pcdtTest = pcdtTest;
      if (pcdtTrain !== undefined) metrics.pcdtTrain = pcdtTrain;

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(harness ? { harness } : {}),
        score: hbTest,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
