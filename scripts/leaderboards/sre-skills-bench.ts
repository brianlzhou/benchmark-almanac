// SRE-skills-bench (Rootly AI Labs): frontier LLMs resolve practical Site Reliability Engineering tasks
// across AWS, Azure, GCP, and GMCQ. Reads the server-rendered HTML tables on sreskillsbench.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://sreskillsbench.com/#leaderboard';
const FEED = 'https://sreskillsbench.com/';

const normKey = (s: string) => s.toLowerCase().replace(/^claude-/, '').replace(/[^a-z0-9]/g, '');

const board: Leaderboard = {
  benchmark: 'sre-skills-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by Rootly AI Labs on sreskillsbench.com with no robots.txt restrictions and Apache-2.0 repository code.',
  aliases: {
    'nova-pro-v1': 'amazon-nova-pro',
  },
  parts: {
    awsS3: { name: 'AWS S3', group: 'AWS', unit: '%' },
    awsVpc: { name: 'AWS VPC', group: 'AWS', unit: '%' },
    awsIam: { name: 'AWS IAM', group: 'AWS', unit: '%' },
    azureNetwork: { name: 'Azure Network', group: 'Azure', unit: '%' },
    azureCompute: { name: 'Azure Compute', group: 'Azure', unit: '%' },
    azureK8s: { name: 'Azure Kubernetes', group: 'Azure', unit: '%' },
    gcpNetwork: { name: 'GCP Network', group: 'GCP', unit: '%' },
    gcpCompute: { name: 'GCP Compute', group: 'GCP', unit: '%' },
    gcpStorage: { name: 'GCP Storage', group: 'GCP', unit: '%' },
    gmcq: { name: 'GMCQ', group: 'General', unit: '%' },
  },
  stats: {
    outputPrice: { name: 'Price per million output tokens', unit: 'usd-per-mtok', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const allTables = tables(html);
    const summaryTable = allTables.find((t) => t[0]?.some((c) => /^date$/i.test(c.text)) && t[0]?.some((c) => /^score$/i.test(c.text)));
    const fullTable = allTables.find((t) => t[0]?.some((c) => /^avg$/i.test(c.text)) && t[0]?.some((c) => /^gmcq$/i.test(c.text)));
    if (!fullTable) throw new Error('SRE-skills-bench full category table missing');

    // Collect evaluation dates from the summary table when present
    const prices = new Map<string, { score: number; price: number }>();
    const dates = new Map<string, string>();
    if (summaryTable) {
      const sh = summaryTable[0].map((c) => c.text.toLowerCase());
      const smCol = sh.findIndex((h) => h === 'model');
      const costCol = sh.indexOf('cost/1m output tokens');
      const scoreCol = sh.indexOf('score');
      const sdCol = sh.findIndex((h) => h === 'date');
      if (smCol >= 0 && sdCol >= 0) {
        for (const r of summaryTable.slice(1)) {
          const m = r[smCol]?.text.trim();
          const d = r[sdCol]?.text.trim();
          const price = r[costCol]?.text.match(/^\$(\d+(?:\.\d+)?)$/);
          const score = num(r[scoreCol]?.text);
          if (m && price && score !== undefined) {
            const label = m === 'claude-opus-4.7' ? 'opus-4.7' : m;
            if (prices.has(label)) throw new Error('Duplicate SRE summary model');
            prices.set(label, { score, price: Number(price[1]) });
          }
          if (m && d && /^\d{4}-\d{2}-\d{2}$/.test(d)) dates.set(normKey(m), d);
        }
      }
    }

    const partKeys = ['awsS3', 'awsVpc', 'awsIam', 'azureNetwork', 'azureCompute', 'azureK8s', 'gcpNetwork', 'gcpCompute', 'gcpStorage', 'gmcq'];
    const rows: LeaderboardRow[] = [];
    for (const r of fullTable.slice(1)) {
      const rawModel = r[0]?.text.trim();
      const score = num(r[1]?.text);
      if (!rawModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const summary = prices.get(rawModel);
      if (summary?.score === score) metrics.outputPrice = summary.price;
      for (let i = 0; i < partKeys.length; i++) {
        const v = num(r[i + 2]?.text);
        if (v !== undefined) metrics[partKeys[i]] = v;
      }
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        date: dates.get(normKey(rawModel)),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'SRE-skills-bench');
  },
};

export default board;
