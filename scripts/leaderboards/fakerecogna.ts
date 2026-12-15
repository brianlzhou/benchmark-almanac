// Guedes et al., PROPOR 2026, §3.3 and Table 3. Each unseen target corpus is evaluated
// in full. The diagonal is a separate 5% test partition. Table 4 pools multiple corpora.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.propor-1.71.pdf';
const board: Leaderboard = {
  benchmark: 'fakerecogna', static: 'paper', url: 'https://aclanthology.org/2026.propor-1.71/', feed,
  terms: 'The ACL Anthology hosts Guedes et al., PROPOR 2026. The proceedings publication terms apply.',
  headline: 'Guedes et al. report accuracy on all 11,902 FakeRecogna articles after fine-tuning on each other corpus. Inputs concatenate title and article.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const body = await pdfText(feed);
    const header = /Acurácia\s+Precision\s+Recall\s+F1-Score\s+Base de Treino\s+Base de Teste(?:\s+BTb\s+mB){4}/;
    const table = body.split(header)[1]?.split('Tabela 3: Métricas gerais para toda a base.');
    if (table?.length !== 2 || !body.includes('mB: mBERT, BTb: BERTimbau') || !body.includes('11.902') ||
        !body.includes('a integralidade dos dados das bases destino')) throw new Error('FakeRecogna protocol or headers changed');
    const entries = table[0].trim().split(/\n+/);
    if (entries.length !== 16) throw new Error('Missing Table 3 rows');
    const corpora = ['Fake.br', 'Fakepedia', 'FakeRecogna', 'FakeTrueBR'];
    const rows: LeaderboardRow[] = [];
    for (const [i, line] of entries.entries()) {
      const train = corpora[Math.floor(i / 4)];
      const cells = line.trim().split(/\s+/);
      if ((i % 4 === 0 && cells.shift() !== train) || cells.shift() !== corpora[i % 4] ||
          cells.length !== 8 || cells.some(c => !/^(0\.\d\d|1\.00)$/.test(c))) throw new Error('Changed FakeRecogna results');
      if (i % 4 !== 2 || train === 'FakeRecogna') continue;
      const values = cells.map(c => Number(c.replace('.', '')));
      for (const [j, model] of ['neuralmind/bert-large-portuguese-cased', 'bert-base-multilingual-cased'].entries()) {
        rows.push({ model, score: values[j], setting: 'Fine-tuned on ' + train,
          metrics: { precision: values[2 + j], recall: values[4 + j], f1: values[6 + j] } });
      }
    }
    return checked(rows, 6);
  },
};
export default board;
