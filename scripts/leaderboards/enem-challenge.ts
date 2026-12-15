// Open Portuguese LLM Leaderboard, archived July 27, 2026, data/leaderboard.csv.gz, enem_challenge column.
// The Space data/metadata.json entry for enem_challenge identifies three-shot accuracy and eduagarcia/enem_challenge.
// The archive contains 1,211 hub runs, 42 external runs and a reference baseline. No model run is flagged.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { fetchJson, fetchBytes, parseCsv } from '../lib/util.ts';
import { gunzipSync } from 'node:zlib';

const feed = "https://huggingface.co/spaces/eduagarcia/open_pt_llm_leaderboard/resolve/main/data/leaderboard.csv.gz";
const metadata = 'https://huggingface.co/spaces/eduagarcia/open_pt_llm_leaderboard/raw/main/data/metadata.json';

const board: Leaderboard = {
  benchmark: "enem-challenge",
  url: "https://huggingface.co/spaces/eduagarcia/open_pt_llm_leaderboard",
  feed,
  host: "Open Portuguese LLM Leaderboard",
  terms: "Eduardo Garcia publishes the archived leaderboard files in the public Apache-2.0 Space. Only scores and model metadata are imported.",
  headline: "Three-shot accuracy on the text-only ENEM Challenge from the Open Portuguese LLM Leaderboard. The publisher reports a separate ENEM score for each model, precision and revision.",
  stats: {
    suiteTime: { name: "Full leaderboard evaluation time", unit: "seconds", better: "lower", note: "Time for the entire run across the leaderboard tasks." },
  },
  aliases: {
    "google/gemma-3-270m": "gemma-3-270m-base",
    "Gemini 2.5 Pro Experimental (0325)": "gemini-2-5-pro-mar-2025",
    "Claude 3.7 Sonnet (2025-02-19)": "claude-3-7-sonnet",
    "GPT 5 Mini (2025-08-07)": "gpt-5-mini",
    "GPT-4o (2024-08-06)": "gpt-4o-aug-2024",
    "Grok 3 Mini (API)": "grok-3-mini",
    "GPT 5 (2025-08-07)": "gpt-5",
    "deepseek-ai/DeepSeek-V3.1 (API)": "deepseek-v3-1",
    "Gemini 2.0 Flash (001)": "gemini-2-0-flash-feb-2025",
    "meta-llama/Llama-3.1-405B-Instruct (Vertex AI)": "llama-3-1-405b",
    "moonshotai/Kimi-K2-Instruct (API)": "kimi-k2-jul-2025",
    "deepseek-ai/DeepSeek-V3-0324 (API)": "deepseek-v3-mar-2025",
    "Qwen/Qwen2.5-72B-Instruct (API)": "qwen2-5-72b",
    "Qwen/Qwen2.5-VL-32B-Instruct (API)": "qwen2-5-vl-32b",
    "Gemini 2.0 Flash Lite (001)": "gemini-2-0-flash-lite",
    "meta-llama/Llama-4-Maverick-17B-128E-Instruct (FireworksAI API)": "llama-4-maverick",
    "Gemini 1.5 Flash (002)": "gemini-1-5-flash-sep-2024",
    "GPT 5 Nano (2025-08-07)": "gpt-5-nano",
    "Gemini 1.5 Flash (001)": "gemini-1-5-flash-may-2024",
    "meta-llama/Llama-3.2-90B-Vision-Instruct (Vertex AI)": "llama-3-2-90b",
    "meta-llama/Llama-3.3-70B-Instruct (Vertex AI)": "llama-3-3-70b-instruct",
    "Qwen/Qwen2.5-VL-72B-Instruct (API)": "qwen2-5-vl-72b",
    "google/gemma-3-27b-it (GoogleAI API)": "gemma-3-27b",
    "meta-llama/Llama-4-Scout-17B-16E-Instruct (Groq API)": "llama-4-scout",
    "nvidia/Nemotron-4-340B-Instruct (Nvidia API)": "nemotron-4-340b-instruct",
    "DeepSeek-V2 Chat (API)": "deepseek-v2-moe-236b-may-2024",
    "GPT 4o Mini (2024-07-18)": "gpt-4o-mini",
    "Qwen-Turbo (2024-11-01)": "qwen-turbo",
    "Gemini 1.5 Flash 8B (001)": "gemini-1-5-flash-8b",
    "Claude-3 Haiku (20240307)": "claude-3-haiku",
    "GPT-3.5 Turbo (0125)": "gpt-3-5-turbo-jan-2024",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const meta = await fetchJson<{ archived:boolean; config_version:string; row_count:number;
      tasks:{ key:string; label:string; metric:string; few_shot:number; sources:string[] }[] }>(metadata);
    const task = meta.tasks.find(t => t.key === 'enem_challenge');
    if (!meta.archived || meta.config_version !== '1.1.0' || task?.label !== 'ENEM' || task.metric !== 'acc' ||
        task.few_shot !== 3 || !task.sources.includes('https://huggingface.co/datasets/eduagarcia/enem_challenge')) {
      throw Error('Changed ENEM edition or scoring');
    }
    await new Promise(resolve => setTimeout(resolve, 1350));
    const data = parseCsv(gunzipSync(await fetchBytes(feed)).toString('utf8'));
    if (data.length !== 1254 || data.length !== meta.row_count || data.filter(r => r.source === 'baseline').length !== 1) {
      throw Error('Incomplete Open Portuguese snapshot');
    }
    // The catalog maps these short labels to chat or instruct variants. Keep base checkpoints separate.
    const pretrained = new Set([
      'meta-llama/Meta-Llama-3-70B','meta-llama/Meta-Llama-3-8B','NousResearch/Meta-Llama-3-8B',
      'meta-llama/Meta-Llama-3.1-8B','meta-llama/Llama-3.2-3B','google/gemma-2-9b','mosaicml/mpt-7b',
      'Qwen/Qwen-14B','Qwen/Qwen1.5-72B','Qwen/Qwen2-72B','Qwen/Qwen2.5-32B','Qwen/Qwen2.5-72B','Qwen/Qwen2.5-7B',
    ]);
    // Punctuation normalization conflates 1.3B and 13B. Only the opposite size exists for each of these names.
    const separate = new Map([
      ['cerebras/Cerebras-GPT-1.3B','1.3 billion parameters'], ['facebook/opt-13b','13 billion parameters'],
      ['MaziyarPanahi/Mistral-7B-v0.3','MaziyarPanahi checkpoint'], ['alpindale/WizardLM-2-8x22B','alpindale checkpoint'],
    ]);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (r.source === 'baseline' || r.flagged === 'True') continue;
      const number = (v:string) => {
        if (!/^\d+(?:\.\d+)?$/.test(v)) throw Error('Invalid ENEM number');
        return Number(v);
      };
      const hub = r.source === 'hub';
      const score = number(r.enem_challenge);
      if (!['hub','external'].includes(r.source) || !r.display_name || !/^\d{4}-\d\d-\d\d$/.test(r.date) ||
          !r.precision || hub !== !!r.hf_path || r.flagged !== 'False' || score > 100) {
        throw Error('Incomplete ENEM submission');
      }
      const external = r.display_name.replace(/\s*\[\d{4}-\d\d-\d\d\]$/,'').replace(/\s*\[reasoning[^\]]*\]/i,'').trim();
      const variant = pretrained.has(r.hf_path) ? 'pretrained' : separate.get(r.hf_path);
      const model = variant ? r.hf_path + ' (' + variant + ')' : r.hf_path || guardFrontierSnapshot(external);
      const reasoning = r.display_name.match(/\[(reasoning[^\]]*)\]/i)?.[1];
      const revision = r.revision && r.revision !== 'main' ? 'rev: ' + r.revision :
        r.hf_path === 'THUDM/glm-4-9b-chat-hf' ? 'HF format' : '';
      const setting = ['3-shot', hub ? r.precision : 'External', reasoning, revision].filter(Boolean).join(', ');
      const duration = number(r.eval_time);
      const row: LeaderboardRow = {
        model, score, setting, date: r.date, params: number(r.params) || undefined,
        license: r.license && r.license !== '?' ? r.license : undefined,
        open: r.type_name === 'proprietary (closed)' || r.license === 'Proprietary' ? false : r.type_name ? true : undefined,
        link: r.details_url || r.link || undefined,
      };
      if (duration > 0) row.metrics = { suiteTime: duration };
      rows.push(row);
    }
    return checkedRows(rows, 1253, 'ENEM Challenge');
  },
};
export default board;
