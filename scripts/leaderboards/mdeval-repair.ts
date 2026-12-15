// Read just the JSON payload bound to the named tab. Never execute the application bundle.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const task = "automated_program_repair";
const column = "AVG";
const languages: Record<string, string> = {"C":"c","C#":"cSharp","Clisp":"clisp","CPP":"cpp","F#":"fSharp","Go":"go","HTML":"html","JavaScript":"js","Java":"java","JSON":"json","Julia":"julia","Markdown":"md","PHP":"php","Pascal":"pascal","Python":"python","R":"r","Ruby":"ruby","Rust":"rust","Scala":"scala","Swift":"swift"};
const expected = new Set(["o1-preview","o1-mini","GPT-4o-240806","GPT-4o-mini-240718","GPT-4-Turbo-240409","Claude-3.5-sonnet-240620","Claude-3.5-sonnet-241022","Yi-lighting","Doubao-Pro","Qwen2.5-0.5B-Instruct","DS-Coder-1.3B-Instruct","Qwen2.5-1.5B-Instruct","OpenCoder-1.5B-Instruct","Yi-Coder-1.5B-Chat","Qwen2.5-Coder-1.5B-Instruct","Qwen2.5-3B-Instruct","DS-Coder-6.7B-Instruct","CodeQwen1.5-7B-chat","CodeLlama-7B-Instruct","CodeGemma-7B-Instruct","Qwen2.5-7B-Instruct","Qwen2.5-Coder-7B-Instruct","OpenCoder-8B-Instruct","Meta-Llama-3-8B-Instruct","Meta-Llama-3.1-8B-Instruct","Yi-Coder-9B-Chat","Qwen2.5-14B-Instruct","DS-Coder-V2-Lite-Instruct","Starcoder2-Instruct-v0.1","Codestral-v0.1","Qwen2.5-32B-Instruct","Qwen2.5-Coder-32B-Instruct","DS-Coder-33B-Instruct","CodeLlama-34B-Instruct","Meta-Llama-3-70B-Instruct","Meta-Llama-3.1-70B-Instruct","DS-V2.5","DS-V3","Qwen2.5-72B-Instruct","xDebugCoder"]);
const board: Leaderboard = {
  ...{"url":"https://mdeval-code.github.io/leaderboard.html","feed":"https://mdeval-code.github.io/leaderboard.html","headline":"The leaderboard reports pass@1 for the full task. Its overall column can differ from the simple mean of the twenty language percentages.","parts":{"c":{"name":"C","group":"Language","unit":"%","better":"higher"},"cSharp":{"name":"C#","group":"Language","unit":"%","better":"higher"},"clisp":{"name":"CLISP","group":"Language","unit":"%","better":"higher"},"cpp":{"name":"CPP","group":"Language","unit":"%","better":"higher"},"fSharp":{"name":"F#","group":"Language","unit":"%","better":"higher"},"go":{"name":"Go","group":"Language","unit":"%","better":"higher"},"html":{"name":"HTML","group":"Language","unit":"%","better":"higher"},"js":{"name":"JS","group":"Language","unit":"%","better":"higher"},"java":{"name":"Java","group":"Language","unit":"%","better":"higher"},"json":{"name":"Json","group":"Language","unit":"%","better":"higher"},"julia":{"name":"Julia","group":"Language","unit":"%","better":"higher"},"md":{"name":"MD","group":"Language","unit":"%","better":"higher"},"php":{"name":"PHP","group":"Language","unit":"%","better":"higher"},"pascal":{"name":"Pascal","group":"Language","unit":"%","better":"higher"},"python":{"name":"Python","group":"Language","unit":"%","better":"higher"},"r":{"name":"R","group":"Language","unit":"%","better":"higher"},"ruby":{"name":"Ruby","group":"Language","unit":"%","better":"higher"},"rust":{"name":"Rust","group":"Language","unit":"%","better":"higher"},"scala":{"name":"Scala","group":"Language","unit":"%","better":"higher"},"swift":{"name":"Swift","group":"Language","unit":"%","better":"higher"}},"aliases":{"GPT-4o-240806":"gpt-4o-aug-2024","GPT-4o-mini-240718":"gpt-4o-mini","GPT-4-Turbo-240409":"gpt-4-turbo-apr-2024","Claude-3.5-sonnet-240620":"claude-3-5-sonnet","Claude-3.5-sonnet-241022":"claude-3-5-sonnet-october-2024","Meta-Llama-3-8B-Instruct":"llama-3-8b","Meta-Llama-3.1-8B-Instruct":"llama-3-1-8b","Meta-Llama-3.1-70B-Instruct":"llama-3-1-70b-instruct"},"terms":"Liu et al. publish the MdEval leaderboard. The repository labels its data CC BY-SA 4.0. The reader uses only the published aggregate results.","benchmark":"mdeval-repair"},
  async fetch() {
    const page = await fetchText(board.feed, {redirect:'error'});
    const paths = [...page.matchAll(/<script\b[^>]*\bsrc=["'](\.\/static\/js\/main\.[0-9a-f]{8,32}\.js)["']/gi)];
    if (paths.length !== 1) throw new Error('Missing or ambiguous MdEval application');
    const src = new URL(paths[0][1], board.feed);
    if (src.origin !== 'https://mdeval-code.github.io') throw new Error('Unexpected MdEval origin');
    const js = await fetchText(src.href, {redirect:'error'});
    const tabs = [...js.matchAll(/args:\[([A-Za-z_$][\w$]*),"([a-z_]+)"\]/g)].filter(m => m[2] === task);
    if (tabs.length !== 1) throw new Error('Missing or ambiguous MdEval task');
    const data = [...js.matchAll(/\b([A-Za-z_$][\w$]*)=JSON\.parse\('(\{"performances":\[[^']+)'\)/g)];
    const selected = data.filter(m => m[1] === tabs[0][1]);
    if (data.length !== 3 || selected.length !== 1) throw new Error('Review MdEval tab bindings');
    const source = selected[0][2];
    const raw = JSON.parse(source);
    if (JSON.stringify(raw) !== source || Object.keys(raw).sort().join(',') !== 'date_marks,models,performances') {
      throw new Error('MdEval schema changed');
    }
    if (!Array.isArray(raw.performances) || !Array.isArray(raw.models) || raw.performances.length !== expected.size || raw.models.length !== expected.size) {
      throw new Error('Check new or missing MdEval results');
    }
    const numeric = (v: unknown) => {
      if (typeof v !== 'string' || !/^(?:0|[1-9]\d?|100)(?:\.\d+)?$/.test(v) || Number(v) > 100) {
        throw new Error('Invalid MdEval percentage');
      }
      return Number(v);
    };
    const output: LeaderboardRow[] = [];
    const seen = new Set<string>();
    const schema = ['model',column,...Object.keys(languages)].sort().join('|');
    for (const [pos, row] of raw.performances.entries()) {
      if (Object.keys(row).sort().join('|') !== schema || typeof row.model !== 'string' ||
          Object.keys(raw.models[pos]).join() !== 'model_name' || raw.models[pos].model_name !== row.model) {
        throw new Error('Review MdEval row and column metadata');
      }
      const model = row.model.trim();
      if (!expected.has(model) || seen.has(model)) throw new Error('Review duplicate or unknown MdEval model');
      seen.add(model);
      const metrics = Object.fromEntries(Object.entries(languages).map(([col,key]) => [key,numeric(row[col])]));
      const score = numeric(row[column]);
      if (score < Math.min(...Object.values(metrics)) || score > Math.max(...Object.values(metrics))) {
        throw new Error('MdEval overall outside the language range');
      }
      output.push({model,score,metrics});
    }
    return output;
  },
};

export default board;
