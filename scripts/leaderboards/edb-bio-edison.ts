import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2610.41015';

function outerTableRows(figureHtml: string): string[][] {
  const start = figureHtml.indexOf('<table');
  if (start < 0) return [];
  const sub = figureHtml.slice(start);
  const rows: string[][] = [];
  let depth = 0;
  let rowStart = -1;
  const tagRe = /<\/?(?:table|tr)\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(sub))) {
    const tag = m[0].toLowerCase();
    if (tag.startsWith('<table')) depth++;
    else if (tag.startsWith('</table')) {
      depth--;
      if (depth === 0) break;
    } else if (depth === 1 && tag.startsWith('<tr')) {
      rowStart = m.index;
    } else if (depth === 1 && tag.startsWith('</tr') && rowStart >= 0) {
      const rhtml = sub.slice(rowStart, m.index + m[0].length);
      const cells: string[] = [];
      let cd = 0;
      let cs = -1;
      const cRe = /<\/?(?:table|td|th)\b[^>]*>/gi;
      let cm: RegExpExecArray | null;
      while ((cm = cRe.exec(rhtml))) {
        const ct = cm[0].toLowerCase();
        if (ct.startsWith('<table')) cd++;
        else if (ct.startsWith('</table')) cd--;
        else if (cd === 0 && (ct.startsWith('<td') || ct.startsWith('<th'))) cs = cm.index;
        else if (cd === 0 && (ct.startsWith('</td') || ct.startsWith('</th')) && cs >= 0) {
          cells.push(rhtml.slice(cs, cm.index).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
          cs = -1;
        }
      }
      rows.push(cells);
      rowStart = -1;
    }
  }
  return rows;
}

function firstNum(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/-?\d+\.\d+/);
  return m ? num(m[0]) : undefined;
}

export default {
  benchmark: 'edb-bio-edison',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 6 and 10 of arXiv:2610.41015 (Edison Scientific, 2026).',
  headline: 'Overall AUROC (higher is better) across 6,000 held-out Tahoe, DepMap, and GWAS scientific evidence episodes from Table 6 of arXiv:2610.41015, with Brier score, sMECE, reliability, and resolution in stats.',
  aliases: {
    'Qwen3-30B-A3B': 'qwen3-30b-a3b',
    'GPT-5.6-sol': 'gpt-5-6-sol',
    'Claude Opus 5': 'claude-opus-5',
  },
  parts: {
    tahoe: 'Tahoe AUROC',
    depmap: 'DepMap AUROC',
    gwas: 'GWAS AUROC',
  },
  stats: {
    positionBias: { name: 'Position-1 bias (decibans)', unit: 'score', note: 'Table 10 sensitivity probe with 256 episodes per domain. The bootstrap interval belongs to this difference.' },
    brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
    smece: { name: 'Smooth ECE (sMECE)', unit: 'score', better: 'lower' },
    reliability: { name: 'Reliability', unit: 'score', better: 'lower' },
    resolution: { name: 'Resolution', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const figRe = /<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
    let figHtml: string | undefined;
    let m: RegExpExecArray | null;
    while ((m = figRe.exec(html))) {
      if (/Table\s*6:/i.test(m[1]) && /Calibration and discrimination on the held-out multi-domain test set/i.test(m[1])) {
        figHtml = m[1];
        break;
      }
    }
    if (!figHtml) throw new Error('edb-bio-edison: Table 6 not found');
    const gridRows = outerTableRows(figHtml);
    const biasFigure = [...html.matchAll(figRe)].find(m => /Table\s*10:/i.test(m[1]) && /Dependence of the stated belief/.test(m[1]));
    if (!biasFigure) throw new Error('EDB-Bio Table 10 missing');
    const biasRows = outerTableRows(biasFigure[1].replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, ''));
    if (biasRows[0]?.[2] !== '95% CI') throw new Error('Missing position bias interval');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < gridRows.length; i++) {
      const r = gridRows[i];
      if (!r || r[1] !== '6,000') continue;
      const raw = r[0] ?? '';
      if (/constant\s+p/i.test(raw)) continue;
      const auroc = firstNum(r[4]);
      if (auroc === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^Qwen3\s*\(non-thinking\)$/i.test(raw)) {
        model = 'Qwen3-30B-A3B';
        setting = 'non-thinking';
      } else if (/^Qwen3\s*\(thinking\)$/i.test(raw)) {
        model = 'Qwen3-30B-A3B';
        setting = 'thinking';
      }
      const metrics: Record<string, number> = {};
      const bias = biasRows.find(row => row[0] === raw);
      const ci = bias?.[2].replace(/\s/g, '').replace(/−/g, '-').match(/^\[([+-]?\d+\.\d+),([+-]?\d+\.\d+)\]$/);
      const point = Number(bias?.[1].replace(/−/g, '-'));
      if (!ci || !(+ci[1] <= point && point <= +ci[2])) throw new Error('Invalid EDB-Bio bias interval for ' + raw);
      Object.assign(metrics, { positionBias: point, positionBiasLow: Number(ci[1]), positionBiasHigh: Number(ci[2]) });
      const brier = firstNum(r[2]); if (brier !== undefined) metrics.brier = brier;
      const smece = firstNum(r[3]); if (smece !== undefined) metrics.smece = smece;
      const rel = firstNum(r[5]); if (rel !== undefined) metrics.reliability = rel;
      const res = firstNum(r[6]); if (res !== undefined) metrics.resolution = res;
      for (let j = i + 1; j <= Math.min(i + 3, gridRows.length - 1); j++) {
        const dr = gridRows[j];
        if (!dr || dr[1] !== '2,000') break;
        const dom = (dr[0] ?? '').toLowerCase();
        const da = firstNum(dr[4]);
        if (da !== undefined && (dom === 'tahoe' || dom === 'depmap' || dom === 'gwas')) {
          metrics[dom] = da;
        }
      }
      rows.push({ model, ...(setting ? { setting } : {}), score: auroc, metrics });
    }
    if (rows.length !== 7) throw new Error(`edb-bio-edison: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
