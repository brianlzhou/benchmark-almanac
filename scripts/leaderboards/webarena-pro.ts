// WebArena-Pro (McGill University, Mila and ServiceNow Research, arXiv:2611.17955): 300 multimodal stateful web-agent
// tasks across 20 self-hosted applications in six domains. Reads the live leaderboardEntries array in script.js on
// webarena-pro.github.io without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://webarena-pro.github.io/';
const FEED = 'https://webarena-pro.github.io/script.js';

const DOMAIN_KEYS = ['productivity', 'communication', 'analytics', 'businessOperations', 'designMedia', 'travel'] as const;

function domainValues(raw: string) {
  return raw.split(',').map(cell => {
    const value = cell.trim();
    if (!/^\d+(?:\.\d+)?$/.test(value)) throw new Error('Invalid WebArena-Pro domain');
    return Number(value);
  });
}

const board: Leaderboard = {
  benchmark: 'webarena-pro',
  url: `${URL}#results`,
  feed: FEED,
  terms: 'Public leaderboard data published on webarena-pro.github.io by the WebArena-Pro authors.',
  aliases: {
    'Kimi 3.1 Pro': 'kimi-k3-1-pro',
  },
  // The WebArena-Pro authors use AgentLab as the common baseline. Other harnesses are submissions.
  harnesses: 'system',
  reference: ['AgentLab GenericAgent'],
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
    // The authors also append a currently empty collection of community submissions. Check its scope
    // before importing those rows. They need not use the team's reference agent or revision.
    const extra = (await fetchText(URL)).match(/<script [^>]*id="accepted-submissions"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    const submitted = extra && JSON.parse(extra);
    if (!Array.isArray(submitted) || submitted.length) throw new Error('Review WebArena-Pro community submissions');
    const baseline = js.match(/const baselineResources\s*=\s*\{([^}]+)\}/)?.[1];
    if (!baseline?.includes('agent: "GenericAgent"')) throw new Error('Check WebArena-Pro baseline identity');
    const trace = (name: string) => js.match(new RegExp('const ' + name + ' = "([^"]+)"'))?.[1];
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

    if (depth || inStr) throw new Error('Truncated WebArena-Pro results');
    const rows: LeaderboardRow[] = [];
    for (const block of blocks) {
      const rawModel = block.match(/\bmodel:\s*"([^"]+)"/)?.[1];
      if (!rawModel) throw new Error('Missing WebArena-Pro model');
      const isOmni = /\(omni\)/i.test(rawModel);
      const model = rawModel.replace(/\s*\(omni\)/i, '').trim();
      const agent = block.match(/\bagent:\s*"([^"]+)"/)?.[1] ?? (block.includes('...baselineResources') ? 'GenericAgent' : undefined);
      if (!agent) throw new Error('Missing WebArena-Pro agent');
      if (agent === 'GenericAgent' && !block.includes('...baselineResources')) throw new Error('Check WebArena-Pro agent origin');
      const harness = agent === 'GenericAgent' ? 'AgentLab GenericAgent' : agent;
      const revisions = block.match(/benchmarkRevision:\s*(\[[^\]]+\]|"[^"]+")/)?.[1];
      const cfgNull = /\bconfig:\s*null\b/.test(block);
      const cfgExplicit = block.match(/\bconfig:\s*"([^"]+)"/)?.[1];
      const config = cfgNull ? undefined : (cfgExplicit ?? 'High effort');

      const resIdx = block.indexOf('results:');
      if (resIdx < 0) throw new Error('Missing WebArena-Pro result');
      const resBody = block.slice(resIdx);

      // Parse each step budget entry (30 or 50)
      for (const step of ['30', '50'] as const) {
        const stepRe = new RegExp(`\\b${step}:\\s*(?:\\{([\\s\\S]*?)\\}|testResult\\(\\s*(\\d+)\\s*,\\s*"([^"]*)"\\s*,\\s*\\[([^\\]]+)\\]\\s*\\))`);
        const m = resBody.match(stepRe);
        if (!m) continue;

        let score: number | undefined;
        let domains: number[] = [];
        let link: string | undefined;
        let passed: number | undefined;

        if (m[2]) {
          passed = Number(m[2]);
          score = Number(((100 * passed) / 300).toFixed(1));
          link = m[3] || undefined;
          domains = domainValues(m[4]);
        } else if (m[1]) {
          const inner = m[1];
          const sr = inner.match(/\baverageSR:\s*([\d.]+)/)?.[1];
          if (sr !== undefined) score = Number(sr);
          const dom = inner.match(/\bdomains:\s*\[([^\]]+)\]/)?.[1];
          if (dom) domains = domainValues(dom);
          const tr = inner.match(/\btraces:\s*"([^"]+)"/)?.[1];
          if (tr) link = tr;
          else if (inner.includes('...genericAgentPaper50')) link = trace('genericAgentTraces');
          else if (inner.includes('traces: codingAgentTraces')) link = trace('codingAgentTraces');
        }
        if (score === undefined || !Number.isFinite(score) || score < 0 || score > 100 ||
            domains.length !== DOMAIN_KEYS.length || domains.some(n => !Number.isFinite(n) || n < 0 || n > 100)) {
          throw new Error('Invalid WebArena-Pro result for ' + rawModel);
        }

        const metrics: Record<string, number> = {};
        DOMAIN_KEYS.forEach((k, idx) => { metrics[k] = domains[idx]; });
        if (passed !== undefined) metrics.passed = passed;
        const settingParts = [`${step} steps`];
        if (config) settingParts.push(config);
        if (isOmni) settingParts.push('omni');
        if (revisions) settingParts.push('Benchmark ' + [JSON.parse(revisions)].flat().join(' + '));
        if (m[1]?.includes('...genericAgentPaper50')) {
          const info = js.match(/const genericAgentPaper50\s*=\s*\{([^}]+)\}/)?.[1];
          const revision = info?.match(/benchmarkRevision:\s*"([^"]+)"/)?.[1];
          const tag = info?.match(/versionTag:\s*"([^"]+)"/)?.[1];
          if (!revision || !tag) throw new Error('WebArena-Pro baseline revision missing');
          settingParts.push('Benchmark ' + tag + ', ' + revision);
        }
        rows.push({
          model,
          harness,
          submitter: /\.\.\.(?:teamResources|newTeamResources|baselineResources)/.test(block) ? 'WebArena-Pro team' : undefined,
          setting: settingParts.join(', '),
          score,
          ...(link ? { link } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }

    if (rows.length < 26 || rows.filter(row => row.harness === 'AgentLab GenericAgent').length < 17) {
      throw new Error('Incomplete WebArena-Pro leaderboard');
    }
    const unique = new Set(rows.map(r => JSON.stringify([r.model, r.harness, r.setting])));
    if (unique.size !== rows.length) throw new Error('Duplicate WebArena-Pro configuration');
    return rows;
  },
};

export default board;
