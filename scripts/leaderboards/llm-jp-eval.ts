// LLM-jp, ANLP 2024, Table 2 (表2). The AVR column gives the overall score. The rightmost STS column is separate.
// Footnote 2 identifies v1.2.0. Section 4 and footnote 17 describe the common four-shot setting and default parameters.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www.anlp.jp/proceedings/annual_meeting/2024/pdf_dir/A8-2.pdf";

const board: Leaderboard = {
  benchmark: "llm-jp-eval",
  url: feed,
  feed,
  static: 'paper',
  terms: "The Association for Natural Language Processing publishes the paper under CC BY 4.0. The importer reads its attributed results table.",
  headline: "Published AVR for llm-jp-eval v1.2.0, using four examples and default parameters. The authors exclude semantic textual similarity from AVR.",
  parts: {
    nli: { name: "Natural language inference" },
    qa: { name: "Question answering" },
    rc: { name: "Reading comprehension" },
    mc: { name: "Multiple choice" },
    el: { name: "Entity linking" },
    fa: { name: "Fundamental analysis" },
    mr: { name: "Mathematical reasoning" },
  },
  stats: {
    sts: { name: "Semantic textual similarity", unit: "score", better: "higher", note: "Correlation score reported separately from AVR." },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pdf = await pdfText(feed);
    if (!pdf.includes('v1.2.0') || !pdf.includes('4-shots') || !/表\s*2\s+llm-jp-eval/.test(pdf)) {
      throw Error('Unrecognized llm-jp evaluation');
    }
    const table = pdf.match(/AVR\s+NLI\s+QA\s+RC\s+MC\s+EL\s+FA\s+MR\s+STS\s*\n([\s\S]+?)り詳細な評価結果/)?.[1];
    if (!table) throw Error('Missing llm-jp AVR results');
    const rows = table.trim().split('\n').filter(s => s.trim()).map(line => {
      const [model, ...values] = line.trim().split(/\s+/);
      if (!model.includes('/') || values.length !== 9 || !values.every(v => /^-?\d\.\d{3}$/.test(v))) {
        throw Error('Changed llm-jp results row');
      }
      const [score,nli,qa,rc,mc,el,fa,mr,sts] = values.map(Number);
      return { model, score, setting: '4-shot', harness: 'llm-jp-eval v1.2.0',
        metrics: { nli, qa, rc, mc, el, fa, mr, sts } };
    });
    if (rows.length !== 11) throw Error('Missing v1.2.0 models');
    return checkedRows(rows, 11, 'llm-jp-eval');
  },
};
export default board;
