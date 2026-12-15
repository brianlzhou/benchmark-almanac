// VerifyThisBench. Official README, Leaderboards, lines 7–31. The first table reproduces Table 1 of the paper.
// Keep the model version dates as source labels. They are not run dates.
// Join verifier acceptance by the full model label. Table 2 sorts the runs differently.
// A published zero accepted by human reviewers gives zero percent. Use every printed rate exactly as shown.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://raw.githubusercontent.com/VerifyThisBench/VerifyThisBench-Suite/HEAD/README.md";
const id = "verifythisbench";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["VerifyThisBench: Joint Evaluation of Code, Specifications, and Proofs", "human inspection confirmed match the intended task", "out of all 1,078 task × verifier pairs, with refinement.", "Human-verified | Verifier acceptance |", "the verifier accepts within 5 attempts", "Zero-shot  | Refinement |", "1,078 for VerifyThisBench, 580 for VerifyThisBenchXS"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const section = (heading: string) => {
    const cut = text.split('#### '+heading+'\n');
    if (cut.length!==2) throw new Error('VerifyThisBench section missing or repeated');
    const lines=cut[1].split('\n###')[0].split('\n').filter(s=>s.startsWith('|'));
    if (lines.length!==8) throw new Error('VerifyThisBench size changed');
    return lines.slice(2).map((s,j) => {
      const cells=s.trim().slice(1,-1).split('|').map(x=>x.replaceAll('**','').trim());
      if (cells.length!==4 || cells[0]!==String(j+1) || !/^.+ \(\d{4}-\d\d-\d\d\)$/.test(cells[1])) throw new Error('Invalid VerifyThisBench model');
      return cells;
    });
  };
  const pct=(s:string)=>{
    if (!/^\d+\.\d\d%$/.test(s) || Number(s.slice(0,-1))>100) throw new Error('Invalid acceptance rate');
    return Number(s.slice(0,-1));
  };
  const pair=(s:string)=>{
    if (s==='0') return [0,0];
    const matched=s.match(/^(\d+) \((\d+\.\d\d%)\)$/);
    if (!matched) throw new Error('Invalid VerifyThisBench count');
    const n=Number(matched[1]), rate=pct(matched[2]);
    if (n>1078 || Math.abs(100*n/1078-rate)>=.01) throw new Error('VerifyThisBench count mismatch');
    return [n,rate];
  };
  const verifier = new Map<string,number[]>();
  for (const [,model,zero,refinement] of section('VerifyThisBench — Verifier acceptance'))
    verifier.set(model,[pct(zero),pct(refinement)]);
  const rows: LeaderboardRow[] = section('VerifyThisBench — Human-verified (intent-aligned)').map(([,model,human,raw]) => {
    const [verifiedCount,score]=pair(human), [acceptedCount,refinement]=pair(raw);
    const match=verifier.get(model);
    if (!match || match[1]!==refinement || match[0]>refinement || verifiedCount>acceptedCount) throw new Error('Inconsistent VerifyThisBench tables');
    verifier.delete(model);
    return {model,setting:'Refinement, up to 5 attempts',score,metrics:{verifiedCount,acceptedCount,zero:match[0],refinement}};
  });
  if (verifier.size) throw new Error('Unpaired VerifyThisBench rows');
  return checked(rows, 6);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://github.com/VerifyThisBench/VerifyThisBench-Suite#-leaderboards",
  feed,
  terms: "The authors publish the aggregate rates and counts in their public project README. https://github.com/VerifyThisBench/VerifyThisBench-Suite",
  headline: "Human-verified success across all 1,078 task and verifier pairs, with up to five attempts. Verifier acceptance alone does not establish correctness.",
  aliases: {"GPT-5.4 (2026-03-05)": "gpt-5-4", "DeepSeek-V4-Flash (2026-04-24)": "deepseek-v4-flash", "GPT-5.4-mini (2026-03-17)": "gpt-5-4-mini", "Llama-3.3-70B-Instruct (2024-12-06)": "llama-3-3-70b-instruct", "GPT-4o-mini (2024-07-18)": "gpt-4o-mini"},
  stats: {
    verifiedCount: { name: "Human-verified solutions", unit: "count", better: "higher" },
    acceptedCount: { name: "Verifier acceptances after refinement", unit: "count", better: "higher" },
    zero: { name: "Zero-shot verifier acceptance", unit: "%", better: "higher", note: "The verifier accepts the first attempt. It can accept a specification that misses the intended task." },
    refinement: { name: "Verifier acceptance after refinement", unit: "%", better: "higher", note: "The verifier accepts within five attempts with feedback. Human review further checks task intent." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
