// NorEval 1.1 Base Dashboard, Grammar correction (ASK-GEC), ERRANT F0.5 in the task’s native units. The selected default is the maximum over prompts.
// data.json > metrics_setup.ask_gec and model_ids. In each versioned models/<id>.json, read ask_gec.{0,1,5}.errant_f05.
// Dashboard > Confidence intervals > Caveats. A failed ERRANT prompt counts as zero. Four all-zero maxima are indeterminate and excluded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://ltgoslo.github.io/llm-dashboard/noreval/data.json";
interface Index {
  metrics_setup: Record<string,{main_metric:string,metric_scale:string,max_performance:number}>;
  results_version: string;
  model_ids: string[];
  model_display_names: Record<string,string>;
  model_parameters: Record<string,number>;
  model_fully_open: Record<string,boolean>;
  model_info: Record<string,{license?:string,huggingface_url?:string}>;
}
type Result = {ask_gec: Record<string,{errant_f05:Record<string,number>}>};

const board: Leaderboard = {
  benchmark: "ask-norwegian-grammatical-error-correction",
  url: "https://ltgoslo.github.io/llm-dashboard/noreval/",
  feed,
  host: "NorEval",
  terms: "The University of Oslo Language Technology Group publishes the dashboard and versioned scores. ASK-GEC is CC BY 4.0. No learner text is retrieved.",
  headline: "Best prompt ERRANT F0.5 on ASK-GEC at each shot count. The dashboard counts failed prompts as zero. It labels the interval bounds as approximate.",
  stats: {
    prompts: { name: "Prompt count", unit: "count" },
    mean: { name: "Mean prompt F0.5", unit: "score", better: "higher" },
    meanLow: { name: "Mean lower bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    meanHigh: { name: "Mean upper bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    median: { name: "Median prompt F0.5", unit: "score", better: "higher" },
    medianLow: { name: "Median lower bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    medianHigh: { name: "Median upper bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    min: { name: "Minimum prompt F0.5", unit: "score", better: "higher" },
    minLow: { name: "Minimum lower bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    minHigh: { name: "Minimum upper bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    maxLow: { name: "Maximum lower bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
    maxHigh: { name: "Maximum upper bound", unit: "score", note: "The NorEval dashboard marks these 95% bounds as approximate because ERRANT F0.5 lacks a harness standard error." },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Index>(feed);
    const task = data.metrics_setup?.ask_gec;
    if (task?.main_metric !== 'errant_f05' || task.metric_scale !== 'unit' || task.max_performance !== 1 ||
        !data.results_version || data.model_ids.length < 103 || new Set(data.model_ids).size !== data.model_ids.length) {
      throw Error('Unexpected NorEval grammar correction task');
    }
    // These base checkpoints have only a shared base/instruct ID in the catalog.
    const pretrained = new Set([
      'Qwen/Qwen2.5-32B', 'Qwen/Qwen2.5-72B', 'meta-llama/Llama-3.1-8B',
      'meta-llama/Llama-3.2-3B', 'swiss-ai/Apertus-70B-2509',
    ]);
    const rows: LeaderboardRow[] = [];
    for (const [i,id] of data.model_ids.entries()) {
      if (i) await new Promise(resolve => setTimeout(resolve, 1350));
      const url = new URL('models/' + encodeURIComponent(id).replace(/\(/g, '%28').replace(/\)/g, '%29') + '.json?v=' + encodeURIComponent(data.results_version), feed);
      const runs = (await fetchJson<Result>(url.href)).ask_gec;
      const info = data.model_info[id];
      const label = data.model_display_names[id];
      if (!runs || !info || !label) throw Error('Missing ASK-GEC runs for ' + id);
      // The publisher links the private NB-Llama 3B entry to a different public configuration test.
      const proxy = id === 'nb-llama-3.2-3B' && info.huggingface_url?.endsWith('-configtest');
      const link = proxy ? undefined : info.huggingface_url;
      // The linked checkpoint distinguishes base models from instruction-tuned models with similar display names.
      const checkpoint = link?.match(/^https:\/\/huggingface\.co\/([^/?#]+\/[^/?#]+)$/)?.[1] ?? label;
      // Stage checkpoints link to the final release. Base Gemma 4 needs an explicit base label.
      const model = proxy ? id : pretrained.has(checkpoint) ? checkpoint + ' (pretrained)'
        : /-textonly$/i.test(id) || /^AI-Sweden-Models-/i.test(id) ? id
        : /\(stage \d+\)/i.test(label) ? label
        : /^gemma-4-/i.test(id) ? checkpoint + ' Base' : checkpoint;
      for (const shot of ['0','1','5']) {
        const p = runs[shot]?.errant_f05;
        if (!p || !Number.isInteger(p.n_prompts) || p.n_prompts < 1) throw Error('Missing ASK-GEC prompt count');
        const metrics: Record<string,number> = { prompts: p.n_prompts };
        for (const agg of ['max','min','mean','median']) {
          const value = p[agg], low = p[agg + '_ci_lo'], high = p[agg + '_ci_hi'];
          if (![low,value,high].every(Number.isFinite) || value < 0 || value > 1 || value < low || value > high) {
            throw Error('Invalid ASK-GEC score or bounds for ' + id);
          }
          if (agg !== 'max') metrics[agg] = value;
          metrics[agg+'Low'] = low;
          metrics[agg+'High'] = high;
        }
        // A zero maximum could be a run in which every scoring attempt failed.
        if (p.max === 0) continue;
        rows.push({ model, score: p.max, setting: shot + '-shot', harness: 'NorEval 1.1 Base', metrics,
          link: link || undefined, params: data.model_parameters[id], license: info.license || undefined,
          ...(data.model_fully_open[id] ? { open: true } : {}) });
      }
    }
    return checkedRows(rows, 305, 'ASK-GEC');
  },
};
export default board;
