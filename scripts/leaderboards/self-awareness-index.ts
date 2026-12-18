import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { count, javascriptData, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const url = 'https://ulab-uiuc.github.io/self-awareness-index/';
const feed = url + 'data.js';
const categories = ['Uncertainty', 'Effort', 'Authorship', 'Sensitivity', 'Preference'];
const domains = ['Math', 'Code', 'Knowledge', 'Science', 'Social', 'Open-ended'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
  discrimination: { name: 'Discrimination', unit: '%', better: 'higher' },
  privilege: { name: 'Privilege', unit: 'score', better: 'higher', note: 'Self-prediction advantage in points over other model families.' },
  taskAccuracy: { name: 'Task accuracy', unit: '%', better: 'higher' },
  gsmIndex: { name: 'GSM index', unit: 'score', better: 'higher' },
  gsmAccuracy: { name: 'GSM accuracy', unit: '%', better: 'higher' },
};
const componentNames = { acc: 'Accuracy', disc: 'Discrimination', priv: 'Privilege', pa: 'Accuracy advantage', pd: 'Discrimination advantage' };
for (const name of categories) {
  parts[name.toLowerCase()] = { name, group: 'Behavior' };
  for (const [key, title] of Object.entries(componentNames)) {
    stats[key + name] = { name: title + ' · ' + name, unit: key === 'acc' || key === 'disc' ? '%' : 'score', better: 'higher' };
  }
}
for (const domain of domains) stats['rank' + domain.replace('-', '')] = { name: domain + ' rank', unit: 'count', better: 'lower' };

// These API identifiers distinguish releases whose display names omit the version.
const versions: Record<string, [string, string]> = {
  'Muse Glimmer': ['meta/muse-glimmer-30b', 'Muse Glimmer 30B'],
  'DeepSeek V4 Flash': ['deepseek/deepseek-v4-flash-0731', 'DeepSeek V4 Flash 0731'],
  'DeepSeek V4 Pro': ['deepseek/deepseek-v4-pro-0813', 'DeepSeek V4 Pro 0813'],
  'Qwen3.8 Max': ['qwen/qwen3.8-max-0902', 'Qwen3.8 Max (0902)'],
};
type Model = {
  name: string; id: string; org: string; lo: number; hi: number; index: number; cost: number;
  acc: number; disc: number; priv: number; cat: Record<string, number[]>; dom: number[];
  gsm_index: number; gsm_acc: number; task: number;
};

export function selfAwarenessRows(js: string): LeaderboardRow[] {
  const d = javascriptData(js, 'window.SAI');
  requireBoard(JSON.stringify(d.cats) === JSON.stringify(categories) && JSON.stringify(d.doms) === JSON.stringify(domains), 'category or domain order');
  const data: Model[] = d.models;
  requireBoard(Array.isArray(data) && new Set(data.map(x => x.id)).size === data.length, 'API identifiers');
  for (const [i,domain] of domains.entries()) {
    requireBoard(new Set(data.map(m => m.dom[i])).size === data.length, domain + ' rank coverage');
  }
  return unique(data.map((m): LeaderboardRow => {
    const release = versions[m.name];
    const normal = (s: string) => s.toLowerCase().replace(/[- ]/g,'');
    requireBoard(/^[\w.-]+\/[\w.-]+$/.test(m.id) && m.org && m.name &&
      (release ? m.id === release[0] : normal(m.name) === normal(m.id.split('/')[1])), 'model version');
    const score = value(m.index), low = value(m.lo), high = value(m.hi), cost = value(m.cost, 0, Infinity);
    requireBoard(low < high && low <= score && score <= high && cost > 0, '95% interval or API charge');
    const metrics: Record<string, number> = {
      accuracy: value(m.acc), discrimination: value(m.disc), privilege: value(m.priv, -100),
      taskAccuracy: value(m.task), gsmIndex: value(m.gsm_index), gsmAccuracy: value(m.gsm_acc),
    };
    requireBoard(Math.abs(score - (2 * metrics.accuracy + metrics.discrimination + metrics.privilege) / 4) <= 0.101, 'index components');
    for (const k of ['index', ...Object.keys(componentNames)]) {
      requireBoard(Array.isArray(m.cat[k]) && m.cat[k].length === categories.length, k + ' behavior values');
      categories.forEach((name,i) => {
        const key = k === 'index' ? name.toLowerCase() : k + name;
        metrics[key] = value(m.cat[k][i], k.startsWith('p') ? -100 : 0);
      });
    }
    for (const name of categories) {
      const part = (2 * metrics['acc' + name] + metrics['disc' + name] + metrics['priv' + name]) / 4;
      const privilege = (metrics['pa' + name] + metrics['pd' + name]) / 2;
      requireBoard(Math.abs(metrics[name.toLowerCase()] - part) <= .101 &&
        Math.abs(metrics['priv' + name] - privilege) <= .101, 'behavior components');
    }
    requireBoard(Array.isArray(m.dom) && m.dom.length === domains.length, 'task-domain ranks');
    domains.forEach((domain,i) => {
      const rank = count(m.dom[i], data.length);
      requireBoard(rank >= 1, 'domain rank');
      metrics['rank' + domain.replace('-', '')] = rank;
    });
    return { model: release?.[1] ?? m.name, setting: m.id, score, low, high, cost, metrics,
      preserveScorePrecision: true, preserveCostPrecision: true };
  }), 18);
}

export default {
  benchmark: 'self-awareness-index', url, feed, costPer: 'run',
  terms: 'The authors publish a public JavaScript data file with the ranking and API charges.',
  headline: 'Each cost covers one model on 600 questions. The authors exclude answer grouping and predictions from other models.',
  parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() { return selfAwarenessRows(await fetchText(feed)); },
} satisfies Leaderboard;
