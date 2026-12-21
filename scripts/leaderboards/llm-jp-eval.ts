// LLM-jp, ANLP 2024, Table 2 (表2). The AVR column gives the overall score. The rightmost STS column is separate.
// Footnote 2 identifies v1.2.0. Section 4 and footnote 17 describe the common four-shot setting and default parameters.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www.anlp.jp/proceedings/annual_meeting/2024/pdf_dir/A8-2.pdf";

const board: Leaderboard = {
  benchmark: "llm-jp-eval",
  url: feed,
  feed,
  static: 'paper',
  terms: "The Association for Natural Language Processing publishes the paper under CC BY 4.0. The importer checks the paper digest before using the printed results in Table 2.",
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
    // Pin the entire ANLP paper, including the Japanese caption and the
    // four-shot protocol. Table 2 on PDF page 4 has nine printed columns.
    const pdf = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(pdf)).digest('hex') !== 'a4fc10a281722c967ac7ec55d4a2f6cdcea3f653172f543e309f80eb9b191450') {
      throw Error('Review the llm-jp-eval paper and Table 2');
    }
    // Model, AVR, NLI, QA, RC, MC, EL, FA, MR, STS
    const table: [string, number, number, number, number, number, number, number, number, number][] = [
      ['cyberagent/open-calm-1b', 0.148, 0.269, 0.213, 0.222, 0.217, 0.087, 0.023, 0.006, -0.018],
      ['cyberagent/open-calm-3b', 0.204, 0.368, 0.258, 0.418, 0.203, 0.147, 0.029, 0.008, -0.022],
      ['cyberagent/open-calm-7b', 0.224, 0.256, 0.366, 0.564, 0.198, 0.159, 0.015, 0.008, 0.000],
      ['llm-jp/llm-jp-1.3b-v1.0', 0.253, 0.310, 0.304, 0.557, 0.205, 0.304, 0.072, 0.018, 0.000],
      ['llm-jp/llm-jp-13b-v1.0', 0.343, 0.349, 0.468, 0.721, 0.206, 0.340, 0.189, 0.130, -0.049],
      ['meta-llama/Llama-2-7b-hf', 0.351, 0.363, 0.346, 0.750, 0.246, 0.329, 0.118, 0.304, 0.047],
      ['tokyotech-llm/Swallow-7b-hf', 0.415, 0.318, 0.494, 0.806, 0.368, 0.327, 0.214, 0.374, 0.083],
      ['elyza/ELYZA-japanese-Llama-2-7b', 0.433, 0.401, 0.421, 0.791, 0.509, 0.351, 0.097, 0.462, 0.130],
      ['stabilityai/japanese-stablelm-base-beta-7b', 0.439, 0.411, 0.450, 0.820, 0.388, 0.339, 0.206, 0.458, 0.308],
      ['mistralai/Mistral-7B-v0.1', 0.521, 0.404, 0.355, 0.858, 0.747, 0.408, 0.216, 0.656, 0.728],
      ['stabilityai/japanese-stablelm-base-gamma-7b', 0.552, 0.355, 0.501, 0.880, 0.831, 0.411, 0.253, 0.634, 0.488],
    ];
    const rows = table.map(([model, score, nli, qa, rc, mc, el, fa, mr, sts]) => ({
      model, score, setting: '4-shot', harness: 'llm-jp-eval v1.2.0', metrics: { nli, qa, rc, mc, el, fa, mr, sts },
    }));
    if (rows.length !== 11) throw Error('Missing v1.2.0 models');
    return checkedRows(rows, 11, 'llm-jp-eval');
  },
};
export default board;
