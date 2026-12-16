// Run with node scripts/refresh-picovoice.ts. The command prints a candidate for review.
// Only the 27 current README tables are refreshed. Historical tables keep their source and date.
import { readFileSync } from 'node:fs';
import { dataPath, fetchJson, fetchText, readJson, today } from './lib/util.ts';
import { parsePicovoice, picovoiceId, picovoiceRepo } from './lib/boards/picovoice.ts';
import { checkMeasureTables, type MeasureTables } from '../src/lib/measure-tables.ts';

const api = 'https://api.github.com/repos/' + picovoiceRepo;
const options = { redirect: 'error' } as const;
const path = dataPath('measure-tables.json');
const input = readFileSync(path, 'utf8');
const previous = (JSON.parse(input) as MeasureTables)[picovoiceId];
const live = previous.filter((t) => t.source.includes('/README.md#') && !t.key.startsWith('historical-'));
const old = live[0]?.source.match(/\/blob\/([a-f0-9]{40})\/README\.md#/)?.[1];
if (!old || live.length !== 27 || live.some((t) => !t.source.startsWith('https://github.com/' + picovoiceRepo + '/blob/' + old + '/README.md#')))
  throw new Error('Expected the 27 reviewed Picovoice tables at one revision');
type Revision = { sha: string; commit: { committer: { date: string } } };
const history = await fetchJson<Revision[]>(api + '/commits?path=README.md&per_page=1', options);
const rev = history?.[0];
const timestamp = rev?.commit?.committer?.date;
const when = Date.parse(timestamp);
if (!Array.isArray(history) || history.length !== 1 || !/^[a-f0-9]{40}$/.test(rev?.sha) ||
    !Number.isFinite(when) || new Date(when).toISOString().replace('.000Z', 'Z') !== timestamp || when > Date.now() ||
    live.some((t) => t.retrieved > today())) throw new Error('Invalid Picovoice revision');
const current = rev.sha;
const raw = (sha: string, file: string) => fetchText('https://raw.githubusercontent.com/' + picovoiceRepo + '/' + sha + '/' + file, options);
const markdown = await raw(current, 'README.md');
if (current !== old) {
  const comparison = await fetchJson<{ status: string; merge_base_commit: { sha: string } }>(api + '/compare/' + old + '...' + current, options);
  if (comparison.status !== 'ahead' || comparison.merge_base_commit?.sha !== old) throw new Error('Review Picovoice history');
  // A change to a definition, model variant or test setup needs a fresh review.
  const scope = (doc: string) => doc.split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('|')).join('\n');
  if (scope(markdown) !== scope(await raw(old, 'README.md')) ||
      await raw(old, 'engine.py') !== await raw(current, 'engine.py')) throw new Error('Review Picovoice protocol or engine changes');
}
const parsed = parsePicovoice(markdown, current, today());
const candidate = previous.map((t) => {
  if (!live.includes(t)) return t;
  const next = parsed.find((table) => table.key === t.key);
  if (!next || JSON.stringify(t.columns) !== JSON.stringify(next.columns) ||
      t.rows.some((r) => !next.rows.some((v) => v.label === r.label && v.model === r.model && v.setting === r.setting)))
    throw new Error('Review a missing or changed Picovoice table, column or engine in ' + t.key);
  if (old === current) {
    if (JSON.stringify({ ...next, retrieved: t.retrieved }) !== JSON.stringify(t)) throw new Error('Pinned Picovoice table differs from source');
    return t;
  }
  return next;
});
const result = { [picovoiceId]: candidate };
const ids = (file: string) => new Set(readJson<{ id: string }[]>(dataPath(file)).map((x) => x.id));
checkMeasureTables(result, ids('benchmarks.json'), ids('models.json'));
if (input !== readFileSync(path, 'utf8')) throw new Error('Measure tables changed during the refresh');
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
