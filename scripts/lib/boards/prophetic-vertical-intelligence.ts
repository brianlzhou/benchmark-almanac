// The author report mixes measurements and projections. Each Persona batch has
// its own participants. Labs uses a different rubric and fewer complete responses.
import { createHash } from 'node:crypto';
import { fetchText, parseCsv } from '../util.ts';
import type { MeasureColumn, MeasureRow, MeasureTables } from '../../../src/lib/measure-tables.ts';

export const propheticId = 'prophetic-vertical-intelligence-2026';
const source = 'https://huggingface.co/datasets/beauce/prophetic-neural-reports';
const revision = 'a2cf09e2ebd99cd3b0690c856953fb7a9d278b69';
export const globalUrl = source + '/raw/' + revision + '/data/global_benchmark.csv';
export const labsUrl = source + '/raw/' + revision + '/data/labs_context.csv';
const report = source + '/resolve/' + revision + '/The-Vertical-Intelligence-Report.pdf';
type Lookup = (name: string) => string | undefined;
const measured = {
  persona_100: ['Claude Fable 5.1', 'Kimi K3', 'GPT-5.2', 'Gemini 3.6 Flash', 'Claude Sonnet 4.6', 'Mistral Large 3', 'Sonar Reasoning Pro'],
  persona_200: ['Claude Fable 5.1', 'Nemotron Ultra', 'Claude Sonnet 4.6', 'Grok 4.6', 'Mistral Large 3', 'Sonar Reasoning Pro', 'Llama 4 Maverick'],
};
const labModels = ['GPT-6 Astra', 'Claude Opus 5.5', 'Gemini 3.6 Flash', 'Nemotron 3 Ultra'];
const conditions = ['alone', 'memory', 'atlas', 'memory_and_atlas'];
const counts = [[107,107,107,107], [78,39,39,15], [107,107,107,107], [89,88,86,83]];
const quality = (definition: string): MeasureColumn => ({ name: 'Quality', definition, kind: 'score', unit: 'points out of 100', better: 'higher' });

function check(ok: unknown, where: string): asserts ok {
  if (!ok) throw new Error('Prophetic 2026: check ' + where);
}
function score(s: string): number {
  check(/^\d{1,3}\.\d$/.test(s) && +s <= 100, 'published score');
  return +s;
}
function attributed(label: string, resolve: Lookup) {
  // The French report says ChatGPT GPT-5.2. Nemotron Ultra has no version.
  // Sonar Reasoning Pro uses native search and has no matching catalog entry.
  if (['GPT-5.2', 'Nemotron Ultra', 'Sonar Reasoning Pro'].includes(label)) return { label };
  const model = resolve(label);
  return model ? { label, model } : { label };
}
function readCsv(text: string, header: string, rows: number) {
  const lines = text.trimEnd().split(/\r?\n/);
  check(lines[0] === header && lines.length === rows + 1 &&
    lines.every(line => line.split(',').length === header.split(',').length), 'CSV layout');
  return parseCsv(text.trimEnd());
}

export function propheticTables(globalText: string, labText: string, resolve: Lookup, retrieved: string): MeasureTables {
  const global = readCsv(globalText, 'batch,domain,rank,model,bare_score,bare_score_status,orchestra_score,orchestra_gain,orchestra_status', 24);
  const labs = readCsv(labText, 'model,condition,score,cost_per_response_usd,responses,status', 16);
  const tables: MeasureTables = { [propheticId]: [] };
  const domains = ['wealth and luxury', 'professional wealth', 'building renovation', 'international taxation'];
  const names = ['Persona 100', 'Persona 200'];
  for (const [index, key] of (['persona_100', 'persona_200', 'ecology', 'geography'] as const).entries()) {
    const batch = global.filter(r => r.batch === key);
    const projected = key === 'ecology' || key === 'geography';
    check(batch.length === (projected ? 5 : 7) && new Set(batch.map(r => r.model)).size === batch.length, key + ' membership');
    for (const [i, r] of batch.entries()) {
      check(r.domain === domains[index] && r.rank === String(i+1) && r.model &&
        r.bare_score_status === (projected ? 'calibrated_projection' : 'measured') &&
        r.orchestra_status === 'modelled', key + ' scope');
      check(i === 0 || score(batch[i-1].bare_score) > score(r.bare_score), key + ' order');
    }
    if (key === 'ecology' || key === 'geography') continue;
    const rows = batch.map((r, i) => {
      check(r.model === measured[key][i], key + ' participant');
      return { ...attributed(r.model, resolve), values: [score(r.bare_score)] };
    });
    tables[propheticId].push({
      key: key.replace('_','-'), title: names[index] + ' · ' + domains[index], source: globalUrl, retrieved,
      locator: 'global_benchmark.csv, ' + key + ', bare_score. The Vertical Intelligence Report, pages 14–15.',
      condition: 'Each model answered 100 prompts across ten segments and ' + [20,9][index] + ' personas. A rotating panel of AI judges scored anonymized responses.',
      note: 'Each panel used eight weighted criteria. The table excludes the simulated effects of Orchestra Market Memory.',
      columns: [quality('The published score for the model without Orchestra Market Memory in this batch.')], rows,
    });
  }
  for (const [i, condition] of conditions.entries()) {
    const byModel = labs.filter(r => r.condition === condition);
    check(byModel.length === 4, condition + ' coverage');
    const rows: MeasureRow[] = labModels.map((name, j) => {
      const entries = byModel.filter(r => r.model === name);
      check(entries.length === 1, condition + ' participant');
      const r = entries[0];
      check(r.status === 'measured' && r.responses === String(counts[j][i]), condition + ' denominator');
      check(/^0\.\d{4}$/.test(r.cost_per_response_usd) && +r.cost_per_response_usd > 0, 'response cost');
      return { ...attributed(r.model, resolve), values: [score(r.score), +r.responses, +r.cost_per_response_usd] };
    });
    tables[propheticId].push({
      key: 'labs-' + condition.replaceAll('_','-'),
      title: 'Labs · ' + ['Model alone', 'With Memory', 'With Atlas', 'With Memory and Atlas'][i],
      source: labsUrl, locator: 'labs_context.csv, ' + condition + '. The Vertical Intelligence Report, pages 11–12.', retrieved,
      condition: 'DeepSeek V4 Pro scored complete responses from 107 matches across eleven domains. Each model received the same context for this condition.',
      note: 'The number of complete responses varies by model. Labs and the Persona batches use different scales.',
      columns: [
        quality('Mean jury score for complete responses under this condition.'),
        { name: 'Responses', definition: 'Complete responses that the judge scored and the provider billed.', kind: 'stat', unit: 'responses', better: null },
        { name: 'Cost per response', definition: 'Observed billed cost per complete response.', kind: 'stat', unit: 'USD', better: 'lower' },
      ], rows,
    });
  }
  return tables;
}

// This dated report has no common, measured headline. Generate the standalone
// tables from the pinned release and leave leaderboard rows untouched.
export async function readProphetic(resolve: Lookup, retrieved: string): Promise<MeasureTables> {
  const [globalText, labText] = await Promise.all([fetchText(globalUrl), fetchText(labsUrl)]);
  const sha = (s: string) => createHash('sha256').update(s).digest('hex');
  check(sha(globalText) === '87a4222c061e3fbb8bcc33230b97d45d1c1233335db33c967e8bf148c0c2eeed' &&
    sha(labText) === '7713e3faddfef7b183b15bed273bbf7a3204ce805e96233d610460d7f1acae8d', 'report hashes for ' + report);
  return propheticTables(globalText, labText, resolve, retrieved);
}
