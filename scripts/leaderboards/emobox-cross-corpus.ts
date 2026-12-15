// The official cross-corpus page has a stale intra-corpus heading. Its menu, caption,
// twelve directed pairs, repository and paper all identify the cross-corpus task.
// Equation 1 averages all twelve pairs. Preserve the published pair labels.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText, key } from '../lib/util.ts';

const feed = 'https://emo-box.github.io/leaderboard2.html';
const tags = [["I->M","iToM"],["I->R","iToR"],["I->S","iToS"],["M->I","mToI"],["M->R","mToR"],["M->S","mToS"],["R->I","rToI"],["R->M","rToM"],["R->S","rToS"],["S->I","sToI"],["S->M","sToM"],["S->R","sToR"]];
const known = new Set(["Whisper large v3","WavLM large","HuBERT large","WavLM base","data2vec base","HuBERT base","data2vec 2.0 base","data2vec large","wav2vec 2.0 base","data2vec 2.0 large"]);
function requireBoard(valid: unknown): asserts valid {
  if (!valid) throw Error('EmoBox cross-corpus results changed. Check the page and Equation 1 before replacing the scores.');
}
const board: Leaderboard = {
  benchmark: 'emobox-cross-corpus',
  url: feed, feed,
  terms: 'EmoBox publishes aggregate accuracy for each ordered pair of speech corpora on its public cross-corpus leaderboard.',
  headline: 'The authors average accuracy across all 12 ordered pairs of four speech corpora. Each test set has 240 recordings.',
  parts: {"iToM":{"name":"IEMOCAP → MELD","unit":"%","better":"higher","note":"The authors label this pair I->M. The paper and the website give the same accuracy."},"iToR":{"name":"IEMOCAP → RAVDESS","unit":"%","better":"higher","note":"The authors label this pair I->R. The paper and the website give the same accuracy."},"iToS":{"name":"IEMOCAP → SAVEE","unit":"%","better":"higher","note":"The authors label this pair I->S. The paper and the website give the same accuracy."},"mToI":{"name":"MELD → IEMOCAP","unit":"%","better":"higher","note":"The authors label this pair M->I. The paper and the website give the same accuracy."},"mToR":{"name":"MELD → RAVDESS","unit":"%","better":"higher","note":"The authors label this pair M->R. The paper and the website give the same accuracy."},"mToS":{"name":"MELD → SAVEE","unit":"%","better":"higher","note":"The authors label this pair M->S. The paper and the website give the same accuracy."},"rToI":{"name":"RAVDESS → IEMOCAP","unit":"%","better":"higher","note":"The authors label this pair R->I. The paper and the website give the same accuracy."},"rToM":{"name":"RAVDESS → MELD","unit":"%","better":"higher","note":"The authors label this pair R->M. The paper and the website give the same accuracy."},"rToS":{"name":"RAVDESS → SAVEE","unit":"%","better":"higher","note":"The authors label this pair R->S. The paper and the website give the same accuracy."},"sToI":{"name":"SAVEE → IEMOCAP","unit":"%","better":"higher","note":"The authors label this pair S->I. The paper and the website give the same accuracy."},"sToM":{"name":"SAVEE → MELD","unit":"%","better":"higher","note":"The authors label this pair S->M. The paper and the website give the same accuracy."},"sToR":{"name":"SAVEE → RAVDESS","unit":"%","better":"higher","note":"The authors label this pair S->R. The paper and the website give the same accuracy."}},
  async fetch() {
    const page = await fetchText(feed);
    requireBoard(/<title>\s*EmoBox\s*<\/title>/i.test(page));
    requireBoard(/href="leaderboard2\.html">\s*Cross-corpus Benchmark\s*<\/a>/.test(page));
    const body = text(page);
    requireBoard(body.includes('Accuracy (%) with features from different pre-training models for cross-corpus settings.'));
    requireBoard(body.includes('IEMOCAP, MELD, RAVDESS, and SAVEE'));
    requireBoard(page.includes('rows.sort((a, b) => calculateAverage(b) - calculateAverage(a))') &&
      page.includes('for (let i = 2; i < cells.length; i++)') && page.includes('return sum / count;'));
    // HTML permits the end tag of a row to be omitted when another row follows.
    // The publisher currently omits one after wav2vec. Check every row and cell.
    const normalized = page.replace(/(<\/td>)\s*(?=<tr\b)/gi, '$1</tr>');
    const all = tables(normalized);
    requireBoard(all.length === 1 && /<table\b[^>]*\bid="all_table"/.test(page));
    const rows = all[0].map(r => r.map(c => c.text));
    requireBoard((page.match(/<tr\b/gi) ?? []).length === rows.length);
    requireBoard((page.match(/<td\b/gi) ?? []).length === (rows.length-1)*(tags.length+2));
    requireBoard((page.match(/<th\b/gi) ?? []).length === tags.length+2);
    const header = ['Rank', 'Model', ...tags.map(([pair]) => pair)];
    requireBoard(rows.length > known.size && rows[0].length === header.length &&
      rows[0].every((s,i) => s === header[i]));
    const seen = new Set<string>(), baseline = new Set(known);
    const values: LeaderboardRow[] = [];
    for (const row of rows.slice(1)) {
      const model = row[1];
      requireBoard(row.length === header.length && !row[0] && !!model && model.length <= 128);
      const label = key(model);
      requireBoard(!!label && !seen.has(label) && !/^(rank|model|average|avg|human|overall|total|summary|baseline)$/i.test(label));
      seen.add(label);
      baseline.delete(model);
      const metrics: Record<string,number> = {};
      let sum = 0;
      for (let n = 0; n < tags.length; n++) {
        const cell = row[n+2];
        requireBoard(/^(?:0|[1-9]\d?|100)(?:\.\d+)?$/.test(cell));
        const value = Number(cell);
        requireBoard(Number.isFinite(value) && value >= 0 && value <= 100);
        metrics[tags[n][1]] = value;
        sum += value;
      }
      values.push({model, score: sum / tags.length, metrics});
    }
    requireBoard(!baseline.size);
    return values;
  },
};
export default board;
