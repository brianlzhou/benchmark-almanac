// Plant Taxonomy Meets Plant Counting. Tables 2 to 4, pp. 7 and 8, and the authors’ updated Benchmark Results in the TPC-268 README.
// The updated README supersedes the three-shot entries of Table 2 and the LOCA transfer entry of Table 3.
// Page 6 identifies the one-shot spread as the standard deviation for random exemplar selection.
// Keep only FSC-147 to TPC-268 transfer. Table 4 adds two text prompts to CountGD.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { fetchText } from '../lib/util.ts';

const updatesUrl = "https://raw.githubusercontent.com/tiny-smart/TPC-268/HEAD/README.md";
const pdf = "https://openaccess.thecvf.com/content/CVPR2026/papers/Xu_Plant_Taxonomy_Meets_Plant_Counting_A_Fine-Grained_Taxonomic_Dataset_for_CVPR_2026_paper.pdf";
const id = "plant-taxonomy-counting";

export function parsePaper(text: string, readme: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p7 = table(7, ["Table 2. Comparison with the state-of-the-art CAC approaches", "Val Test Method Venue & Year Backbone Shot", "MAE↓ RMSE↓ R2 ↑ MAE↓ RMSE↓ R2 ↑", "Table 3. Results of cross-dataset transfer.", "FSC–147→TPC–268"]);
  const p8 = table(8, ["Table 4. Performance of CountGD on the TPC–268 test set", "Target Specification MAE↓ RMSE↓ R2 ↑"]);
  const revisions = readme.split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' '));
  for (const key of ["## Benchmark Results", "The following table reports updated 3-shot counting results on TPC-268.", "For other experimental results, please refer to the main paper.", "| Method | Backbone | Val MAE | Val RMSE | Val $R^2$ | Test MAE | Test RMSE | Test $R^2$ |", "the updated LOCA result for **FSC-147 → TPC-268** (3-shot, Test) is", "(MAE / RMSE / $R^2$)."]) if (!revisions.join(' ').includes(key)) throw new Error('TPC-268 update changed: '+key);
  const start = revisions.findIndex(s => s.startsWith('| Method | Backbone | Val MAE |'));
  const updates = new Map<string,number[]>();
  for (const text of revisions.slice(start+2, start+13)) {
    const [model,backbone,...numbers] = text.replace(/^\||\|$/g, '').split('|').map(s => s.trim().replace(/\*\*/g,''));
    if (numbers.length!==6 || numbers.some(n => !/^-?\d+\.\d{2}$/.test(n))) throw new Error('Invalid TPC-268 update row');
    updates.set(model+' '+backbone, numbers.map(Number));
  }
  const updatedTransfer = revisions.find(s => s.includes('the updated LOCA result'))?.match(/is \*\*(\d+\.\d+) \/ (\d+\.\d+) \/ (-?\d+\.\d+)\*\* \(MAE \/ RMSE \/ /);
  if (updates.size!==11 || !updatedTransfer) throw new Error('Incomplete TPC-268 update');
  const rows: LeaderboardRow[] = [];
  const spread = ['valMaeStd', 'valRmseStd', 'valR2Std', 'std', 'rmseStd', 'r2Std'];
  for (const line of p7) {
    const row = line.match(/^(\S+) \[\d+\] \S+’\d{2} (\S+) ([13]) (.+)$/);
    if (!row) continue;
    const [, model, backbone, shots, data] = row;
    const cells = data.replace(/\s*±\s*/g, '±').split(' ').map(v => v.split('±').map(Number));
    if (cells.length !== 6 || cells.some(c => c.length !== (shots === '1' ? 2 : 1) || !c.every(Number.isFinite))) {
      throw new Error('TPC-268 score or uncertainty columns changed');
    }
    const key = model+' '+backbone;
    const run = shots==='3' ? updates.get(key) : cells.map(c => c[0]);
    if (!run) throw new Error('TPC-268 update does not match paper: '+key);
    if (shots==='3') updates.delete(key);
    const [valMae, valRmse, valR2, score, rmse, r2] = run;
    const metrics: Record<string, number> = { valMae, valRmse, valR2, rmse, r2 };
    if (shots === '1') spread.forEach((key, j) => { metrics[key] = cells[j][1]; });
    rows.push({ model, setting: shots + '-shot, ' + backbone, score, metrics });
  }
  if (updates.size) throw new Error('Unmatched TPC-268 update');
  for (const line of p7) {
    const transfer = line.match(/^(CountTR|CACViT|LOCA) \[\d+\] (?:-?\d+\.\d+ ){3}(\d+\.\d+) \(\+\d+%\) (\d+\.\d+) (-?\d+\.\d+) /);
    if (transfer) {
      const model = transfer[1];
      const [score, rmse, r2] = (model==='LOCA' ? updatedTransfer.slice(1) : transfer.slice(2)).map(Number);
      rows.push({ model, setting: 'Transfer from FSC-147', score, metrics: { rmse, r2 } });
    }
  }
  for (const line of p8) {
    const prompt = line.match(/^(\+ species name|\+ full taxonomy) (\d+\.\d+) (\d+\.\d+) (\d+\.\d+)$/);
    if (prompt) {
      const [, label, mae, rmse, r2] = prompt;
      rows.push({ model: 'CountGD', setting: '3-shot, Swin-B ' + label, score: Number(mae), metrics: { rmse: Number(rmse), r2: Number(r2) } });
    }
  }
  if (rows.length !== 23) throw new Error(`${id}: expected 23 model rows`);
  return checked(rows, 23);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=7',
  feed: pdf,
  terms: "Public results from the authors' paper, Tables 2 to 4, pp. 7 and 8, and the authors’ updated Benchmark Results in the TPC-268 README. See the source for terms and attribution. https://openaccess.thecvf.com/content/CVPR2026/html/Xu_Plant_Taxonomy_Meets_Plant_Counting_A_Fine-Grained_Taxonomic_Dataset_for_CVPR_2026_paper.html",
  headline: "Mean absolute counting error on the TPC-268 test set. The authors updated three-shot results and LOCA transfer in their repository. Lower is better.",
  parts: {
    valMae: { name: "Validation MAE", unit: "score", better: "lower" },
    valRmse: { name: "Validation RMSE", unit: "score", better: "lower" },
    valR2: { name: "Validation R²", unit: "score", better: "higher" },
  },
  stats: {
    rmse: { name: "Test RMSE", unit: "score", better: "lower" },
    r2: { name: "Test R²", unit: "score", better: "higher" },
    valMaeStd: { name: "Validation MAE standard deviation", unit: "score" },
    valRmseStd: { name: "Validation RMSE standard deviation", unit: "score" },
    valR2Std: { name: "Validation R² standard deviation", unit: "score" },
    std: { name: "Test MAE standard deviation", unit: "score" },
    rmseStd: { name: "Test RMSE standard deviation", unit: "score" },
    r2Std: { name: "Test R² standard deviation", unit: "score" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf), await fetchText(updatesUrl));
  },
} satisfies Leaderboard;
