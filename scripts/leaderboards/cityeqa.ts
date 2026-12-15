// CityEQA tests embodied question answering in simulated urban blocks on 200 CityEQA-EC tasks.
// Table 2 reports Question Answering Accuracy (QAA, 1 to 5 LLM-judge score, higher is better)
// along with Navigation Error in meters (NE, lower is better) and Mean Time Steps (MTS, lower is
// better) across Blind, Socratic (VLM captioner plus LLM), VQA (oracle observation image), and
// Exploring agents (RE, FBE, and the authors' PMA scaffold). Human rows (H-VQA, H-EQA) are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked, uncertain } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-main.630.pdf';

const board: Leaderboard = {
  benchmark: 'cityeqa',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.630/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.emnlp-main.630/.',
  harnesses: 'system',
  stats: {
    ne: { name: 'Navigation error', unit: 'score', better: 'lower', note: 'Mean final distance in meters to the target object.' },
    steps: { name: 'Mean time steps', unit: 'count', better: 'lower' },
  },
  aliases: {
    'LLaMA-v3.1-8b': 'llama-3-1-8b',
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 2: Performance of baselines and the proposed')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /QAA \(1-5\)/.test(l));
    if (hi < 0) throw new Error('CityEQA Table 2 missing');
    // Left column of Table 2 sits before Table 3 on the same page
    const splitCol = lines[hi].indexOf('QAA (1-5)', lines[hi].indexOf('QAA (1-5)') + 1);
    const cut = splitCol > 0 ? splitCol - 25 : 70;
    const rows: LeaderboardRow[] = [];
    let group = '';
    for (const rawLine of lines.slice(hi + 1)) {
      const line = rawLine.slice(0, cut).trim();
      if (!line) continue;
      if (/^Blind Agents$/i.test(line)) { group = 'Blind'; continue; }
      if (/^Socratic Agents/i.test(line)) { group = 'Socratic'; continue; }
      if (/^VQA Agents$/i.test(line)) { group = 'VQA'; continue; }
      if (/^Exploring Agents$/i.test(line)) { group = 'Exploring'; continue; }
      if (/^Human Agents$/i.test(line)) { group = 'Human'; continue; }
      const m = line.match(/^(.+?)\s+(\d+\.\d+)±(\d+\.\d+)\s+(-|\d+\.\d+±\d+\.\d+)\s+(-|\d+\.\d+±\d+\.\d+)$/);
      if (!m) continue;
      const name = m[1].trim();
      if (/^H-(?:VQA|EQA)$/i.test(name)) continue;
      const score = Number(m[2]);
      const std = Number(m[3]);
      const metrics: Record<string, number> = { std };
      if (m[4] !== '-') metrics.ne = Number(m[4].split('±')[0]);
      if (m[5] !== '-') metrics.steps = Number(m[5].split('±')[0]);
      if (name === 'PMA (ours)') {
        rows.push({
          model: 'GPT-4o / GPT-4',
          models: [uncertain('GPT-4o'), uncertain('GPT-4')],
          harness: 'PMA',
          setting: 'Zero-shot (200 tasks)',
          score,
          metrics,
        });
      } else if (group === 'Exploring') {
        rows.push({
          model: 'GPT-4o',
          harness: name,
          setting: 'Zero-shot (200 tasks)',
          score,
          metrics,
        });
      } else if (group === 'Socratic') {
        const [vlm, llm] = name.split('/');
        const cleanLlm = llm === 'Qwen-2.5' ? 'Qwen-2.5 (size unspecified)' : uncertain(llm);
        rows.push({
          model: `${uncertain(vlm)} / ${cleanLlm}`,
          models: [uncertain(vlm), cleanLlm],
          setting: 'Socratic agent (zero-shot, 200 tasks)',
          score,
          metrics,
        });
      } else if (group === 'VQA') {
        const model = name === 'Qwen-2.5' ? 'Qwen-2.5 VLM (size unspecified)' : name;
        rows.push({
          model,
          setting: 'VQA with oracle image (zero-shot, 200 tasks)',
          score,
          metrics,
        });
      } else if (group === 'Blind') {
        const model = name === 'Qwen-2.5' ? 'Qwen-2.5 (size unspecified)' : name;
        rows.push({
          model,
          setting: 'Blind text-only (zero-shot, 200 tasks)',
          score,
          metrics,
        });
      }
    }
    return checked(rows, 14);
  },
};

export default board;
