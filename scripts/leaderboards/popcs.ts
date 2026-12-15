// The public Qwen3-ASR model card lists Popcs under Singing, before Songs with BGM.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore } from '../lib/boards/project-score-columns.ts';

const feed = 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B';
const board: Leaderboard = {
  benchmark: 'popcs', host: 'Qwen', static: 'paper',
  url: feed + '#evaluation', feed,
  terms: 'Qwen publishes these results in the Evaluation section of its public Qwen3-ASR-1.7B model card.',
  headline: 'Qwen reports word error rate on Popcs as a percentage. Lower is better.',
  async fetch() {
    const html = await fetchText(feed);
    const section = html.split('<summary>Singing Voice &amp; Song Transcription (WER ↓)</summary>');
    const protocol = section[0].split('id="evaluation"')[1]?.split('</p>')[0];
    if (section.length !== 2 || !protocol?.includes('dtype=torch.bfloat16') ||
        !protocol.includes('max_new_tokens=1024') || !protocol.includes('using vLLM') ||
        !protocol.includes('Greedy search was used for all decoding, and none of the tests specified a language parameter'))
      throw new Error('Qwen singing transcription protocol changed');
    const data = tables(section[1].split('</details>')[0]);
    if (data.length !== 1) throw new Error('Missing Qwen singing comparison');
    const [header, ...body] = data[0];
    const start = body.findIndex(r => r[0]?.text === 'Singing');
    const end = body.findIndex(r => r[0]?.text === 'Songs with BGM');
    const found = body.filter(r => r[0]?.text === 'Popcs');
    if (start < 0 || end <= start || found.length !== 1 || !body.slice(start + 1, end).includes(found[0]) ||
        header[0]?.text || header.length !== found[0].length)
      throw new Error('Missing or ambiguous Popcs row');
    const rows = header.slice(1).map((cell, j) => {
      const name = text(cell.html.replace(/<br\s*\/?>/gi, ''));
      const model = name === 'GPT-4o-Transcribe' ? name + ' (snapshot unspecified)' : guardFrontierSnapshot(name);
      return {
        model, score: readScore(found[0][j + 1].text, Infinity),
        setting: 'vLLM, greedy decoding, BF16, up to 1,024 new tokens, no language specified',
      };
    });
    return checkedRows(rows, 6, 'Popcs');
  },
};
export default board;
