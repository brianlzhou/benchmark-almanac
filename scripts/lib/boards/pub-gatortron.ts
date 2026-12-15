// JAMIA Table 2 places two unrelated tasks side by side. CMU spans two different
// medication models, and thus appears twice in a span-expanded grid.
import { tables, text } from '../html.ts';
import { grid } from './arxiv-span-tables.ts';
import { fetchText } from '../util.ts';

export const gatorPaper = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11339507/';
export const gatorTerms = 'Oxford University Press published the JAMIA article. The article copyright notice and PubMed Central terms apply.';

export async function gatorTable(task: 'umn' | 'n2c2'): Promise<string[][]> {
  const body = await fetchText(gatorPaper);
  const area = body.split('id="ocae078-T2"')[1]?.split('</section>')[0];
  if (!area) throw new Error('Missing JAMIA Table 2');
  const sections = tables(area);
  if (sections.length !== 5) throw new Error('Changed JAMIA comparison table');
  const umn = task === 'umn';
  const gridRows = grid(sections[umn ? 3 : 4]);
  const [title, dataset, columns, ...rows] = gridRows.map(r => umn ? r.slice(0, 4) : r.slice(5, 7));
  if (umn) {
    if (title[0] !== '4. Clinical abbreviation disambiguation' || dataset[1] !== 'UMN abbreviation' ||
        columns.join('|') !== 'Model|Precision|Recall|F1' || rows.length !== 6 ||
        !text(body).includes('75 unique abbreviations, and 351 senses')) throw new Error('Changed UMN evaluation');
  } else {
    if (title[0] !== '7. Progress note understanding' || dataset[1] !== '2022 n2c2' ||
        columns.join('|') !== 'Model|F1' || rows.length !== 7 || !rows[0][0].startsWith('CMU (best in challenge)') ||
        rows[0].join('|') !== rows[1].join('|')) throw new Error('Changed n2c2 Track 3 results');
    rows.shift();
  }
  return rows.map(([name, ...values]) => [name.replace(/(?: \(best in challenge\))? \d+$/, ''), ...values]);
}
