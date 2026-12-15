import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://aclanthology.org/2025.acl-long.1528.pdf';
const collections = ['FinReport', 'FinSlides', 'TechReport', 'TechSlides'];
const levels = [0, 1, 2, 3];
const types = ['Text', 'Tables', 'Visual'];
const measures = { ndcg: 'NDCG@5', recall1: 'Recall@1', recall5: 'Recall@5' };
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  mainFinReport: {
    name: 'ColPali on FinReport in Table 2', unit: '%', better: 'higher',
    note: 'Table 2 and Table S6 print 34.5 at level 3. Table S2 prints 36.8, consistent with the average in Table 3.',
  },
};
for (const [key, name] of Object.entries(measures)) {
  for (const collection of collections) {
    for (const level of levels) {
      parts[key + collection + level] = { name: collection, group: `${name}, rephrasing level ${level}` };
    }
  }
}
for (const level of [0, 1, 2]) {
  stats['avg' + level] = { name: `Average NDCG@5 at rephrasing level ${level}`, unit: '%', better: 'higher' };
}
for (const collection of collections) {
  stats['gain' + collection] = {
    name: collection + ' gain in NDCG@5 points', unit: 'score', better: 'higher',
    note: 'Table 2 compares each fine-tuned model to its base model at level 3.',
  };
}
for (const name of types) parts['evidence' + name] = { name, group: 'NDCG@5 by evidence type, original queries' };

function cells(table: string[], label: string, count: number, prose = false): number[] {
  const lines = table.filter(line => line.startsWith(label + ' '));
  if (lines.length !== 1) throw new Error('Missing or duplicate REAL-MM-RAG row ' + label);
  const fields = lines[0].slice(label.length + 1).split(' ');
  if (fields.length < count || (!prose && fields.length !== count)) throw new Error('Unexpected REAL-MM-RAG row length');
  return fields.slice(0, count).map(s => {
    if (!/^[+]?\d+\.\d+$/.test(s) || Number(s) > 100) throw new Error('Unexpected REAL-MM-RAG cell');
    return Number(s);
  });
}

// Read the final ACL paper. Table 2 specifies level 3 as the final benchmark.
// Only Table 3 supplies averages across collections. Its eight rows exclude
// OCR and Tab-only variants, whose collection scores have no published average.
export default {
  benchmark: 'real-mm-rag',
  url: feed + '#page=8',
  feed,
  static: 'paper',
  terms: 'The authors publish these tables in their ACL 2025 paper on the ACL Anthology.',
  headline: 'Table 3 gives the average NDCG@5 across four collections at rephrasing level 3. Rob models trained on rephrased queries. RobTab models also trained on table-heavy data.',
  aliases: { ColQwen: 'colqwen2' }, // Section 5.3, footnote 2 names vidore/colqwen2-v1.0.
  parts,
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const input = Buffer.from(await fetchBytes(feed));
    if (createHash('sha256').update(input).digest('hex') !== '6876cc59861da690da83978d5897a44bbf87bbc1f8a6a8145966002c41bb98ad')
      throw new Error('Changed REAL-MM-RAG ACL paper');
    // As in pdf-text.ts, except we verify this edition before conversion.
    const pages = execFileSync('pdftotext', ['-layout', '-', '-'], {
      input, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 60_000, killSignal: 'SIGKILL',
    }).split('\f').map(page => page.split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean));
    const section = (page: number, start: string, end: string): string[] => {
      const lines = pages[page - 1];
      const a = start ? lines.findIndex(s => s.startsWith(start)) : 0;
      const b = end ? lines.findIndex(s => s.startsWith(end)) : lines.length;
      if (a < 0 || b <= a) throw new Error('Missing REAL-MM-RAG table on page ' + page);
      return lines.slice(a, b);
    };
    const main = section(7, '', 'Table 2:');
    const averages = section(8, 'Rephrasing Levels 0 1 2 3', 'Table 3:');
    const scores = {
      ndcg: section(18, 'Table S2:', 'Table S3:'),
      recall1: section(18, 'Table S3:', ''),
      recall5: section(19, 'Table S4:', 'Table S5:'),
    };
    const evidence = section(19, 'Table S5:', 'Table S6:');
    for (const table of Object.values(scores)) {
      if (!table.includes(collections.join(' ')) || !table.includes('Rephrasing Level' + ' 0 1 2 3'.repeat(4)))
        throw new Error('Changed REAL-MM-RAG columns');
    }
    if (!evidence.includes('Benchmark Text Tables Visual') || averages.length !== 9)
      throw new Error('Unexpected REAL-MM-RAG table layout');
    return ['BM25 (Captioning)', 'BGE-M3 (Captioning)', 'ColPali', 'RobColPali', 'RobTabColPali',
      'ColQwen', 'RobColQwen', 'RobTabColQwen'].map(label => {
      const [avg0, avg1, avg2, score] = cells(averages, label, 4);
      const metrics: Record<string, number> = { avg0, avg1, avg2 };
      for (const [key, table] of Object.entries(scores)) {
        const values = cells(table, label, 16);
        collections.forEach((name, i) => levels.forEach(j => { metrics[key + name + j] = values[i * 4 + j]; }));
      }
      if (label.startsWith('Rob')) {
        const values = cells(main, label, 8, true);
        collections.forEach((name, i) => { metrics['gain' + name] = values[i * 2 + 1]; });
      }
      if (label === 'ColPali') metrics.mainFinReport = cells(main, label, 4, true)[0];
      if (label.startsWith('Col')) {
        const values = cells(evidence, label, 3);
        types.forEach((name, i) => { metrics['evidence' + name] = values[i]; });
      }
      const model = label.replace(' (Captioning)', '');
      return { model, score, metrics, ...(model !== label ? { setting: 'Captioning' } : {}) };
    });
  },
} satisfies Leaderboard;
