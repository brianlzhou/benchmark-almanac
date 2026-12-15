import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.15705";

function normalizeModel(raw: string): string {
  const s = raw.replace(/\(\s*ours\s*\)/gi, "").trim();
  if (/^Seed-VL-1\.6$/i.test(s)) return "Seed1.6-Vision";
  return guardSnapshot(s);
}

export default {
  benchmark: "geovistabench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GeoVistaBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline: "GeoVistaBench overall city-level geolocalization accuracy (%) across panorama, photo, and satellite imagery from Table 2, with Country, Provincial/State, Within-3km accuracy, and Median Distance (km) from Tables 2 and 3 in stats.",
  parts: {
    panorama: "City (Panorama)",
    photo: "City (Photo)",
    satellite: "City (Satellite)",
  },
  stats: {
    country: { name: "Country Accuracy", unit: "%", better: "higher" },
    provinceState: { name: "Provincial / State Accuracy", unit: "%", better: "higher" },
    within3km: { name: "Within 3 km Accuracy", unit: "%", better: "higher" },
    medianDistanceKm: { name: "Median Distance (km)", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /GeoBench/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /distance statistics/i.test(x.caption));
    if (!t2) throw new Error("geovistabench: Table 2 not found");

    const distMap = new Map<string, { w3?: number; med?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const raw = (r[0] ?? "").trim();
        if (!raw || isRefRow(raw) || /^Closed-source|^Open-source/i.test(raw)) continue;
        distMap.set(normalizeModel(raw), { w3: firstNum(r[1]), med: firstNum(r[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /^Close-sourced|^Closed-source|^Open-sourced/i.test(raw)) continue;
      const city = firstNum(r[3]);
      if (city === undefined) continue;
      const model = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      const country = firstNum(r[1]); if (country !== undefined) metrics.country = round(country, 2);
      const prov = firstNum(r[2]); if (prov !== undefined) metrics.provinceState = round(prov, 2);
      const pano = firstNum(r[4]); if (pano !== undefined) metrics.panorama = round(pano, 2);
      const photo = firstNum(r[5]); if (photo !== undefined) metrics.photo = round(photo, 2);
      const sat = firstNum(r[6]); if (sat !== undefined) metrics.satellite = round(sat, 2);
      const dist = distMap.get(model);
      if (dist?.w3 !== undefined) metrics.within3km = round(dist.w3, 2);
      if (dist?.med !== undefined) metrics.medianDistanceKm = round(dist.med, 2);
      rows.push({ model, score: round(city, 2), metrics });
    }

    if (rows.length < 9) throw new Error(`geovistabench: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
