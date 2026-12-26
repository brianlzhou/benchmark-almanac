// Only the HELM Classic copies in these two files share the affected names.
// https://crfm.stanford.edu/helm/classic/latest/#/groups/gsm
// https://crfm.stanford.edu/helm/classic/latest/#/groups/boolq
import type { EpochRow } from './epoch-provenance.ts';

type RecordFields = Record<string, string>;
const source = 'Stanford HELM';
const url = 'https://crfm.stanford.edu/helm/classic/latest/#/groups/';
const reviewed: [id: string, label: string, version: string, model: string, score: number, date: string, prior?: string][] = [
  // Record ID, display name, CSV version, catalog ID, exact match, release.
  // Stanford's gsm:model=meta_llama-2-7b scores 0.133. Epoch repeats the 70B version on both lines.
  ['recOJI8uhjSL51VhF', 'Llama 2 (7B)', 'Llama-2-70b-hf ', 'llama-2-7b', 0.133, '2023-07-18', 'llama-2-70b'],
  ['recXJZtKCyb4P4SVF', 'Llama 2 (70B)', 'Llama-2-70b-hf ', 'llama-2-70b', 0.484, '2023-07-18'],
  // The metadata groups these versions with text-davinci-002 or the base models.
  ['recC9RJ4GUYLfhNZC', 'code-davinci-002', 'code-davinci-002', 'code-davinci-002', 0.568, '2022-03-15', 'davinci-002'],
  ['reciGMGxgYhthpF6j', 'MPT-Instruct (30B)', 'mpt-30b-instruct', 'mpt-30b-instruct', 0.344, '2023-06-22', 'mpt-30b'],
  ['rece6CXnlwtcJqjXw', 'Falcon-Instruct (40B)', 'falcon-40b-instruct', 'falcon-40b-instruct', 0.338, '2023-05-25', 'falcon-40b'],
];
const boolq: typeof reviewed = [
  ['recn1pl2GKarqRqur', 'MPT-Instruct (30B)', 'mpt-30b-instruct', 'mpt-30b-instruct', 0.85, '2023-06-22', 'mpt-30b'],
];

export function classicSource(board: string, row: RecordFields): boolean {
  return row.Source === source || (board === 'gsm8k' ? reviewed : boolq).some(([id]) => id === row.id);
}

export function classicModels(board: string, file: string, column: string, scale: number, data: RecordFields[],
  models: { id: string; released?: string }[]) {
  const gsm = board === 'gsm8k';
  if ((!gsm && board !== 'boolq') || file !== (gsm ? 'gsm8k_external.csv' : 'bool_q_external.csv') ||
      column !== (gsm ? 'EM' : 'Score') || scale !== 1) return;
  const group = gsm ? 'gsm' : 'boolq';
  const overrides = new Map<string, string>();
  const copies = data.filter(r => r.Source === source);
  for (const [id, name, version, model, score, date] of gsm ? reviewed : boolq) {
    const matches = data.filter(r => r.id === id);
    const r = matches[0];
    if (matches.length !== 1 || r.Source !== source || r['Source link'] !== url + group ||
        r.Name !== name || r['Model version'] !== version || Number(r[column]) !== score ||
        r['Release date'] !== date || r.Shots !== '5' || r.Notes || r.Harness || r.Agent || r.Scaffold ||
        r['Reasoning effort'] || r['Reasoning level'] || r.Reasoning || r['AA model slug'] ||
        copies.filter(p => p.Name === name).length !== 1 ||
        copies.filter(p => p['Model version'] === version).length !== (version === 'Llama-2-70b-hf ' ? 2 : 1) ||
        !models.some(m => m.id === model && m.released === date)) return;
    overrides.set(id, model);
  }
  return overrides;
}

// A refreshed copy must retain every measurement, including its date and source.
// Only the five reviewed identities change. A new collision needs review.
export function retainClassic(previous: EpochRow[], next: EpochRow[]): boolean {
  const byModel = new Map(next.map(r => [r[1], r]));
  if (!next.length || byModel.size !== next.length) return false;
  const seen = new Set<string>();
  return previous.every(r => {
    const replacement = (r[0] === 'gsm8k' ? reviewed : boolq).find(([, , , , value, date, prior]) =>
      prior === r[1] && Math.round(value * 1000) / 10 === r[4] && date === r[5]);
    const id = replacement?.[3] ?? r[1];
    if (seen.has(id)) return false;
    seen.add(id);
    return JSON.stringify(byModel.get(id)) === JSON.stringify(r.with(1, id));
  });
}
