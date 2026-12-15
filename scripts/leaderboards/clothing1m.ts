// Clothing1M tests image classification trained on noisy clothing labels and evaluated on a clean test set.
// Table 1 compares AlexNet across five training regimes with Pseudo-Label and Bottom-Up baselines using
// clean test accuracy (%). The unnamed Ours row is skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content_cvpr_2015/papers/Xiao_Learning_From_Massive_2015_CVPR_paper.pdf';

const board: Leaderboard = {
  benchmark: 'clothing1m',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content_cvpr_2015/html/Xiao_Learning_From_Massive_2015_CVPR_paper.html',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2015.',
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Experimental results on the clothing classification dataset.')[0]?.split('\f').at(-1);
    if (!section?.includes('Test Accuracy') || !section.includes('Bottom-Up')) {
      throw new Error('Missing Clothing1M Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*(\d+)\s+(AlexNet|Pseudo-Label\s*\[\d+\]|Bottom-Up\s*\[\d+\]|Ours)\s+(.+?)\s+(random|ImageNet pretrained|ImaegNet pretrained|model #2)\s+(\d+\.\d+)%\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const rawModel = m[2].replace(/\s*\[\d+\]/g, '').trim();
      if (/^ours$/i.test(rawModel)) continue;
      const data = m[3].replace(/\s+/g, ' ').trim();
      const init = m[4].replace('ImaegNet', 'ImageNet').trim();
      rows.push({
        model: rawModel,
        setting: `${data}, ${init}`,
        score: Number(m[5]),
      });
    }
    return checked(rows, 7);
  },
};

export default board;
