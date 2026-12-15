// A fixed paper table is a source, not a live ranking. Re-read the exact grid that was
// reviewed. A revised paper, reordered rows or changed cells must pass review again.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { paperHtml } from './arxiv-throttled.ts';
import { guardSnapshot, parseLtxSpanTables, parseLtxTablesRaw } from './pb2-ax11-tables.ts';

type Detail =
  | 'ciLow'
  | 'ciHigh'
  | 'minutesSeconds'
  | 'spacedPercent'
  | 'bandCenter'
  | 'bandLow'
  | 'bandHigh'
  | 'halfWidthLow'
  | 'halfWidthHigh'
  | 'adjacentLow'
  | 'adjacentHigh'
  | 'million'
  | 'hours'
  | 'minutes'
  | 'speedup'
  | 'center'
  | 'offsetLow'
  | 'offsetHigh'
  | 'signedScore'
  | 'delta'
  | 'minimum'
  | 'maximum'
  | 'meanBracketSd'
  | 'bracketSd'
  | 'spacedFraction'
  | 'upOrPlain'
  | 'seconds'
  | 'fps'
  | 'directional'
  | 'arrowScore'
  | 'arrowChange'
  | 'quad1'
  | 'quad2'
  | 'quad3'
  | 'quad4'
  | 'underline'
  | 'billions'
  | 'kilo'
  | 'ratio'
  | 'numerator'
  | 'denominator'
  | 'currencyLower'
  | 'currencyUpper'
  | 'first'
  | 'second'
  | 'left'
  | 'middle'
  | 'right'
  | 'std'
  | 'parentheses'
  | 'lower'
  | 'upper';
type Column = number | [column: number, multiplier: number, detail?: Detail];
type Supplement = {
  anchor: string;
  digest: string;
  figureDigest?: string;
  model: number;
  rows: number[];
  metrics: Record<string, Column>;
  labels?: Record<string, string>;
  transpose?: boolean;
  low?: Column;
  high?: Column;
  cost?: Column;
  tokens?: Column;
};
type SourceBlock = {
  anchor: string;
  digest: string;
  figureDigest?: string;
  transpose?: boolean;
  rows: number[];
  model: number;
  score: Column;
  metrics?: Record<string, Column>;
  cost?: Column;
  tokens?: Column;
  low?: Column;
  high?: Column;
  params?: Column;
  trials?: Column;
  setting?: number | string;
  harness?: number | string;
  names?: Record<number, string>;
  settings?: Record<number, string>;
  dates?: Record<number, string>;
  harnessNames?: Record<number, string>;
  trialCount?: number;
  openWeights?: boolean;
  weightRows?: Record<number, boolean>;
  parameterCounts?: Record<number, number>;
  modelPools?: Record<number, string[]>;
  supplements?: Supplement[];
};
type Paper = Pick<
  Leaderboard,
  'benchmark' | 'headline' | 'parts' | 'stats' | 'costPer' | 'aliases' | 'harnesses' | 'reference'
> & {
  paper: string;
  terms: string;
  blocks: SourceBlock[];
};

export function publishedTables(html: string) {
  const tables = [];
  const figures = /<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>([\s\S]*?)<\/figure>/gi;
  // arXiv also wraps adjacent tables in individual panels. Only accept a panel whose
  // first child is a table. Hash the complete original panel before adapting its class.
  const panels = /<figure\b([^>]*class="[^"]*\bltx_figure_panel\b[^"]*"[^>]*)>\s*<table\b[\s\S]*?<\/figure>/gi;
  for (const fig of [
    ...html.matchAll(figures),
    ...[...html.matchAll(panels)].filter((f) => !/\bltx_table\b/.test(f[1])),
  ]) {
    const anchor = fig[1].match(/\bid="([^"]+)"/i)?.[1] ?? '';
    // Preserve settings in superscripts, legends and footnotes that the grid parser removes.
    const figureDigest = createHash('sha256').update(fig[0]).digest('hex').slice(0, 20);
    const wrapped = /\bltx_table\b/.test(fig[1]) ? fig[0] : fig[0].replace(/\bltx_figure_panel\b/, 'ltx_table');
    const grids = parseLtxTablesRaw(wrapped);
    if (!grids.length) grids.push(...parseLtxSpanTables(wrapped));
    for (const grid of grids) {
      const digest = createHash('sha256').update(JSON.stringify(grid)).digest('hex').slice(0, 20);
      tables.push({ anchor, digest, figureDigest, rows: grid.rows });
    }
  }
  return tables;
}

// Accept explicit values, including leading decimals, percentages, standard errors
// and bracketed intervals or deltas. Never mistake a missing mark for a score of 0.
function numberAt(cells: string[], column: Column): number | undefined {
  const [index, scale, detail] = typeof column === 'number' ? [column, 1] : column;
  if (!Number.isInteger(index) || index < 0 || !Number.isFinite(scale) || scale <= 0)
    throw new Error('Invalid paper column');
  const cell = cells[index]?.trim();
  if (cell === undefined) throw new Error('Missing column ' + index);
  if (/^(?:[-−–—]*|n\/?a|na\.|n\.a\.|∅|\/|\.{2,}|×)$/i.test(cell)) return;
  const clean = cell
    .replace(/[−–—]/g, '-')
    .replace(/[†‡*∗⋆§¶]/g, '')
    .replace(/([+-])\s+(?=\d|\.)/g, '$1')
    .replace(/(?<=\d),(?=\d{3}(?:\.\d+)?(?:%|$|,\d{3}| ±| \())/g, '')
    .trim();
  if (detail) {
    if (detail === 'spacedPercent') {
      const m = clean.match(/^0\.\s+(\d+)%$/);
      if (!m) throw new Error('Invalid spaced percentage: ' + cell);
      return Number('0.' + m[1]) * scale;
    }
    if (detail === 'minutesSeconds') {
      const m = clean.match(/^(\d+):([0-5]\d)$/);
      if (!m) throw new Error('Invalid minutes and seconds: ' + cell);
      return (Number(m[1]) * 60 + Number(m[2])) * scale;
    }
    if (detail === 'bandCenter' || detail === 'bandLow' || detail === 'bandHigh') {
      const percent = clean.includes('%');
      const m = percent
        ? clean.match(/^(\d+(?:\.\d+)?)%\s*\((\d+(?:\.\d+)?)%\s*-\s*(\d+(?:\.\d+)?)%\)$/)
        : clean.match(/^(\d+(?:\.\d+)?)\s*\((\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\)$/);
      if (!m || Number(m[2]) > Number(m[1]) || Number(m[1]) > Number(m[3]) || (percent && Number(m[3]) > 100))
        throw new Error('Invalid confidence limits: ' + cell);
      return Number(m[detail === 'bandCenter' ? 1 : detail === 'bandLow' ? 2 : 3]) * scale;
    }
    if (detail === 'ciLow' || detail === 'ciHigh') {
      const m = clean.match(
        /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*±\s*(\d+(?:\.\d+)?|\.\d+)(?:\s*\([+-]?\d+(?:\.\d+)?\))?$/,
      );
      if (!m) throw new Error('Invalid confidence interval: ' + cell);
      return (Number(m[1]) + (detail === 'ciLow' ? -1 : 1) * Number(m[2])) * scale;
    }
    if (detail === 'halfWidthLow' || detail === 'halfWidthHigh') {
      const m = clean.match(/^±\s*(\d+(?:\.\d+)?)$/);
      const point = numberAt(cells, index - 1);
      if (!m || point === undefined) throw new Error('Invalid half-width: ' + cell);
      return (point + (detail === 'halfWidthLow' ? -1 : 1) * Number(m[1])) * scale;
    }
    if (detail === 'adjacentLow' || detail === 'adjacentHigh') {
      const m = clean.match(/^(-\d+(?:\.\d+)?)\s*\/\s*(\+\d+(?:\.\d+)?)$/);
      const point = numberAt(cells, index - 1);
      if (!m || point === undefined) throw new Error('Invalid adjacent offsets: ' + cell);
      return (point + Number(m[detail === 'adjacentLow' ? 1 : 2])) * scale;
    }
    if (detail === 'million' || detail === 'hours') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*(M|h)$/);
      if (!m || (detail === 'million' ? 'M' : 'h') !== m[2]) throw new Error('Invalid magnitude: ' + cell);
      return Number(m[1]) * (detail === 'million' ? 1e6 : 1) * scale;
    }
    if (detail === 'minutes') {
      const m = clean.match(/^(?:(\d+)h (\d{1,2})m|(\d+) min)$/);
      if (!m || (m[2] && Number(m[2]) >= 60)) throw new Error('Invalid duration: ' + cell);
      return (m[3] ? Number(m[3]) : Number(m[1]) * 60 + Number(m[2])) * scale;
    }
    if (detail === 'speedup') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*×$/);
      if (!m) throw new Error('Invalid speedup: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'center' || detail === 'offsetLow' || detail === 'offsetHigh') {
      const m = clean.match(/^([+-]?\d+(?:\.\d+)?)\s+(-\d+(?:\.\d+)?),\s*(\+\d+(?:\.\d+)?)$/);
      if (!m) throw new Error('Invalid offsets: ' + cell);
      const center = Number(m[1]);
      return (detail === 'center' ? center : center + Number(m[detail === 'offsetLow' ? 2 : 3])) * scale;
    }
    if (detail === 'signedScore' || detail === 'delta') {
      const m = clean.match(/^([+-]?[\d.]+)\s+([+±-]\s*[\d.]+)$/);
      if (
        !m ||
        !Number.isFinite(Number(m[1])) ||
        !Number.isFinite(Number(m[2].replace('±', '').trim())) ||
        (m[2][0] === '±' && Number(m[2].slice(1)) !== 0)
      )
        throw new Error('Ambiguous score and delta: ' + cell);
      const x = Number((detail === 'signedScore' ? m[1] : m[2]).replace('±', '').trim());
      if (!Number.isFinite(x)) throw new Error('Unclear score or delta: ' + cell);
      return x * scale;
    }
    if (detail === 'minimum' || detail === 'maximum') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*(%?)\s*-\s*(\d+(?:\.\d+)?)\s*(%?)$/);
      if (!m || m[2] !== m[4] || +m[1] > +m[3]) throw new Error('Invalid range: ' + cell);
      return Number(m[detail === 'minimum' ? 1 : 3]) * scale;
    }
    if (detail === 'currencyLower' || detail === 'currencyUpper') {
      const m = cell.match(/^\[\s*\$(\d{1,3}(?:,\d{3})*),\s*\$(\d{1,3}(?:,\d{3})*)\s*\]$/);
      if (!m) throw new Error('Invalid USD interval: ' + cell);
      return Number(m[detail === 'currencyLower' ? 1 : 2].replace(/,/g, '')) * scale;
    }
    if (detail === 'meanBracketSd' || detail === 'bracketSd') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*\(\s*±\s*(\d+(?:\.\d+)?)\s*\)$/);
      if (!m) throw new Error('Invalid parenthesized deviation: ' + cell);
      return Number(m[detail === 'meanBracketSd' ? 1 : 2]) * scale;
    }
    if (detail === 'upOrPlain') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*↑?$/);
      if (!m) throw new Error('Invalid improvement marker: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'spacedFraction') {
      const m = clean.match(/^0(?:\s+\.|\.\s+)(\d+)$/);
      if (!m) throw new Error('Invalid spaced fraction: ' + cell);
      return Number('0.' + m[1]) * scale;
    }
    if (detail === 'fps') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*fps$/i);
      if (!m) throw new Error('Invalid frames per second: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'seconds') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*s$/);
      if (!m) throw new Error('Invalid seconds: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'directional') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*[↑↓→]$/);
      if (!m) throw new Error('Invalid directional score: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'arrowScore' || detail === 'arrowChange') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s+([↑↓-])\s*(\d+(?:\.\d+)?)%?$/);
      if (!m || (m[2] === '-' && Number(m[3]) !== 0)) throw new Error('Invalid change: ' + cell);
      return (detail === 'arrowScore' ? Number(m[1]) : Number(m[3]) * (m[2] === '↓' ? -1 : 1)) * scale;
    }
    if (detail === 'quad1' || detail === 'quad2' || detail === 'quad3' || detail === 'quad4') {
      const fields = clean.split('/').map((x) => x.trim());
      if (fields.length !== 4 || fields.some((x) => !/^\d+(?:\.\d+)?$/.test(x)))
        throw new Error('Ambiguous numeric quartet: ' + cell);
      return Number(fields[Number(detail[4]) - 1]) * scale;
    }
    if (detail === 'underline') {
      // MathML munder appends a macron to highlighted cells in a few imported tables.
      const m = clean.match(/^(\d+(?:\.\d+)?)(?:\s+¯)?$/);
      if (!m) throw new Error('Invalid underlined number: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'billions') {
      const m = clean.match(/^(\d+(?:\.\d+)?)\s*B$/);
      if (!m || !Number(m[1])) throw new Error('Invalid billions: ' + cell);
      return Number(m[1]) * scale;
    }
    if (detail === 'kilo') {
      const m = cell.match(/^(\d+(?:\.\d+)?)[kK]$/);
      if (!m) throw new Error('Invalid thousands: ' + cell);
      return Number(m[1]) * 1000 * scale;
    }
    if (detail === 'ratio' || detail === 'numerator' || detail === 'denominator') {
      const m = clean.match(/^(\d+(?:\.\d+)?)%\s*\((\d+)\/(\d+)\)$/);
      if (!m || !+m[3] || +m[2] > +m[3]) throw new Error('Invalid rate: ' + cell);
      return Number(m[detail === 'ratio' ? 1 : detail === 'numerator' ? 2 : 3]) * scale;
    }
    if (detail === 'left' || detail === 'middle' || detail === 'right') {
      const values = clean.split('/').map((x) => x.trim());
      if (values.length !== 3 || values.some((x) => !/^\d+(?:\.\d+)?$/.test(x)))
        throw new Error('Ambiguous numeric triple: ' + cell);
      return Number(values[detail === 'left' ? 0 : detail === 'middle' ? 1 : 2]) * scale;
    }
    if (detail === 'first' || detail === 'second') {
      const pair = clean.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*%?\s*\/\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*%?$/);
      if (!pair) throw new Error('Ambiguous numeric pair: ' + cell);
      return Number(pair[detail === 'first' ? 1 : 2]) * scale;
    }
    const interval = clean.match(/\[\s*([+-]?[\d.]+),\s*([+-]?[\d.]+)\s*\]$/);
    const value =
      detail === 'lower'
        ? interval?.[1]
        : detail === 'upper'
          ? interval?.[2]
          : detail === 'std'
            ? clean.match(/±\s*([\d.]+)%?$/)?.[1]
            : clean.match(/\(\s*([+-]?[\d.]+)\s*\)$/)?.[1];
    if (!value || !Number.isFinite(Number(value))) throw new Error('Missing ' + detail + ' in ' + cell);
    return Number(value) * scale;
  }
  const match = clean.match(
    /^\$?\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*%?(?:\s*(?:±|\+\/-)\s*(?:\d+(?:\.\d*)?|\.\d+)%?)?(?:\s*(?:\[\s*[+\-]?(?:\d+(?:\.\d*)?|\.\d+)%?\s*,\s*[+\-]?(?:\d+(?:\.\d*)?|\.\d+)%?\s*\]|\(\s*[+\-]?(?:\d+(?:\.\d*)?|\.\d+)%?\s*\)))?\s*$/,
  );
  if (!match || !Number.isFinite(Number(match[1]) * scale))
    throw new Error('Ambiguous number in column ' + index + ': ' + cell);
  return Number(match[1]) * scale;
}

export function publishedRows(html: string, blocks: SourceBlock[]): LeaderboardRow[] {
  const tables = publishedTables(html);
  const result: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    const matches = tables.filter(
      (t) =>
        t.anchor === block.anchor &&
        t.digest === block.digest &&
        (block.figureDigest === undefined || block.figureDigest === t.figureDigest),
    );
    if (matches.length !== 1) throw new Error('Paper table changed or absent: ' + block.anchor);
    const grid = matches[0].rows;
    const rows = block.transpose
      ? Array.from({ length: Math.max(...grid.map((r) => r.length)) }, (_, i) => grid.map((r) => r[i]))
      : grid;
    const supplements = (block.supplements ?? []).map((s) => {
      const other = tables.filter(
        (t) =>
          t.anchor === s.anchor &&
          t.digest === s.digest &&
          (s.figureDigest === undefined || s.figureDigest === t.figureDigest),
      );
      if (other.length !== 1 || s.rows.length !== block.rows.length) throw new Error('Changed supplement: ' + s.anchor);
      const rows = other[0].rows;
      const data = s.transpose
        ? Array.from({ length: Math.max(...rows.map((r) => r.length)) }, (_, i) => rows.map((r) => r[i]))
        : rows;
      return { ...s, data };
    });
    for (const [index, n] of block.rows.entries()) {
      const cells = rows[n];
      if (!cells) throw new Error('Absent paper row ' + n);
      const raw = cells[block.model];
      const model = block.names?.[n] ?? guardSnapshot(raw || '', { postAug2026: true });
      const score = numberAt(cells, block.score);
      if (!model?.trim() || score === undefined) throw new Error('Missing model or score on row ' + n);
      const row: LeaderboardRow = { model, score };
      for (const k of ['setting', 'harness'] as const) {
        const field = block[k];
        if (field === undefined) continue;
        row[k] = typeof field === 'string' ? field : cells[field];
        if (!row[k]?.trim()) throw new Error('Missing ' + k + ' on row ' + n);
      }
      if (block.harnessNames?.[n]) row.harness = block.harnessNames[n];
      if (block.modelPools?.[n]) row.models = block.modelPools[n];
      if (block.openWeights !== undefined) row.open = block.openWeights;
      if (block.weightRows?.[n] !== undefined) row.open = block.weightRows[n];
      if (block.parameterCounts?.[n] !== undefined) row.params = block.parameterCounts[n];
      if (block.trialCount) row.trials = block.trialCount;
      if (block.settings?.[n]) row.setting = block.settings[n];
      if (block.dates?.[n]) row.date = block.dates[n];
      for (const k of ['cost', 'tokens', 'low', 'high', 'params', 'trials'] as const) {
        if (block[k] === undefined) continue;
        const v = numberAt(cells, block[k]);
        if (v !== undefined) row[k] = v;
      }
      for (const [key, field] of Object.entries(block.metrics ?? {})) {
        const v = numberAt(cells, field);
        if (v !== undefined) (row.metrics ??= {})[key] = v;
      }
      for (const other of supplements) {
        const source = other.data[other.rows[index]];
        if (!raw || source?.[other.model] !== (other.labels?.[raw] ?? raw))
          throw new Error('Model mismatch in ' + other.anchor);
        for (const k of ['low', 'high', 'cost', 'tokens'] as const) {
          if (other[k] === undefined) continue;
          if (row[k] !== undefined) throw new Error('Duplicate supplemental column: ' + k);
          const v = numberAt(source, other[k]);
          if (v !== undefined) row[k] = v;
        }
        for (const [key, field] of Object.entries(other.metrics)) {
          if (row.metrics?.[key] !== undefined) throw new Error('Repeated supplemental metric: ' + key);
          const v = numberAt(source, field);
          if (v !== undefined) (row.metrics ??= {})[key] = v;
        }
      }
      if ((row.low !== undefined && row.low > row.score) || (row.high !== undefined && row.high < row.score)) {
        throw new Error('Score outside reported bounds on row ' + n);
      }
      const key = JSON.stringify([model, row.setting, row.harness]);
      if (seen.has(key)) throw new Error('Repeated paper row ' + key);
      seen.add(key);
      result.push(row);
    }
  }
  if (!result.length) throw new Error('No paper results');
  return result;
}

export function publishedArxiv({ paper, blocks, ...source }: Paper): Leaderboard {
  if (!/^\d{4}\.\d{4,5}(?:v\d+)?$/.test(paper)) throw new Error('Invalid arXiv paper identifier');
  const feed = 'https://arxiv.org/html/' + paper;
  return {
    ...source,
    static: 'paper',
    url: 'https://arxiv.org/abs/' + paper,
    feed,
    async fetch() {
      return publishedRows(await paperHtml(feed), blocks);
    },
  };
}
