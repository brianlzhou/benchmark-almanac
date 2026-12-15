// CK-EQ is defined by blind annotation across the study. Only the maker's pooled
// Leaderboard is a headline. Expressiveness, understanding and task completion are secondary.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, text } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
const feed = 'https://benchmarks.cekura.ai/speech-to-speech/eq';
const emotions = ['Anger', 'Fear', 'Sadness', 'Good news'];
const cases = ['Financial services', 'Healthcare', 'Sales', 'Personal assistant'];
const key = (s: string) => s.replace(/ /g, '');
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  tooLittle: { name: 'Too little vocal change', unit: '%', better: 'lower' },
  right: { name: 'Just right vocal change', unit: '%', better: 'higher' },
  tooMuch: { name: 'Too much vocal change', unit: '%', better: 'lower' },
  calm: { name: 'Stayed calm on routine calls', unit: '%', better: 'higher' },
};
const attributes = ['All', ...emotions, 'Sarcasm'];
for (const kind of ['Understanding', 'Expressiveness']) {
  for (const item of attributes) stats[kind + key(item)] = { name: kind + ', ' + item, unit: '%', better: 'higher' };
}
for (const item of [...emotions, ...cases]) {
  parts['eq' + key(item)] = { name: item, group: emotions.includes(item) ? 'Emotion' : 'Use case' };
}
for (const item of ['all', ...cases]) {
  const label = item === 'all' ? 'All' : item;
  stats[key(item) + 'Done'] = { name: label + ' tasks completed', unit: 'count', better: 'higher' };
  stats[key(item) + 'Failed'] = { name: label + ' tasks failed', unit: 'count', better: 'lower' };
}
stats.completion = { name: 'Tasks finished', unit: '%', better: 'higher' };
type Agent = { name: string; vendor: string; arch: string };
type Task = { complete: number; failed?: number };

function table(section: string, headers: string[], n: number) {
  const names = [...section.matchAll(/<span class="line-clamp-2 min-w-0[^"]*">([^<]+)<\/span>/g)].map(m => m[1]);
  const scores = [...section.matchAll(/<div class="h-\[34px\] flex items-center justify-center[^"]*">(\d+)<\/div>/g)].map(m => +m[1]);
  const cols = [...section.matchAll(/<span class="whitespace-nowrap text-\[11px\][^"]*">([^<]+)<\/span>/g)].map(m => m[1]);
  const values = [...section.matchAll(/<div class="heat-cell [^>]+>(\d+)<\/div>/g)].map(m => +m[1]);
  if (names.length !== n + 1 || new Set(names).size !== n + 1 || names[n] !== 'All agents' ||
      scores.length !== n + 1 || cols.join('|') !== headers.join('|') || values.length !== (n + 1) * headers.length)
    throw new Error('CK-EQ breakdown changed');
  return (name: string, score: number, widths: number[]) => {
    const i = names.indexOf(name);
    if (i < 0 || i >= n || scores[i] !== score) throw new Error('CK-EQ roster mismatch');
    let offset = 0;
    return widths.map(width => {
      const cells = values.slice(offset + i * width, offset + (i + 1) * width);
      offset += (n + 1) * width;
      return cells;
    });
  };
}
const board: Leaderboard = {
  benchmark: 'ck-eq', url: feed, feed, harnesses: 'system', stats, parts,
  terms: 'Cekura publishes the ranked study outcomes, confidence intervals and task counts on its public CK-EQ page.',
  headline: 'Share of emotional moments with both understanding and appropriate vocal expression. Blind annotators rated the seven agents across 282 calls.',
  async fetch() {
    const html = await fetchText(feed);
    function section(id: string) {
      const fragment = html.split('<section id="' + id + '"');
      if (fragment.length !== 2) throw new Error('Missing CK-EQ section ' + id);
      return fragment[1].split('</section>')[0];
    }
    const results = section('results');
    const methodology = text(section('methodology'));
    const asset = html.match(/<script\b[^>]*\bsrc="(\/_next\/static\/chunks\/3s1frslr15imk\.js(?:\?dpl=[\w-]+)?)"/)?.[1];
    if (!asset || !text(results).includes('95% confidence interval') ||
        !methodology.includes('282') || !methodology.includes('236') || !methodology.includes('Pipecat') ||
        !methodology.includes('two ElevenLabs agents run natively on ElevenLabs Agents'))
      throw new Error('Check CK-EQ release and harnesses');
    const script = await fetchText(new URL(asset, feed).href);
    if (!script.includes('"EqLeaderboard"') || !script.includes('100*(e.task.done/e.task.of)') ||
        !script.includes('of:(r.complete??0)+(r.failed??0)')) throw new Error('Changed CK-EQ task counts');
    // Read only the public roster and aggregate task totals.
    const agents = jsonAfter<Record<string, Agent>>(script, '"models":');
    const tasks = jsonAfter<Record<string, Record<string, Task>>>(script, '"task":');
    const buttons = [...results.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)];
    const dims = table(section('emotions'), [...attributes, ...attributes], buttons.length);
    const eq = table(section('strengths'), [...emotions, 'Finance', 'Healthcare', 'Sales', 'Assistant', 'Stayed calm'], buttons.length);
    const voice = [...section('voice').matchAll(/<div class="grid grid-cols-\[minmax\(0,1fr\)_14rem_minmax\(0,1fr\)\] items-center gap-x-4 py-2 [^>]*>([\s\S]*?)<\/div>/g)]
      .map(m => text(m[1]));
    if (buttons.length !== 7 || Object.keys(agents).length !== 7 || voice.length !== 8 || !voice[7].includes('All agents'))
      throw new Error('Unexpected CK-EQ roster');
    const rows = buttons.map(button => {
      const m = /^(\d+) (.+) (\S+) (\d+)% (\d+) – (\d+)$/.exec(text(button[1]));
      if (!m) throw new Error('Changed CK-EQ score or interval');
      const [, , model, vendor, rate, lower, upper] = m;
      const score = +rate, low = +lower, high = +upper;
      const match = Object.entries(agents).filter(([, a]) => a.name.replace(/ \(cascade\)$/, '') === model && a.vendor === vendor);
      if (match.length !== 1 || low > score || high < score || high > 100) throw new Error('Wrong CK-EQ model');
      const [id, agent] = match[0];
      const tone = voice.filter(s => s.includes('% ' + model + ' '));
      if (tone.length !== 1) throw new Error('Missing CK-EQ voice ratings');
      const amounts = [...tone[0].matchAll(/(\d+)%/g)].map(x => +x[1]);
      if (amounts.length !== 3) throw new Error('Check voice ratings');
      const metrics: Record<string, number> = { tooLittle: amounts[0], right: amounts[1], tooMuch: amounts[2] };
      const [understand, express] = dims(model, score, [6, 6]);
      attributes.forEach((s, i) => {
        metrics['Understanding' + key(s)] = understand[i];
        metrics['Expressiveness' + key(s)] = express[i];
      });
      const [emotion, use, calm] = eq(model, score, [4, 4, 1]);
      emotions.forEach((s, i) => { metrics['eq' + key(s)] = emotion[i]; });
      cases.forEach((s, i) => { metrics['eq' + key(s)] = use[i]; });
      metrics.calm = calm[0];
      for (const name of ['all', ...cases]) {
        const t = tasks[id][name];
        metrics[key(name) + 'Done'] = t.complete;
        metrics[key(name) + 'Failed'] = t.failed ?? 0;
      }
      metrics.completion = 100 * (metrics.allDone / (metrics.allDone + metrics.allFailed));
      if (!Object.values(metrics).every(x => Number.isFinite(x) && x >= 0 && x <= 100)) throw new Error('Invalid CK-EQ metric');
      const native = vendor === 'ElevenLabs';
      return { model, setting: agent.arch, score, low, high, metrics,
        harness: native ? 'ElevenLabs Agents' : 'Pipecat', agentOrg: native ? 'ElevenLabs' : 'Cekura' };
    });
    if (rows.reduce((n, r) => n + r.metrics.allDone + r.metrics.allFailed, 0) !== 282)
      throw new Error('Incomplete CK-EQ study');
    return checkedRows(rows, 7, 'CK-EQ');
  },
};
export default board;
