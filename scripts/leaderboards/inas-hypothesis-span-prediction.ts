// Brinner et al., RATIO 2024, Weakly Supervised Claim Localization in Scientific Abstracts, printed page 30, Table 1, INAS F1. Section 5 defines average token F1 at 19 thresholds. Appendix A specifies 141 test examples and PubMedBERT.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://downloads.webis.de/publications/papers/cimiano_2024.pdf';

export default {
  benchmark: 'inas-hypothesis-span-prediction',
  url: 'https://doi.org/10.1007/978-3-031-63536-6_2',
  feed,
  static: 'paper',
  terms: 'The authors publish the original comparison in the RATIO proceedings and the two later evaluations in the ACL Anthology.',
  headline: 'These studies report token F1 for hypothesis evidence in INAS abstracts. Span overlap and discrete F1 at the reference length are separate measures.',
  stats: {
    span: { name: 'Span F1 by intersection over union', unit: 'score', better: 'higher' },
    auc: { name: 'Token precision-recall AUC', unit: 'score', better: 'higher' },
    discrete: { name: 'Discrete token F1 at reference length', unit: 'score', better: 'higher' },
    discreteSpan: { name: 'Discrete span F1 at reference length', unit: 'score', better: 'higher' },
    clf: { name: 'Classification F1', unit: 'score', better: 'higher' },
    suff: { name: 'Sufficiency', unit: 'score', better: 'lower' },
    comp: { name: 'Comprehensiveness', unit: 'score', better: 'higher' },
    perf: { name: 'Combined performance', unit: 'score', better: 'higher' },
  },
  async fetch() {
    // A repeated table heading can occur in an appendix. Check every cell of the
    // reviewed comparison before choosing columns from that study.
    async function comparison(url: string, header: string, length: number, digest: string) {
      const lines = (await pdfText(url)).normalize('NFKC').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
      const candidates = lines.flatMap((s, i) => s === header ? [lines.slice(i, i + length).map(l => l.split(' '))] : []);
      return reviewedTable(candidates, digest);
    }
    const rows: LeaderboardRow[] = [];
    function rationale(matrix: string[][], columns: string[], setting: string, link: string) {
      for (const cells of matrix.slice(1)) {
        const method = cells.slice(0, -columns.length).join(' ');
        if (method === 'Random') continue;
        const values: Record<string, number> = {};
        cells.slice(-columns.length).forEach((s, i) => {
          if (s !== '-') values[columns[i]] = numberIn(s);
        });
        const { score, ...metrics } = values;
        rows.push({ model: 'PubMedBERT + ' + method, setting, link, score, metrics });
      }
    }
    const original = await comparison(feed, 'Method AUC-PR F1 IoU-F1 D-F1 D-IoU-F1', 13, '6365825b0484b04a0f87');
    rationale(original, ['auc', 'score', 'span', 'discrete', 'discreteSpan'], 'RATIO 2024', feed);
    const rtp = await comparison('https://aclanthology.org/2024.emnlp-main.664.pdf',
      'Method Clf-F1 AUC-PR Token-F1 D-Token-F1 IoU-F1 D-IoU-F1 Suff. ↓ Comp.↑ Perf.', 15, '1eab38f685a35cb4a299');
    rationale(rtp, ['clf', 'auc', 'score', 'discrete', 'span', 'discreteSpan', 'suff', 'comp', 'perf'],
      'EMNLP 2024', 'https://aclanthology.org/2024.emnlp-main.664/');
    const ontology = await comparison('https://aclanthology.org/2025.findings-emnlp.1238.pdf',
      'Hypothesis Clf Hypothesis Span Impact Clf Impact Evid. Avg.', 18, 'adb2adc3974dd364c279');
    let group = '';
    for (const cells of ontology.slice(2)) {
      if (cells.length < 8) {
        group = cells.join(' ').replace('Other Domain-Specific Models', '');
        continue;
      }
      const name = cells.slice(0, -8).join(' ');
      const model = group ? 'DeBERTa base + ' + group + ' (' + name + ')' : name;
      // Hypothesis Span is the pair following both classification columns.
      const [, , score, span] = cells.slice(-8).map(numberIn);
      rows.push({
        model, setting: 'Findings of EMNLP 2025', score, metrics: { span }, trials: 3,
        link: 'https://aclanthology.org/2025.findings-emnlp.1238/',
      });
    }
    return checked(rows, 36);
  },
} satisfies Leaderboard;
