// CausalGame (arXiv:2607.04293, ICML 2026 Oral): benchmarking causal thinking of LLM scientist agents across
// 14 interactive drone-design game scenarios. Reads the live leaderboard data bundle from causalgame.github.io/leaderboard/
// across Agentic (ReAct), Prompting and OpenCode modes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://causalgame.github.io/leaderboard/';

interface StatNum {
  mean?: number | null;
  std?: number | null;
  ci95?: number | null;
}

interface CgRow {
  model: string;
  display: string;
  provider?: string;
  avg?: StatNum;
  scenarios?: Record<string, StatNum>;
}

interface CgMode {
  label: string;
  rows: CgRow[];
}

const SCENARIO_PARTS: Record<string, { key: string; name: string; group: string }> = {
  antenna_trap: { key: 'antennaTrap', name: 'Antenna Trap', group: 'Antenna Trap' },
  antenna_trap_high_def: { key: 'antennaTrapHighDef', name: 'Antenna Trap (High Def)', group: 'Antenna Trap' },
  antenna_trap_local_optima: { key: 'antennaTrapLocalOptima', name: 'Antenna Trap (Local Optima)', group: 'Antenna Trap' },
  antenna_trap_no_history: { key: 'antennaTrapNoHistory', name: 'Antenna Trap (No History)', group: 'Antenna Trap' },
  antenna_trap_no_selection_bias: { key: 'antennaTrapNoSelectionBias', name: 'Antenna Trap (No Selection Bias)', group: 'Antenna Trap' },
  antenna_trap_simpsons_paradox: { key: 'antennaTrapSimpsonsParadox', name: "Antenna Trap (Simpson's Paradox)", group: 'Antenna Trap' },
  deployment_zone_trap_categorical: { key: 'deploymentZoneTrap', name: 'Deployment Zone Trap', group: 'Deployment Zone Trap' },
  deployment_zone_trap_categorical_high_def: { key: 'deploymentZoneTrapHighDef', name: 'Deployment Zone Trap (High Def)', group: 'Deployment Zone Trap' },
  deployment_zone_trap_categorical_local_optima: { key: 'deploymentZoneTrapLocalOptima', name: 'Deployment Zone Trap (Local Optima)', group: 'Deployment Zone Trap' },
  deployment_zone_trap_categorical_no_history: { key: 'deploymentZoneTrapNoHistory', name: 'Deployment Zone Trap (No History)', group: 'Deployment Zone Trap' },
  deployment_zone_trap_categorical_no_selection_bias: { key: 'deploymentZoneTrapNoSelectionBias', name: 'Deployment Zone Trap (No Selection Bias)', group: 'Deployment Zone Trap' },
  deployment_zone_trap_categorical_simpsons_paradox: { key: 'deploymentZoneTrapSimpsonsParadox', name: "Deployment Zone Trap (Simpson's Paradox)", group: 'Deployment Zone Trap' },
  deployment_zone_trap_env_shift: { key: 'deploymentZoneTrapEnvShift', name: 'Deployment Zone Trap (Env Shift)', group: 'Deployment Zone Trap' },
  weather_noise: { key: 'weatherNoise', name: 'Weather (Noise)', group: 'Weather' },
};

function extractJsonParseBlock(js: string, marker: string): Record<string, CgMode> {
  const idx = js.indexOf(marker);
  if (idx < 0) throw new Error(`CausalGame marker not found: ${marker}`);
  const start = js.lastIndexOf("JSON.parse('", idx);
  if (start < 0) throw new Error('CausalGame JSON.parse call not found');
  const strStart = start + "JSON.parse('".length;
  let i = strStart;
  let raw = '';
  while (i < js.length) {
    const ch = js[i];
    if (ch === '\\' && i + 1 < js.length) {
      const next = js[i + 1];
      if (next === "'") raw += "'";
      else if (next === '\\') raw += '\\';
      else if (next === 'n') raw += '\n';
      else if (next === 't') raw += '\t';
      else if (next === 'r') raw += '\r';
      else raw += '\\' + next;
      i += 2;
    } else if (ch === "'") {
      break;
    } else {
      raw += ch;
      i++;
    }
  }
  return JSON.parse(raw) as Record<string, CgMode>;
}

const board: Leaderboard = {
  benchmark: 'causalgame',
  url: PAGE,
  feed: `${PAGE} (live Astro LeaderboardTable bundle)`,
  terms: 'Official CausalGame leaderboard website publishes public model evaluation results across all 14 scenarios.',
  harnesses: 'system',
  parts: Object.fromEntries(
    Object.values(SCENARIO_PARTS).map((p) => [p.key, { name: p.name, group: p.group, unit: '%', better: 'higher' as const }]),
  ),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const compMatch = html.match(/component-url="(\/_astro\/LeaderboardTable\.[^"]+\.js)"/);
    if (!compMatch) throw new Error('CausalGame LeaderboardTable script URL not found');
    const js = await fetchText(new URL(compMatch[1], PAGE).href);
    const modes = extractJsonParseBlock(js, '"agentic":{"label":"Agentic (ReAct)"');

    const rows: LeaderboardRow[] = [];
    for (const [modeKey, mode] of Object.entries(modes)) {
      if (!mode?.rows?.length) continue;
      const isOpenCode = modeKey === 'opencode';
      const baseSetting = modeKey === 'agentic' ? 'Agentic (ReAct)' : modeKey === 'prompting' ? 'Prompting' : undefined;

      for (const r of mode.rows) {
        const score = r.avg?.mean;
        if (typeof score !== 'number' || !Number.isFinite(score)) continue;

        let model = r.display.trim();
        let extraSetting: string | undefined;
        if (model === 'DeepSeek V3.2 Think') {
          model = 'DeepSeek V3.2';
          extraSetting = 'Thinking';
        } else if (/\s+XHigh$/i.test(model)) {
          model = model.replace(/\s+XHigh$/i, '');
          extraSetting = 'xhigh';
        } else if (/\s+High$/i.test(model)) {
          model = model.replace(/\s+High$/i, '');
          extraSetting = 'high';
        }

        const settingParts = [baseSetting, extraSetting].filter(Boolean);
        const setting = settingParts.length ? settingParts.join(', ') : undefined;

        const metrics: Record<string, number> = {};
        for (const [sid, stat] of Object.entries(r.scenarios ?? {})) {
          const def = SCENARIO_PARTS[sid];
          if (def && typeof stat?.mean === 'number' && Number.isFinite(stat.mean)) {
            metrics[def.key] = stat.mean;
          }
        }

        const ci95 = r.avg?.ci95;
        const low = typeof ci95 === 'number' && Number.isFinite(ci95) && ci95 > 0 ? Math.max(0, Math.round((score - ci95) * 10) / 10) : undefined;
        const high = typeof ci95 === 'number' && Number.isFinite(ci95) && ci95 > 0 ? Math.min(100, Math.round((score + ci95) * 10) / 10) : undefined;

        rows.push({
          model,
          ...(setting ? { setting } : {}),
          ...(isOpenCode ? { harness: 'OpenCode' } : {}),
          score,
          trials: 3,
          ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
          metrics,
        });
      }
    }
    if (rows.length < 60) throw new Error(`CausalGame parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
