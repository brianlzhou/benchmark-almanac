// Robocurve reports its 100-point rubric as percentages in the article.
// Each row averages one model's five attempts at covering a block with a towel.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://gdm.robocurve.org/towel-cover/';
const harness = 'Inspect Robots 0.53.1';

const board: Leaderboard = {
  benchmark: 'robocurve-physical-tool-use-benchmark-unidentified',
  url: feed, feed, static: 'paper', reference: [harness],
  terms: 'Robocurve publishes the study, individual results and transcripts on its public site. The site terms apply.',
  headline: 'Robocurve reports the mean of five hand-graded runs as a percentage of the 100 available rubric points.',
  stats: {
    latency: { name: 'Mean inference latency per turn', unit: 'seconds', better: 'lower', note: 'Excludes robot motion.' },
    minutes: { name: 'Mean time per run', unit: 'minutes', better: 'lower', note: 'Average of the five times in the run table.' },
    perfect: { name: 'Runs with full credit', unit: 'count', better: 'higher', note: 'Number of runs that earned all 100 points.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const page = text(html).replace(/\u2011/g, '-');
    const headline = page.match(/(Gemini [\d.]+ Flash) scores (\d+(?:\.\d+)?)% on this task, up from (\d+(?:\.\d+)?)% for (Gemini [\d.]+ Flash)/);
    if (!headline || !page.includes('Covering a Block with a Towel') ||
        !page.includes('Mean rubric score across five runs per model (max 100)') ||
        !page.includes('effort high, 5 runs each') || !page.includes('100 LLM calls per run') ||
        !page.includes('inspect-robots 0.53.1') || !page.includes('manual milestone grading') ||
        !page.includes('All Runs') || !page.includes('Mean inference latency per turn. Robot motion excluded.'))
      throw new Error('Unexpected Robocurve towel task, rubric or configuration');
    const scores = new Map([[headline[1], Number(headline[2])], [headline[4], Number(headline[3])]]);
    const data = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === 'Model|Score|Time (min)|Transcript|Rerun (.rrd)');
    if (scores.size !== 2 || data.length !== 1 || data[0].length !== 11) throw new Error('Incomplete Robocurve run table');

    const latencyChart = html.match(/<h2>Per-Turn Latency<\/h2>([\s\S]*?)<\/svg>/i)?.[1] ?? '';
    const labels = [...latencyChart.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)].map(m => text(m[1]));
    const trials = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const [model, reported] of scores) {
      const runs = data[0].slice(1).filter(r => r[0]?.text === model);
      const index = labels.indexOf(model);
      const seconds = labels[index + 1]?.match(/^(\d+(?:\.\d+)?) s$/);
      if (runs.length !== 5 || index < 0 || labels.lastIndexOf(model) !== index || !seconds ||
          !Number.isFinite(Number(seconds[1])) || Number(seconds[1]) <= 0)
        throw new Error('Missing runs or latency for ' + model);
      let total = 0, minutes = 0, perfect = 0;
      for (const run of runs) {
        const [, grade, elapsed, transcript, replay] = run;
        const id = transcript?.html.match(/href=["']transcripts\/(\w+)\.html["']/)?.[1];
        if (run.length !== 5 || !id || trials.has(id) || replay.html.match(/href=["']rrd\/(\w+)\.rrd["']/)?.[1] !== id)
          throw new Error('Duplicate or mismatched Robocurve trial for ' + model);
        trials.add(id);
        const points = Number(grade.text), time = Number(elapsed.text);
        if (!/^\d+$/.test(grade.text) || points > 100 || !/^\d+(?:\.\d+)?$/.test(elapsed.text) || !Number.isFinite(time) || time <= 0)
          throw new Error('Invalid score or time for ' + model);
        total += points;
        minutes += time;
        if (points === 100) perfect++;
      }
      const score = total / runs.length;
      if (score !== reported) throw new Error('Robocurve mean disagrees with the published percentage for ' + model);
      rows.push({
        model, score, trials: runs.length, harness, setting: 'High effort, 100-call limit',
        // The run table links every transcript and recording. No single trial represents the mean.
        link: feed + '#:~:text=All%20Runs',
        metrics: { latency: Number(seconds[1]), minutes: Number((minutes / runs.length).toFixed(3)), perfect },
      });
    }
    return rows;
  },
};
export default board;
