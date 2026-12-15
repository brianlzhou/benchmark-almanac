// TaR-ViR. Table 3, p. 7 and Section 4.3, p. 6.
// Section 4.3 defines NDCG@5 and NDCG@10 for graded ranking quality. Table 3 reports six measures for each retriever.
// Use the larger ranking cutoff as the headline. The paper supplies no composite score.
// The two VLM2Vec runs share a printed model name. Keep their different parameter counts in the settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.iclr.cc/paper_files/paper/2026/file/7422317f84e8c83e4c1ad2ff87e1e88e-Paper-Conference.pdf";
const id = "tar-vir";

export function parsePaper(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p7 = table(7, ["Table 3: Performance comparison of retrievers under different input modalities.", "Models Backbones # Params", "R@10 R@50 N@5 N@10 M@5 M@10", "Title (Text) + Content (OCR Text)", "Title (Text) + Content (Image)", "Content (Image)"]);
  const p6 = table(6, ["Recall@50 to measure the coverage", "we adopt NDCG@5 and NDCG@10 to evaluate the graded relevance", "MRR@5 and MRR@10 as supplementary metrics", "all models were trained for 20 epochs", "fixed batch size of 144"]);
  const columns = 'R@10 R@50 N@5 N@10 M@5 M@10';
  const sections = ['Title (Text) + Content (OCR Text)', 'Title (Text) + Content (Image)', 'Content (Image)'];
  const counts = [5,7,2];
  const rows: LeaderboardRow[] = [];
  let cursor=p7.indexOf(columns)+1;
  for (const [section,mode] of sections.entries()) {
    if (p7[cursor++]!==mode) throw new Error('TaR-ViR input grouping changed');
    for(let j=0;j<counts[section];j++) {
      const source=p7[cursor++];
      const result=source.match(/^(\S+?)\s*\([^)]+,\s*\d{4}[a-z]?\) (\S+) (–|\d+(?:\.\d+)?[MB]) (.+)$/);
      if(!result)throw new Error('Invalid TaR-ViR metadata: '+source);
      const [,model,backbone,size,raw]=result;
      const numbers=raw.split(' ');
      if(numbers.length!==6 || numbers.some(s=>!/^\d+\.\d{2}$/.test(s)||Number(s)>100))throw new Error('Invalid TaR-ViR measurement');
      const [r10,r50,n5,score,m5,m10] = numbers.map(Number);
      if (r10>r50 || m5>m10) throw new Error('Inconsistent retrieval cutoffs');
      if ((size==='–')!==(backbone==='–')) throw new Error('Incomplete retriever metadata');
      const params=size==='–' ? undefined : Number(size.slice(0,-1))/(size.endsWith('M')?1000:1);
      const setting=params ? mode+', '+backbone+', '+size : mode;
      rows.push({model,setting,params,score,metrics:{r10,r50,n5,m5,m10}});
    }
  }
  if (rows.length !== 14) throw new Error(`${id}: expected 14 model rows`);
  return checked(rows, 14);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=7',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 3, p. 7 and Section 4.3, p. 6. See the source for terms and attribution. https://openreview.net/forum?id=4QPgqdQmYn",
  headline: "NDCG@10 measures ranking quality for all test queries on the paper’s 0–100 scale. The settings distinguish input format, backbone and parameter count.",
  stats: {
    r10: { name: "Recall@10", unit: "score", better: "higher" },
    r50: { name: "Recall@50", unit: "score", better: "higher" },
    n5: { name: "NDCG@5", unit: "score", better: "higher" },
    m5: { name: "MRR@5", unit: "score", better: "higher" },
    m10: { name: "MRR@10", unit: "score", better: "higher" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
