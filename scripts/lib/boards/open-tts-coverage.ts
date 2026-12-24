import { openTtsCoverage, openTtsLanguages } from '../../../src/lib/open-tts-coverage.ts';

type Cell = string | number | null;

// Check each voice setting independently. The stored numerator alone cannot
// distinguish a changed selection from the edition originally requested.
export function checkOpenTtsTable(benchmark: string, table: { headers: string[]; data: Cell[][] }) {
  const languages = openTtsLanguages(benchmark);
  const { headers, data } = table;
  const column = (label: string) => {
    const index = headers.indexOf(label);
    if (index < 0 || headers.lastIndexOf(label) !== index) throw new Error('Missing or duplicate Open TTS column ' + label);
    return index;
  };
  if (!languages || headers.filter(h => / (WER|CER)$/.test(h)).length !== languages.length)
    throw new Error('Open TTS language selection changed');
  const positions = languages.map(l => column(l.header));
  const rank = column('Rank'), coverage = column('Coverage');
  if (!data.length || data[0][rank] !== 1) throw new Error('No ranked Open TTS entries');
  let ranked = 0;
  return data.map((row, index) => {
    if (row.length !== headers.length) throw new Error('Open TTS column count changed');
    const metrics: Record<string, number> = { languagesScored: Number(String(row[coverage]).split('/')[0]) };
    for (const [i, pos] of positions.entries()) {
      const value = row[pos];
      if (value === null) continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Invalid Open TTS language result');
      metrics[languages[i].key] = value;
    }
    const c = openTtsCoverage(benchmark, metrics)!;
    if (!c.consistent || row[coverage] !== c.tested + '/' + c.total) throw new Error('Open TTS coverage changed');
    if (c.complete) ranked++;
    if (c.complete ? row[rank] !== ranked || ranked !== index + 1 : row[rank] !== null)
      throw new Error('Open TTS rank disagrees with language coverage');
    return c.tested;
  });
}
