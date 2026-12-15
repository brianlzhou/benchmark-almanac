// The project page accepts submissions. Its Specialty Analysis puts Overall in
// the model anchor's href and all fifteen specialties in cells. Check the
// matching Overall column in Capacity Analysis before reading the specialties.
import type { Leaderboard } from './types.ts';
import type { Cell } from '../lib/html.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal } from '../lib/boards/official-table-columns.ts';

const url = 'https://asclepius-med.github.io/leaderboard.html';
const specialty = {
  Card: 'Cardiology', Derm: 'Dermatology', Endo: 'Endocrinology', Gastro: 'Gastroenterology',
  GenSurg: 'General surgery', Hem: 'Hematology', Immun: 'Immunology', Neurol: 'Neurology',
  ObsGyn: 'Obstetrics and gynecology', Ophth: 'Ophthalmology', Orth: 'Orthopedics', Oto: 'Otolaryngology',
  Path: 'Pathology', Pulm: 'Pulmonology', Urol: 'Urology',
};
const capacity = {
  Anato: 'Anatomical perception', Attr: 'Attribute perception', SpaQua: 'Spatial and quantitative perception',
  DisIde: 'Disease identification', Stag: 'Staging assessment', Prog: 'Prognosis', Treat: 'Treatment planning',
};
const percent = (value: string) => Number((100 * decimal(value, 1)).toFixed(8));

function panel(header: Cell[][], rows: Cell[][], keys: string[], hasOverall: boolean) {
  const expected = ['', 'Method', 'Overall', ...keys];
  if (header.length !== 1 || header[0].map(c => c.text).join('|') !== expected.join('|')) {
    throw new Error('Asclepius: unexpected columns');
  }
  const runs = new Map<string, { score: number; metrics: Record<string, number> }>();
  for (const r of rows) {
    if (r.every(c => !c.text)) continue;
    if (r.length !== keys.length + (hasOverall ? 3 : 2) || !/^\d+$/.test(r[0].text)) {
      throw new Error('Asclepius: misaligned run');
    }
    const link = /<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/s.exec(r[1].html);
    if (!link) throw new Error('Asclepius: missing method');
    const model = text(link[2]).replace(/\s*[🥇🥈🥉]$/u, '').trim();
    if (!model || runs.has(model)) throw new Error('Asclepius: duplicate or empty method');
    const score = percent(hasOverall ? r[2].text : link[1]);
    const metrics: Record<string, number> = {};
    keys.forEach((key, i) => {
      const value = r[(hasOverall ? 3 : 2) + i].text;
      if (key === 'Rep') {
        if (value !== 'N.A.') metrics.reportRougeL = decimal(value, 1);
      } else metrics[key] = percent(value);
    });
    runs.set(model, { score, metrics });
  }
  return runs;
}

const board: Leaderboard = {
  benchmark: 'asclepius', url, feed: url,
  terms: 'The project publishes aggregate results and accepts new submissions. No access to individual test answers is required.',
  headline: 'Overall accuracy on the project leaderboard. The authors report ROUGE-L for report generation separately. ACL 2025 Table 3 gives a different average across seven task types.',
  // The paper identifies the original GPT-4V (OpenAI, 2023). The Gemini version is unspecified.
  aliases: { 'GPT-4v': 'gpt-4v' },
  parts: { ...specialty, ...capacity },
  stats: { reportRougeL: { name: 'Report generation · ROUGE-L', unit: 'score', better: 'higher', note: 'On the authors’ 0 to 1 scale.' } },
  async fetch() {
    const data = tables(await fetchText(url));
    if (data.length !== 4) throw new Error('Asclepius: expected two table headers and two bodies');
    const specialties = panel(data[0], data[1], Object.keys(specialty), false);
    const tasks = panel(data[2], data[3], [...Object.keys(capacity), 'Rep'], true);
    if (specialties.size !== tasks.size) throw new Error('Asclepius: inconsistent panel sizes');
    return checkedRows([...tasks].map(([name, { score, metrics }]) => {
      const other = specialties.get(name);
      if (!other || other.score !== score) throw new Error('Asclepius: specialty and capacity totals disagree');
      const model = name === 'Gemini' ? 'Gemini (snapshot unspecified)'
        : name === 'GPT-4v' ? name : guardFrontierSnapshot(name);
      return { model, score, metrics: { ...metrics, ...other.metrics } };
    }), 6, 'Asclepius');
  },
};
export default board;
