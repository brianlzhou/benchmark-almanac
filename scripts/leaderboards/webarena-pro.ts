// WebArena-Pro (McGill University, Mila and ServiceNow Research, arXiv:2611.17955): 300 multimodal stateful web-agent
// tasks across 20 self-hosted applications in six domains. Reads the live leaderboardEntries array in script.js on
// webarena-pro.github.io without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://webarena-pro.github.io/';
const FEED = 'https://webarena-pro.github.io/script.js';

const DOMAIN_KEYS = ['productivity', 'communication', 'analytics', 'businessOperations', 'designMedia', 'travel'] as const;

const board: Leaderboard = {
  benchmark: 'webarena-pro',
  url: `${URL}#results`,
  feed: FEED,
  terms: 'Public leaderboard data published on webarena-pro.github.io by the WebArena-Pro authors.',
  aliases: {
    'Kimi 3.1 Pro': 'kimi-k3-1-pro',
  },
  reference: ['GenericAgent'],
  parts: {
    productivity: 'Productivity',
    communication: 'Communication',
    analytics: 'Analytics',
    businessOperations: 'Business operations',
    designMedia: 'Design and media',
    travel: 'Travel',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const marker = 'const leaderboardEntries = [';
    const start = js.indexOf(marker);
    if (start < 0) throw new Error('WebArena-Pro leaderboardEntries not found');
    const end = js.indexOf('\n];', start);
    if (end < 0) throw new Error('WebArena-Pro leaderboardEntries end not found');
    const body = js.slice(start + marker.length, end);

    // Split top-level objects inside leaderboardEntries by tracking brace depth.
    const blocks: string[] = [];
    let depth = 0;
    let objStart = -1;
    let inStr = false;
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (inStr) {
        if (c === '\\') i++;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === '{') {
        if (depth === 0) objStart = i;
        depth++;
      } else if (c === '}') {
        depth--;
        if (depth === 0 && objStart >= 0) {
          blocks.push(body.slice(objStart, i + 1));
          objStart = -1;
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const block of blocks) {
      const rawModel = block.match(/\bmodel:\s*"([^"]+)"/)?.[1];
      if (!rawModel) continue;
      const isOmni = /\(omni\)/i.test(rawModel);
      const model = rawModel.replace(/\s*\(omni\)/i, '').trim();
      const agent = block.match(/\bagent:\s*"([^"]+)"/)?.[1] ?? (block.includes('...baselineResources') ? 'GenericAgent' : undefined);
      const cfgNull = /\bconfig:\s*null\b/.test(block);
      const cfgExplicit = block.match(/\bconfig:\s*"([^"]+)"/)?.[1];
      const config = cfgNull ? undefined : (cfgExplicit ?? 'High effort');

      const resIdx = block.indexOf('results:');
      if (resIdx < 0) continue;
      const resBody = block.slice(resIdx);

      // Parse each step budget entry (30 or 50)
      for (const step of ['30', '50'] as const) {
        const stepRe = new RegExp(`\\b${step}:\\s*(?:\\{([\\s\\S]*?)\\}|testResult\\(\\s*(\\d+)\\s*,\\s*"([^"]*)"\\s*,\\s*\\[([^\\]]+)\\]\\s*\\))`);
        const m = resBody.match(stepRe);
        if (!m) continue;

        let score: number | undefined;
        let domains: number[] = [];
        let link: string | undefined;

        if (m[2]) {
          score = Number(((100 * Number(m[2])) / 300).toFixed(1));
          link = m[3] || undefined;
          domains = m[4].split(',').map((s) => Number(s.trim()));
        } else if (m[1]) {
          const inner = m[1];
          const sr = inner.match(/\baverageSR:\s*([\d.]+)/)?.[1];
          if (sr !== undefined) score = Number(sr);
          const dom = inner.match(/\bdomains:\s*\[([^\]]+)\]/)?.[1];
          if (dom) domains = dom.split(',').map((s) => Number(s.trim()));
          const tr = inner.match(/\btraces:\s*"([^"]+)"/)?.[1];
          if (tr) link = tr;
        }
        if (score === undefined || !Number.isFinite(score)) continue;

        const metrics: Record<string, number> = {};
        if (domains.length === DOMAIN_KEYS.length && domains.every(Number.isFinite)) {
          DOMAIN_KEYS.forEach((k, idx) => {
            metrics[k] = domains[idx];
          });
        }
        const settingParts = [`${step} steps`];
        if (config) settingParts.push(config);
        if (isOmni) settingParts.push('omni');
        rows.push({
          model,
          harness: agent,
          setting: settingParts.join(', '),
          score,
          ...(link ? { link } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }

    if (rows.length < 15) throw new Error(`Expected at least 15 WebArena-Pro rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
