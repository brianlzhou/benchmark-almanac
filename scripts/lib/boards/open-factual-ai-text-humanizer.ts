import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

export const benchmark = 'open-factual-ai-text-humanizer';
export const spaceRepo = 'wiltodelta/ai-text-humanizer-leaderboard';
export const datasetRepo = 'wiltodelta/ai-text-humanizer-bench';
const dataset = 'https://huggingface.co/datasets/' + datasetRepo;

// Two 9B checkpoints share a single model ID. The parent model is not the tested rewriter.
const required = [
  ['wiltodelta/raiw-text-rewriter-12b', 'gemma4-12b-v11-2-dpo'],
  ['wiltodelta/raiw-text-rewriter-4b', 'gemma4-e4b-v11-2-dpo'],
  ['abacusai/Smaug-Humanizer', 'smaug-humanizer-12b'],
  ['jialinyyzz/humanizer', 'humanizer-12b'],
  ['wiltodelta/raiw-text-rewriter-9b', 'qwen35-9b-v9-dpo'],
  ['wiltodelta/raiw-text-rewriter-9b', 'qwen35-9b-v7-dpo'],
];

function check(ok: unknown, name: string): asserts ok {
  if (!ok) throw new Error('Review factual rewriting benchmark ' + name);
}

type Fields = Record<string, unknown>;
function identity(row: Fields) {
  const { model_id: name, checkpoint_tag: tag } = row;
  check(typeof name === 'string' && /^[\w.-]+\/[\w.-]+$/.test(name) &&
    typeof tag === 'string' && /^[\w.-]+$/.test(tag), 'model and checkpoint');
  return { name, tag, key: name + '@' + tag };
}

const score = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, kind: 'score', better: 'higher' });
const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better: null });

export function factualResults(boardText: string, datasetText: string, revision: string, retrieved: string) {
  const board = JSON.parse(boardText);
  check(/^[a-f0-9]{40}$/.test(revision) && board.benchmark_version === 'v11' && board.dataset_repo === datasetRepo &&
    board.gptzero_version === '2026-11-04-base' && Array.isArray(board.results) &&
    JSON.stringify(board.languages) === '["EN","RU","DE","FR","ES","PT","ZH","JA","KO"]', 'version and languages');
  const indexed = new Map<string, Fields>();
  for (const item of board.results) {
    const { key } = identity(item);
    check(!indexed.has(key), 'duplicate leaderboard checkpoint');
    indexed.set(key, item);
  }
  check(required.every(([model, tag]) => indexed.has(model + '@' + tag)), 'missing v11 checkpoint');

  const rows: LeaderboardRow[] = [];
  const tables: MeasureTable[] = [];
  function table(key: string, title: string, condition: string, note: string, columns: MeasureColumn[]) {
    const rows: MeasureRow[] = [];
    tables.push({ key, title, source: dataset + '/blob/main/data/results.jsonl',
      locator: 'Hugging Face results, v11 · ' + revision.slice(0, 12), retrieved, condition, note, columns, rows });
    return rows;
  }

  const meaning = table('fidelity', 'Number preservation and meaning by checkpoint',
    'The 28 texts include 12 long English posts and 16 additional texts. Each checkpoint makes one rewrite per text.',
    'The meaning scores use bidirectional natural language inference (NLI) with mDeBERTa-v3. The publisher pools the eight non-English languages.', [
      score('Exact numbers', 'English posts that kept all numbers.', 'out of 12'),
      score('All nine languages', 'Published NLI score for all 28 texts.', '0 to 1'),
      score('Eight non-English languages', 'Pooled NLI score. The publisher gives no separate text count for this group.', '0 to 1'),
    ]);
  const documents = table('documents', 'Number and list preservation in 18 documents',
    'A separate API test uses 18 technical and Markdown documents with facts masked.',
    'This table includes checkpoints with published document counts.', [
      score('Exact numbers', 'Documents that kept every number.', 'out of 18'),
      score('Lists preserved', 'Documents that preserved lists.', 'out of 18'),
    ]);
  const diagnostics = table('document-checks', 'Additional checks on the 18 documents',
    'These checks use different units. A document can have more than one candidate.',
    'The release omits the total candidate count and span count. Missing values indicate unreported checks.', [
      stat('Candidate fact failures', 'Candidates that failed the factual check. This count can exceed 18.', 'candidates'),
      stat('Unchanged spans', 'Percentage of spans the system left unchanged.', '%'),
      stat('Mean NLI', 'Mean of the reported minimum entailment scores in the API test.', '0 to 1'),
    ]);
  const other = table('english-checks', 'Additional observations on 12 English posts',
    'The publisher reports these aggregate checks separately from factual fidelity. The GPTZero version is 5.0b (2026-11-04-base).',
    'An unmeasured check has no value. The joint count combines classification, meaning and number preservation.', [
      stat('Desklib AI', 'Published aggregate Desklib AI score.', '0 to 1'),
      stat('GPTZero human labels', 'Posts the classifier labeled human.', 'out of 12'),
      stat('GPTZero human fraction', 'Published fraction of the 12 posts labeled human.', '0 to 1'),
      stat('GPTZero mean CGP', 'Mean classifier score reported as CGP.', '0 to 1'),
      stat('Joint count', 'Posts meeting all three checks in the published strict count.', 'out of 12'),
    ]);
  const sizes = table('model-sizes', 'Model and file sizes',
    'Each row identifies the tested checkpoint and its base model. The sizes describe different weight formats.',
    'A blank indicates that the release gives no size for that format.', [
      stat('Parameters', 'Published parameter count in billions.', 'billions'),
      stat('GGUF Q4', 'Reported size of the GGUF Q4 file.', 'GiB'),
      stat('MLX 4-bit', 'Reported size of the MLX 4-bit file.', 'GiB'),
      stat('bf16', 'Size reported for bf16 on the leaderboard.', 'GiB'),
    ]);

  for (const [i, line] of datasetText.trimEnd().split(/\r?\n/).entries()) {
    const data: Fields = JSON.parse(line);
    const { name, tag, key } = identity(data);
    const item = indexed.get(key);
    check(item && indexed.delete(key), 'unmatched or repeated dataset checkpoint');
    const license = data.license;
    check(typeof data.base_model === 'string' && typeof item.base_family === 'string' &&
      data.base_model.split('/').at(-1)?.replace(/-it$/, '').toLowerCase() === item.base_family.toLowerCase() &&
      typeof license === 'string' && license && typeof item.license === 'string' && item.license.toLowerCase() === license, 'base or license');
    check(data.en12_total === 12 && item.en12_total === 12 && data.gptzero_total === 12 && item.gptzero_total === 12 &&
      data.api_total_docs === 18 && item.api_total_docs === 18, 'test sizes');

    function value(k: string, max: number, integer = false, space: string | null = k) {
      const v = data[k];
      check(v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max &&
        (!integer || Number.isSafeInteger(v))), k);
      if (space !== null) check(item![space] === v, 'conflicting ' + k);
      return v;
    }
    const params = value('params_b', Infinity);
    const exact = value('en12_num_exact', 12, true);
    const allNli = value('all_nli_min', 1);
    const nonEnNli = value('non_en_nli_min', 1);
    const desklib = value('en12_desklib_ai', 1);
    check(params && exact !== null && allNli !== null && nonEnNli !== null && desklib !== null, 'missing comparison');

    const count = value('gptzero_human_count', 12, true);
    const rate = value('gptzero_human_rate', 1, false, null);
    const mean = value('gptzero_mean_cgp', 1);
    const joint = value('strict_human_nli_num_count', 12, true, 'strict_pass_count');
    check(count === null ? rate === null && mean === null && joint === null :
      rate === Number((count / 12).toFixed(3)) && mean !== null && joint !== null && joint <= count && joint <= exact, 'English checks');

    const numbers = value('api_num_exact_docs', 18, true);
    const lists = value('api_list_preserved_docs', 18, true);
    check((numbers === null) === (lists === null), 'document coverage');
    const failures = value('api_fact_fail_candidates', Number.MAX_SAFE_INTEGER, true, 'api_fact_fail');
    const fraction = value('api_unrewritten_rate', 1, false, null);
    const pct = item.api_unrewritten_pct;
    check(pct === null || typeof pct === 'number', 'span percentage');
    check(fraction === null ? pct === null : pct !== null && Math.abs(pct - fraction * 100) < 1e-9, 'span percentage');
    const apiNli = value('api_mean_nli_min', 1, false, 'api_nli');

    const gguf = value('gguf_q4_gib', Infinity, false, null);
    const mlx = value('mlx_4bit_gib', Infinity, false, null);
    check(typeof item.local_footprint === 'string', 'size');
    const bf16 = item.local_footprint.match(/^(\d+(?:\.\d+)?) GiB bf16$/);
    check(bf16 || [gguf + ' GiB GGUF', mlx + ' GiB MLX / ' + gguf + ' GiB GGUF'].includes(item.local_footprint), 'size units');

    const label = { label: name, setting: tag };
    meaning.push({ ...label, values: [exact, allNli, nonEnNli] });
    if (numbers !== null) documents.push({ ...label, values: [numbers, lists] });
    if (failures !== null || pct !== null || apiNli !== null)
      diagnostics.push({ ...label, values: [failures, pct, apiNli] });
    other.push({ ...label, values: [desklib, count, rate, mean, joint] });
    sizes.push({ ...label, setting: tag + ' · base ' + data.base_model, values: [params, gguf, mlx, bf16 ? Number(bf16[1]) : null] });
    rows.push({ model: name, setting: tag, score: exact, metrics: { allNli, nonEnNli }, params, license, open: true,
      link: dataset + '/blob/' + revision + '/data/results.jsonl#L' + (i + 1), preserveSourceNumbers: true });
  }
  check(!indexed.size && new Set(rows.map(row => row.model)).size >= 5, 'model coverage');
  return { rows, tables: { [benchmark]: tables } };
}
