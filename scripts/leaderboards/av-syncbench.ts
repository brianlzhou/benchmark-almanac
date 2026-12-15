import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.00726";

export default {
  benchmark: "av-syncbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Unweighted mean audio-visual synchronization accuracy (%) across Music, Sound, and Voice from Table 3 with temporal challenge overalls from Table 2 of AV-SyncBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Average synchronization accuracy (%) across Music, Sound, and Voice categories",
  parts: {
    music: { name: "Music" },
    sound: { name: "Sound" },
    voice: { name: "Voice" },
  },
  stats: {
    globalOffset: { name: "Global Offset Overall", unit: "%" },
    localJitter: { name: "Local Jitter Overall", unit: "%" },
    speedChange: { name: "Speed Change Overall", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const t3 = findTable(tables, /^Table\s+3\b/i);
    const t2Models = t2.rows[0].slice(1).map((c) => cleanModel(c));
    const overalls = t2.rows.filter((r) => /^Overall$/i.test(cleanModel(r[0])));
    const tempStats = new Map<string, Record<string, number>>();
    t2Models.forEach((m, i) => {
      const rec: Record<string, number> = {};
      const go = firstNum(overalls[0]?.[i + 1]);
      const lj = firstNum(overalls[1]?.[i + 1]);
      const sc = firstNum(overalls[2]?.[i + 1]);
      if (go != null) rec.globalOffset = round2(go * 100);
      if (lj != null) rec.localJitter = round2(lj * 100);
      if (sc != null) rec.speedChange = round2(sc * 100);
      tempStats.set(m, rec);
    });
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const model = cleanModel(r[0]);
      const mu = firstNum(r[11]);
      const so = firstNum(r[12]);
      const vo = firstNum(r[13]);
      if (!model || mu == null || so == null || vo == null) continue;
      const score = round2(((mu + so + vo) / 3) * 100);
      const metrics: Record<string, number> = {
        music: round2(mu * 100),
        sound: round2(so * 100),
        voice: round2(vo * 100),
        ...(tempStats.get(model) ?? {}),
      };
      rows.push({ model, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
