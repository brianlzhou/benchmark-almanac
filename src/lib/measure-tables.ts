// A source may score each task separately. Its tables are independent of the headline rankings.
export interface MeasureColumn {
  name: string;
  definition: string;
  unit: string;
  better: 'higher' | 'lower' | null;
  /** When neither direction is better, keep the published value and mark the point of parity. */
  target?: number;
  kind: 'score' | 'stat';
}
export interface MeasureRow {
  label: string;
  /** Old link to the same observation before the publisher expanded or split the table. */
  previousAnchor?: string;
  model?: string;
  /** The source explicitly identifies this row's harness or hosted product.
   * These links are independent of model identity and never create a leaderboard entry. */
  harnessId?: string;
  /** If the row includes a control, only these named columns used the harness. */
  harnessMeasures?: string[];
  productId?: string;
  setting?: string;
  values: (number | null)[];
}
export interface MeasureTable {
  key: string;
  previousAnchor?: string;
  title: string;
  source: string;
  locator: string;
  retrieved: string;
  condition: string;
  /** Match the publisher's visible precision. The archive and export keep the original values. */
  displayDecimals?: number;
  // All tables in this collection describe observations without a performance scale.
  descriptive?: true;
  note?: string;
  columns: MeasureColumn[];
  rows: MeasureRow[];
}
export type MeasureTables = Record<string, MeasureTable[]>;

// A trailing "* <source URL>" keeps the credit with each exported row. The page
// shows that URL once as a linked note in the same disclosure as the marked values.
export function measurePresentation({ source, locator, note, columns }: MeasureTable) {
  const credit = '* ' + source;
  const marked = note === credit || !!note?.endsWith(' ' + credit);
  return {
    note: marked ? note?.slice(0, -credit.length).trimEnd() : note,
    locator: marked && !locator.startsWith('* ') ? '* ' + locator : locator,
    suffixes: columns.map(c => (c.unit === '%' ? '%' : '') +
      (marked && (c.kind === 'score' || c.name.endsWith('*')) ? '*' : '')),
  };
}

/** The row number is one-based in links and zero-based in the table array. */
export function measureRowAnchor(key: string, index: number): string {
  return 'measure-' + key + '-row-' + (index + 1);
}

export function harnessForMeasure(row: MeasureRow, name: string): string | undefined {
  return !row.harnessMeasures || row.harnessMeasures.includes(name) ? row.harnessId : undefined;
}

/** JSON.parse keeps only the last value when two branches add the same benchmark.
 * Inspect keys in the original text before validating the resulting tables. */
export function parseMeasureTables(source: string): unknown {
  const data: unknown = JSON.parse(source);
  const benchmarks = new Set<string>();
  let depth = 0;
  // Tokenize whole strings so quoted braces, colons and escaped quotes in a label are harmless.
  for (const token of source.matchAll(/("(?:[^"\\]|\\.)*")\s*(:)?|[{}\[\]]/g)) {
    if (token[1] === undefined) {
      depth += token[0] === '{' || token[0] === '[' ? 1 : -1;
    } else if (depth === 1 && token[2]) {
      const id: string = JSON.parse(token[1]);
      if (benchmarks.has(id)) throw new Error('Duplicate benchmark in measure-tables.json: ' + id);
      benchmarks.add(id);
    }
  }
  return data;
}

// A comparison names participants without assigning an individual score to either harness.
export function checkHarnessComparison(
  benchmark: { id: string; descriptiveHarnesses?: unknown; harnessScope?: unknown },
  tables: MeasureTables, harnessIds: ReadonlySet<string>, hasBoard: boolean,
): void {
  const { id, descriptiveHarnesses: ids } = benchmark;
  if (ids === undefined) return;
  if (hasBoard || benchmark.harnessScope !== 'agent-harness' || !tables[id]?.length ||
      !tables[id].every((t) => t.descriptive && t.rows.every((r) => !r.model))) {
    throw new Error(id + ' needs a descriptive harness comparison without individual scores');
  }
  if (!Array.isArray(ids) || ids.length < 2 || new Set(ids).size !== ids.length ||
      ids.some((h) => typeof h !== 'string' || !harnessIds.has(h))) {
    throw new Error(id + ' needs at least two distinct registered harness IDs');
  }
}

export function isScoredTable(table: MeasureTable): boolean {
  return table.columns.some((column) => column.kind === 'score');
}

const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 && v.trim() === v;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const date = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
function sourceUrl(s: string): boolean {
  if (!URL.canParse(s) || !/^https?:\/\/[^\s]+$/.test(s)) return false;
  const u = new URL(s);
  return !!u.hostname && !u.username && !u.password;
}

// Both the site and SQLite use column position. Fail the build before a shifted row could change meaning.
export function checkMeasureTables(
  data: unknown,
  benchmarks: ReadonlySet<string>,
  models: ReadonlySet<string>,
  registries?: { harnessIds: ReadonlySet<string>; productIds: ReadonlySet<string> },
): asserts data is MeasureTables {
  if (!object(data)) throw new Error('measure-tables.json must be an object');
  for (const [id, tables] of Object.entries(data)) {
    if (!benchmarks.has(id)) throw new Error('unknown benchmark ' + id);
    if (!Array.isArray(tables) || !tables.length) throw new Error(id + ' has no tables');
    const keys = new Set<string>();
    const anchors = new Set<string>();
    function reserve(anchor: unknown, pattern: RegExp) {
      if (!text(anchor) || !pattern.test(anchor) || anchors.has(anchor)) {
        throw new Error(id + ' has an invalid or duplicate measure anchor');
      }
      anchors.add(anchor);
    }
    const study = /^study-[a-z0-9][a-z0-9-]*$/;
    const measure = /^measure-[a-z0-9][a-z0-9-]*-row-[1-9]\d*$/;
    let hasScore = false;
    let descriptive = 0;
    for (const t of tables) {
      if (!object(t) || !text(t.key) || !/^[a-z0-9][a-z0-9-]*$/.test(t.key) || keys.has(t.key)) throw new Error(id + ' has a bad or duplicate table key');
      keys.add(t.key);
      reserve('study-' + t.key, study);
      if (t.previousAnchor !== undefined) reserve(t.previousAnchor, study);
      const at = id + '/' + t.key + ' ';
      if (t.displayDecimals !== undefined && (typeof t.displayDecimals !== 'number' || !Number.isInteger(t.displayDecimals) ||
          t.displayDecimals < 0 || t.displayDecimals > 15)) throw new Error(at + 'has invalid display precision');
      if (![t.title, t.condition, t.locator, t.source, t.retrieved].every(text) || (t.note !== undefined && !text(t.note))) throw new Error(at + 'needs a title, scope and source');
      if (!sourceUrl(String(t.source)) || !date(String(t.retrieved))) throw new Error(at + 'has an invalid source or date');
      if (!Array.isArray(t.columns) || !t.columns.length || !Array.isArray(t.rows) || !t.rows.length) throw new Error(at + 'has no columns or rows');
      const names = new Set<string>();
      for (const c of t.columns) {
        if (!object(c) || !text(c.name) || names.has(c.name) || !text(c.definition) || !text(c.unit)) throw new Error(at + 'has a duplicate or incomplete measure');
        names.add(c.name);
        if (c.kind !== 'score' && c.kind !== 'stat') throw new Error(at + 'has an invalid kind');
        if (c.target !== undefined) {
          if (c.kind !== 'score' || c.better !== null || typeof c.target !== 'number' || !Number.isFinite(c.target)) throw new Error(at + 'has an invalid target');
          if (c.unit === '%' && (c.target < 0 || c.target > 100)) throw new Error(at + 'has a target outside 0–100%');
        } else if (!(c.better === 'higher' || c.better === 'lower' || (c.better === null && c.kind === 'stat'))) {
          throw new Error(at + 'has an invalid direction');
        }
      }
      const cols = t.columns as MeasureColumn[];
      const supporting = cols.every((c) => c.kind === 'stat');
      if (t.descriptive !== undefined) {
        if (t.descriptive !== true || !supporting || cols.some((c) => c.better !== null)) throw new Error(at + 'descriptive tables cannot rank systems');
        descriptive++;
      }
      const seen = new Set<string>();
      for (const [i, r] of t.rows.entries()) {
        if (!object(r) || !text(r.label) || (r.setting !== undefined && !text(r.setting))) throw new Error(at + 'has a missing system or setting');
        reserve(measureRowAnchor(t.key, i), measure);
        if (r.previousAnchor !== undefined) reserve(r.previousAnchor, measure);
        if (r.model !== undefined && (!text(r.model) || !models.has(r.model))) throw new Error(at + 'has an unknown model');
        // Importers can validate a standalone table before the full registry check in check-data.
        for (const field of ['harnessId', 'productId'] as const) {
          const id = r[field];
          if (id === undefined) continue;
          const ids = field === 'harnessId' ? registries?.harnessIds : registries?.productIds;
          if (!text(id) || !/^[a-z0-9][a-z0-9-]*$/.test(id) || (ids && !ids.has(id))) {
            throw new Error(at + ' has an invalid or unknown ' + field + ' for ' + r.label);
          }
        }
        const key = JSON.stringify([r.label, r.setting]);
        if (seen.has(key)) throw new Error(at + 'has a duplicate system and setting ' + key);
        seen.add(key);
        if (!Array.isArray(r.values) || r.values.length !== cols.length) throw new Error(at + 'has a row of the wrong width');
        if (r.harnessMeasures !== undefined) {
          const scope = r.harnessMeasures;
          const values = r.values;
          if (!r.harnessId || !Array.isArray(scope) || !scope.length || new Set(scope).size !== scope.length ||
              scope.some(name => !names.has(name)) ||
              !cols.some((c, i) => scope.includes(c.name) && values[i] !== null)) {
            throw new Error(at + 'has invalid harnessMeasures for ' + r.label);
          }
        }
        let scored = false;
        for (const [i, v] of r.values.entries()) {
          if (v === null) continue;
          const { name, unit, kind } = cols[i];
          if (!Number.isFinite(v) || (unit === '%' && (v < 0 || v > 100))) throw new Error(at + r.label + ' has an invalid value for ' + name);
          if (kind === 'score') scored = true;
        }
        if (!scored && !supporting) throw new Error(at + r.label + ' has no score');
        if (supporting && !r.values.some(Number.isFinite)) throw new Error(at + r.label + ' has no values');
        if (scored) hasScore = true;
      }
    }
    if (descriptive && descriptive !== tables.length) throw new Error(id + ' mixes descriptive and performance tables');
    if (!hasScore && !descriptive) throw new Error(id + ' has statistics without any task scores');
  }
}

// A task can appear in the paper's PDF and HTML. Page numbers and table anchors do not
// identify separate papers. Keep explicit preprint versions and different sources apart.
// These project and university hosts also publish data and code. Match only the reviewed paper URLs.
const paperUrls = new Set([
  'https://cdn.sanity.io/files/h6s14f4z/production/3e1de4b8b88beab45edff6c4342989a35483788b.pdf',
  'https://papers.neurips.cc/paper_files/paper/2025/file/96a9caf416c8951812a666eca742e050-Paper-Datasets_and_Benchmarks_Track.pdf',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC10272508/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC12443230/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC13458524/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC2705260/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC3168320/',
  'https://tac.nist.gov/publications/2017/additional.papers/TAC2017.ADR_overview.proceedings.pdf',
  'https://trec.nist.gov/pubs/trec33/papers/Overview_medvidqa.pdf',
  'https://zenodo.org/records/10104547/files/bc8_symptemist_overview.pdf',
  'https://openreview.net/pdf/169e86c1bdc876a59ba34260d0b19c704ae7d9aa.pdf',
  'https://openreview.net/pdf?id=uimrBBfDCH',
  'https://openreview.net/pdf?id=vsYt8UHGzI',
  'https://personales.upv.es/prosso/resources/LaiEtAl_NLDB18.pdf',
  'https://cdt.org/wp-content/uploads/2024/09/updated-508-Prep-CDT-Issue-Brief-Chatbot-Responses-on-Disability-Rights-and-Voting-FINAL.pdf',
  'https://openaccess.thecvf.com/content/ICCV2023/supplemental/Chen_FPR_False_Positive_Rectification_for_Weakly_Supervised_Semantic_Segmentation_ICCV_2023_supplemental.pdf',
  'https://openaccess.thecvf.com/content_cvpr_2018/CameraReady/0005.pdf',
  'https://orca.cardiff.ac.uk/id/eprint/188941/1/ShapeComplexity_SHREC2026.pdf',
  'https://raw.githubusercontent.com/XiaomiMiMo/MiMo-Audio/380cb0379276b2c57f0c4d59d02c7f3e441e417c/MiMo-Audio-Technical-Report.pdf',
  'https://www.mdpi.com/2073-8994/17/12/2060',
  'https://ai.meta.com/static-resource/movie-gen-research-paper',
  'https://interiornet.org/items/interiornet_paper.pdf',
  'https://pages.cs.wisc.edu/~anhai/papers1/deepmatcher-sigmod18.pdf',
  'https://teodecampos.github.io/chars74k/decampos_etal_visapp2009.pdf',
  'https://www.anlp.jp/proceedings/annual_meeting/2026/pdf_dir/B2-9.pdf',
]);

function paperKey(source: string): string | undefined {
  const plain = source.split('#')[0];
  if (paperUrls.has(plain)) return plain;
  const preprint = plain.match(/^https?:\/\/arxiv\.org\/(?:html|pdf|abs)\/(\d{4}\.\d{4,5}(?:v\d+)?)(?:\.pdf)?$/);
  if (preprint) return 'arxiv/' + preprint[1];
  // Restrict this to the proceedings paths we read. A PDF or a GitHub link by itself is ambiguous.
  const proceedings = [
    /^https:\/\/papers\.nips\.cc\/paper_files\/paper\/\d+\/file\/[^/?#]+\.pdf$/,
    /^https:\/\/proceedings\.iclr\.cc\/paper_files\/paper\/\d+\/file\/[\w-]+\.pdf$/,
    /^https:\/\/openaccess\.thecvf\.com\/content\/[A-Z]+\d{4}\/papers\/[^/?#]+\.pdf$/,
    /^https?:\/\/allenai\.org\/papers\/fairstress$/,
    /^https?:\/\/aclanthology\.org\/[\w.-]+\.pdf$/,
    /^https?:\/\/proceedings\.neurips\.cc\/paper_files\/paper\/\d+\/file\/[^/]+\.pdf$/,
    /^https?:\/\/educationaldatamining\.org\/edm\d+\/proceedings\/[^/]+\/index\.html$/,
    /^https?:\/\/raw\.githubusercontent\.com\/mlresearch\/v\d+\/main\/assets\/[^/]+\/[^/]+\.pdf$/,
  ];
  return proceedings.some((pattern) => pattern.test(plain)) ? plain : undefined;
}

// A paper can report scores for someone else's benchmark. Only the catalog paper
// establishes authorship. A source in the evidence list may be an independent study.
function publicationKey(url: string): string {
  const plain = url.split('#')[0];
  const known = paperKey(plain);
  if (known?.startsWith('arxiv/')) return known;
  const acl = plain.match(/^https?:\/\/aclanthology\.org\/([\w.-]+?)\/?$/);
  if (acl) return 'acl/' + acl[1].replace(/\.pdf$/, '');
  const review = plain.match(/^https:\/\/openreview\.net\/(?:forum|pdf)\?id=([\w-]+)$/);
  if (review) return 'openreview/' + review[1];
  // PMLR links its article pages to matching PDFs in the volume's public repository.
  const article = plain.match(/^https:\/\/proceedings\.mlr\.press\/(v\d+)\/([\w-]+)\.html$/);
  const pdf = plain.match(/^https:\/\/raw\.githubusercontent\.com\/mlresearch\/(v\d+)\/main\/assets\/([\w-]+)\/\2\.pdf$/);
  const pmlr = article ?? pdf;
  if (pmlr) return 'pmlr/' + pmlr[1] + '/' + pmlr[2];
  // Preserve case and query parameters. They can identify distinct publications.
  return plain.replace(/\/$/, '');
}

export function matchesCatalogPaper(source: string, paper?: string): boolean {
  if (!paper || !source) return false;
  const left = publicationKey(source);
  const right = publicationKey(paper);
  if (left === right) return !!left;
  // An unversioned arXiv catalog entry covers every revision of that work.
  return right.startsWith('arxiv/') && !/v\d+$/.test(right) && left.replace(/v\d+$/, '') === right;
}

/** Undefined for observations alone. A project site, repository or second paper rules out "Only one paper". */
export function taskScoreSource(tables: readonly MeasureTable[], board?: { url: string; feed: string }): 'other' | { paper: string } | undefined {
  const scored = tables.filter(isScoredTable);
  if (!scored.length) return undefined;
  const paper = scored[0].source;
  const key = paperKey(paper);
  if (!key || scored.some((t) => paperKey(t.source) !== key)) return 'other';
  if (board && ![board.url, board.feed].some((url) => paperKey(url) === key)) return 'other';
  return { paper };
}
