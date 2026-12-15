import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { fetchBytes } from '../util.ts';
import type { BoardPart, BoardStat } from '../../leaderboards/types.ts';

export const babyRoot = 'https://raw.githubusercontent.com/babylm/submissions2023/1c01b60e2c66afccda03482cc4dc77385cf69434/';

export async function babyFile(name: string, sha256: string): Promise<Buffer> {
  const bytes = Buffer.from(await fetchBytes(babyRoot + name));
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('Changed BabyLM file ' + name);
  return bytes;
}

const labels: Record<string, string> = {
  glue: '(Super)GLUE', blimp: 'BLiMP', supplement: 'BLiMP supplement',
  msgs_test: 'MSGS test', msgs_control: 'MSGS control', msgs_training: 'MSGS training',
};
const glue: Record<string, string> = {
  boolq: 'BoolQ', cola: 'CoLA (MCC)', mnli: 'MNLI', 'mnli-mm': 'MNLI mismatched',
  mrpc: 'MRPC (F1)', multirc: 'MultiRC', qnli: 'QNLI', qqp: 'QQP (F1)',
  rte: 'RTE', sst2: 'SST-2', wsc: 'WSC',
};
const blimp: Record<string, string> = {
  anaphor_agreement: 'Anaphor agreement', argument_structure: 'Argument structure', binding: 'Binding',
  control_raising: 'Control and raising', determiner_noun_agreement: 'Determiner-noun agreement',
  ellipsis: 'Ellipsis', filler_gap: 'Filler-gap dependency', irregular_forms: 'Irregular forms',
  island_effects: 'Island effects', npi_licensing: 'NPI licensing', quantifiers: 'Quantifiers',
  subject_verb_agreement: 'Subject-verb agreement', hypernym: 'Hypernym',
  qa_congruence_easy: 'Question-answer congruence (easy)', qa_congruence_tricky: 'Question-answer congruence (tricky)',
  subject_aux_inversion: 'Subject-auxiliary inversion', turn_taking: 'Turn-taking',
};

type Entry = { name: string; date: string; metrics: Record<string, number> };
type Result = {
  model_id: number; model_name: string; upload_datetime: string;
  dataset_name: string; metadata_json: string; performance: number;
};

// This fixed release has three DEFLATE members. Verify the entire
// archive first. Read only the pinned JSON members, bounded and in memory.
const members: [string, number, number, number][] = [
  ['strict', 0, 89015, 1867900],
  ['loose', 89128, 68455, 1286221],
  ['strict_small', 157694, 288550, 5301930],
];

export async function babySubtasks(ids: Set<string>, parts: Record<string, BoardPart>, stats: Record<string, BoardStat>) {
  const zip = await babyFile('dynabench_results.zip', '21bb296ef5cfcb0c7395bdbfa8a3db31067e1a3d054558645eedc32b05fec947');
  const byId = new Map<string, Entry>();
  for (const [track, offset, length, size] of members) {
    const name = offset + 30, end = name + zip.readUInt16LE(offset + 26);
    const start = end + zip.readUInt16LE(offset + 28);
    if (zip.readUInt32LE(offset) !== 0x04034b50 || zip.readUInt16LE(offset + 8) !== 8 ||
        zip.toString('utf8', name, end) !== 'dynabench_results/' + track + '.json')
      throw new Error('Unexpected BabyLM ZIP member');
    const text = inflateRawSync(zip.subarray(start, start + length), { maxOutputLength: size });
    if (text.length !== size) throw new Error('Incomplete BabyLM results');
    const records: Result[] = JSON.parse(text.toString('utf8'));
    for (const row of records) {
      const id = String(row.model_id);
      if (!ids.has(id)) continue;
      const date = row.upload_datetime.slice(0, 10);
      const entry: Entry = byId.get(id) ?? { name: row.model_name, date, metrics: {} };
      if (row.model_name !== entry.name || entry.date !== date || !/^2023-\d\d-\d\d$/.test(date))
        throw new Error('Inconsistent BabyLM submission ' + id);
      byId.set(id, entry);
      // For 1343 the ZIP embeds scores marked mid=1576. Keep only the
      // organizer's model_summary.csv scores for that entry.
      if (id === '1343') continue;
      const { mid, sub_task: sub } = JSON.parse(row.metadata_json);
      const task = row.dataset_name.split('-')[0];
      const key = task + '_' + sub;
      if (String(mid) !== id || !labels[task] || !/^[a-z0-9_-]+$/.test(sub) || key in entry.metrics ||
          !Number.isFinite(row.performance) || Math.abs(row.performance) > 1)
        throw new Error('Unexpected BabyLM subtask for ' + id);
      entry.metrics[key] = row.performance;
      const name = glue[sub] ?? blimp[sub] ?? sub.replaceAll('_', ' ');
      if (task === 'msgs_control' || task === 'msgs_training') {
        stats[key] = { name: labels[task] + ' MCC, ' + name, unit: 'score', better: 'higher' };
      } else {
        parts[key] = { name, group: labels[task], unit: 'score', better: 'higher' };
      }
    }
  }
  for (const id of ids) {
    const entry = byId.get(id);
    if (!entry || !(id === '1343' ? [0] : [39, 56]).includes(Object.keys(entry.metrics).length))
      throw new Error('Missing BabyLM results for ' + id);
  }
  return byId;
}
