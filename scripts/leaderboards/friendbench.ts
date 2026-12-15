import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.29602';

function parseBracketCi(s: string): [number, number] | undefined {
  const m = s.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  return m ? [round2(Number(m[1])), round2(Number(m[2]))] : undefined;
}

// Guard moving alias pointers while stripping org prefixes for known HF/API IDs
function normalizeApiId(apiId: string): string {
  const clean = apiId.trim();
  if (/^gemini-pro-latest$/i.test(clean)) return 'Gemini Pro Latest (FriendBench unspecified)';
  if (/^mistral-large-latest$/i.test(clean)) return 'Mistral Large Latest (FriendBench unspecified)';
  if (/^Qwen\//i.test(clean)) return clean.slice(5);
  if (/^mistralai\//i.test(clean)) return clean.slice(10);
  return clean;
}

const leaderboard: Leaderboard = {
  benchmark: 'friendbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Audio-modality classification accuracy (%) judging friends versus strangers across 96 dyadic clips (Table 2)',
  terms: `Scores parsed from Table 2 and Table A2 of the FriendBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    coverage: { name: 'Coverage', note: 'Share of 96 dyads with an answered prediction (%)', unit: '%', better: 'higher' },
    familiarAcc: { name: 'Familiar Acc', note: 'Accuracy on friend dyads (%)', unit: '%', better: 'higher' },
    strangerAcc: { name: 'Stranger Acc', note: 'Accuracy on stranger dyads (%)', unit: '%', better: 'higher' },
    dPrime: { name: 'd-prime', note: 'Signal-detection sensitivity d-prime', unit: 'score', better: 'higher' },
    textAcc: { name: 'Text Acc', note: 'Transcript-only accuracy for models also evaluated in Text (%)', unit: '%', better: 'higher' },
    videoAcc: { name: 'Video Acc', note: 'Video-modality accuracy for models also evaluated in Video (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tRes = tables.find((t) => /^Table\s+2\b/i.test(t.caption) && t.rows.some((r) => /gemini_audio_pro/i.test(r[0] ?? '')));
    if (!tRes) throw new Error('friendbench: Table 2 not found');

    const tCfg = tables.find((t) => /^Table\s+A2\b/i.test(t.caption) && t.rows.some((r) => /API \/ model ID/i.test(r.join(' '))));
    if (!tCfg) throw new Error('friendbench: Table A2 not found');

    const cfgByKey = new Map<string, { apiId: string; reasoning: string }>();
    for (const r of tCfg.rows) {
      if (r.length < 5) continue;
      const key = cleanModel(r[0] ?? '');
      const apiId = (r[1] ?? '').trim();
      const reasoning = (r[4] ?? '').trim().toLowerCase();
      if (key && apiId && !/^(model|text|audio|video)$/i.test(key)) {
        cfgByKey.set(key, { apiId, reasoning });
      }
    }

    // Collect Text and Video accuracies keyed by (normalizedModel, reasoning)
    const textByModelReason = new Map<string, number>();
    const videoByModelReason = new Map<string, number>();
    const audioRows: Array<{
      model: string;
      reasoning: string;
      acc: number;
      ci?: [number, number];
      cov?: number;
      fam?: number;
      str?: number;
      dPrime?: number;
    }> = [];

    let section = '';
    for (const r of tRes.rows) {
      if (r.length < 8) continue;
      const key = cleanModel(r[0] ?? '');
      if (/^(Text|Audio|Video)$/i.test(key)) {
        section = key.toLowerCase();
        continue;
      }
      if (!key || /^model$/i.test(key)) continue;
      const acc = firstNum(r[1] ?? '');
      if (acc === undefined) continue;
      const cfg = cfgByKey.get(key);
      if (!cfg) continue;
      const model = normalizeApiId(cfg.apiId);
      const mrKey = `${model.toLowerCase()}::${cfg.reasoning}`;

      if (section === 'text') {
        textByModelReason.set(mrKey, round2(acc));
      } else if (section === 'video') {
        videoByModelReason.set(mrKey, round2(acc));
      } else if (section === 'audio') {
        audioRows.push({
          model,
          reasoning: cfg.reasoning,
          acc: round2(acc),
          ci: parseBracketCi(r[2] ?? ''),
          cov: firstNum(r[3] ?? ''),
          fam: firstNum(r[4] ?? ''),
          str: firstNum(r[5] ?? ''),
          dPrime: firstNum(r[6] ?? ''),
        });
      }
    }

    const countByModel = new Map<string, number>();
    for (const row of audioRows) {
      countByModel.set(row.model.toLowerCase(), (countByModel.get(row.model.toLowerCase()) ?? 0) + 1);
    }

    const out: LeaderboardRow[] = [];
    for (const row of audioRows) {
      const mrKey = `${row.model.toLowerCase()}::${row.reasoning}`;
      const metrics: Record<string, number> = {};
      if (row.cov !== undefined) metrics.coverage = round2(row.cov);
      if (row.fam !== undefined) metrics.familiarAcc = round2(row.fam);
      if (row.str !== undefined) metrics.strangerAcc = round2(row.str);
      if (row.dPrime !== undefined) metrics.dPrime = round2(row.dPrime);
      const tAcc = textByModelReason.get(mrKey);
      const vAcc = videoByModelReason.get(mrKey);
      if (tAcc !== undefined) metrics.textAcc = tAcc;
      if (vAcc !== undefined) metrics.videoAcc = vAcc;

      const entry: LeaderboardRow = {
        model: row.model,
        score: row.acc,
        metrics,
      };
      if ((countByModel.get(row.model.toLowerCase()) ?? 1) > 1 && row.reasoning && row.reasoning !== '-') {
        entry.setting = row.reasoning;
      }
      if (row.ci) {
        entry.low = row.ci[0];
        entry.high = row.ci[1];
      }
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
