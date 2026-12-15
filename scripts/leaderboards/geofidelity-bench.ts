// GeoFidelity-Bench. Authors’ project page, section 6.5, Table 10, and section 6.2, Tables 5 and 6.
// The catalog defines this benchmark by block retrieval. Multiply the reported fractions by 100.
// Join the L0 and L2 cosine similarities by exact generator name. The L1 value must match in both tables.
// Exclude the summary and the three real-image reference rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = "https://tantansir.github.io/geofidelity-bench-release/";
const id = "geofidelity-bench";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"board-table\"", "§6.5 · Table 10", "top-1 retrieval, L1 prompts", "L1 leaderboard with real-image anchors", "data-key=\"ret\" data-dir=\"desc\""]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const data = tables(text).map(t => t.map(r => r.map(c => c.text)));
  const board = data.find(t => t[1]?.[0] === 'Generators · L1 named-block prompts');
  const prompts = data.find(t => t[0]?.join('|') === 'Model|L0|L1|L2');
  if (!board || board[0].join('|').replace(' ▾','') !== 'Model|CosSim ↑|DCSF ↓|MMD ↓|GAAS ↓|Retrieval ↑' ||
      board[8]?.[0] !== 'Six-model mean' || board[9]?.[0] !== 'Real-image anchors' || prompts?.length !== 7) {
    throw new Error('Changed GeoFidelity-Bench tables');
  }
  const byModel = new Map(prompts.slice(1).map(([model,...v]) => [model,v]));
  const rows = board.slice(2,8).map(([name,...v]) => {
    const model = name.replace(/^\d+ /,'');
    const p = byModel.get(model);
    if (v.length !== 5 || p?.length !== 3 || p[1] !== v[0] || ![...v,...p].every(s => /^0\.\d{3}$/.test(s))) throw new Error('Invalid GeoFidelity run for ' + model);
    const [cos,dcsf,mmd,gaas,retrieval] = v.map(Number);
    const metrics = { cos,dcsf,mmd,gaas,cityCos:Number(p[0]),gpsCos:Number(p[2]) };
    return { model, setting: 'L1 named-block prompts', score: Math.round(1000 * retrieval)/10, metrics };
  });
  return checked(rows, 6);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://tantansir.github.io/geofidelity-bench-release/#board-table",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2026/poster/139512",
  headline: "Top-1 block retrieval accuracy for named-block prompts (L1), expressed as a percentage. The paper also reports cosine similarity (CosSim) as its primary measure.",
  aliases: {"SD 3.5 Large": "stable-diffusion-3-5-large"},
  stats: {
    cos: { name: "CosSim (L1)", unit: "score", better: "higher", note: "Cosine similarity of mean image embeddings for named-block prompts." },
    dcsf: { name: "Diversity-Calibrated Set Fidelity (L1)", unit: "score", better: "lower" },
    mmd: { name: "Squared maximum mean discrepancy (L1)", unit: "score", better: "lower" },
    gaas: { name: "Geo-Attribute Agreement Score (L1)", unit: "score", better: "lower" },
    cityCos: { name: "CosSim (L0, city only)", unit: "score", better: "higher" },
    gpsCos: { name: "CosSim (L2, names and GPS)", unit: "score", better: "higher" },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
