import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { gradioTables, modelText, numeric } from './west-flagships.ts';
import { fetchJson } from '../util.ts';
export const fairchemFeed = 'https://facebook-fairchem-leaderboard.hf.space/config';
export async function fairchemRows(benchmark: 'oc20' | 'omol25'): Promise<LeaderboardRow[]> {
  const tables = gradioTables(await fetchJson(fairchemFeed));
  const table = tables.find(t => benchmark === 'oc20'
    ? t.path.includes('Average') && t.headers.includes('Total Energy Model') && !t.headers.includes('Forces MAE [meV/Å]')
    : t.path.includes('Test') && t.path.includes('All'));
  if (!table) throw new Error(`Missing ${benchmark} test table`);
  const at = (r: unknown[], key: string) => r[table.headers.indexOf(key)];
  const rows = table.data.map(r => {
    const model = modelText(at(r, 'Model'));
    if (!model) throw new Error('Empty FAIRChem model');
    const metrics: Record<string, number> = {};
    if (benchmark === 'omol25') metrics.forces = numeric(at(r, 'Forces MAE [meV/Å]'));
    for (const split of benchmark === 'oc20' ? ['ID', 'OOD-Ads', 'OOD-Cat', 'OOD-Both'] : ['Biomolecules', 'Electrolytes', 'Metal Complexes', 'Neutral Organics']) {
      const other = tables.find(t => t.path.includes(split) && (benchmark === 'oc20'
        ? t.headers.includes('Total Energy Model') && !t.headers.includes('Forces MAE [meV/Å]')
        : t.path.includes('Test')));
      const same = other?.data.find(p => modelText(p[other.headers.indexOf('Model')]) === model && p[other.headers.indexOf('Training Set')] === at(r, 'Training Set') &&
        (benchmark !== 'oc20' || p[other.headers.indexOf('Total Energy Model')] === at(r, 'Total Energy Model')));
      if (same && other) metrics[split.toLowerCase().replace(/[^a-z]+/g, '_')] = numeric(same[other.headers.indexOf('Energy MAE [meV]')]);
    }
    return { model, score: numeric(at(r, 'Energy MAE [meV]')), submitter: String(at(r, 'Organization')),
      setting: `${String(at(r, 'Training Set'))}, ${at(r, 'Energy Conserving') ? 'conservative' : 'direct'}${benchmark === 'oc20' ? `, ${at(r, 'Total Energy Model') ? 'total' : 'adsorption'} energy` : ''}`,
      date: String(at(r, 'Submission date')), metrics };
  });
  if (!rows.length) throw new Error(`Empty ${benchmark} test table`);
  return rows;
}
