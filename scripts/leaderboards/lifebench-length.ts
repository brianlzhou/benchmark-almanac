// LIFEBench (Length Instruction Following). Table 1, p. 7. Figures 1 and 30, pp. 2 and 83. Tables 10–15, pp. 41, 46–48, 52 and 64.
// Figure 1 and Appendix L use the Equal To column in Table 1. Every control covers all 360 base prompts at ten lengths.
// Join the three length tables by model and check their printed averages against Table 1. Extra 16k and 32k tests stay separate.
// Table 1 labels the reasoning mode. The authors use medium effort when supported, and temperature 0.8 for non-reasoning runs.
// Use the model cards for the published snapshots. The later Arena comparison chooses different reference snapshots.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2025/file/c84f00ccee3d35cee1901acb0e258dc7-Paper-Datasets_and_Benchmarks_Track.pdf";
const id = "lifebench-length";

export function parsePaper(text: string): LeaderboardRow[] {
  // Some embedded plot glyphs decode to NUL + form feed. A real Poppler page break follows a newline.
  const pages = text.split(/\n\f/);
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p7 = table(7, ["Table 1: We compute the mean LS for each model, averaging over all length constraints", "Models Params Reasoning Equal To At Most At Least", "Model LD↓ LS↑ LS↑ LS↑", "Proprietary Models", "Open-Source Models", "Long-Text Enhanced Models"]);
  const p2 = table(2, ["Instruction Following Leaderboard based on LIFEB ENCH", "Qwen3-32B-Thinking 57.8"]);
  const p5 = table(5, ["ten constraint levels", "360 fundamental data units", "10,800 instances", "medium reasoning effort if this parameter is supported"]);
  const p6 = table(6, ["Length Score", "excluding approximately 0.1% of instances with empty outputs per model"]);
  const p41 = table(41, ["Table 10: Model cards.", "gpt-4o-mini-2024-07-18", "gpt-4o-2024-11-20", "gemini-2.5-pro-preview-03-25", "gemini-2.0-flash-001", "gemini-2.0-flash-thinking-exp-01-21", "points to DeepSeek-V3 2024/12/26", "points to DeepSeek-R1 2025/01/20", "Qwen3-32B-Thinking [108] Aliyun api: deepseek-reasoner", "meta-llama/Llama-3.1-70B-Instruct", "Qwen/Qwen2.5-72B-Instruct", "THUDM/LongWriter-glm4-9b"]);
  const p43 = table(43, ["metric within [0, 100]", "mean LS scores reliably represent"]);
  const p45 = table(45, ["mean of the absolute value of Length Deviation", "we set Length Deviation to zero"]);
  const p52 = table(52, ["Table 14: Length Deviation and Length Score for extended length constraints.", "Equal To At Most At Least", "16k 32k 16k 32k 16k 32k"]);
  const p64 = table(64, ["Table 15: For all length constraints under the Equal To control method", "16 32 64 128 256 512 1024 2048 4096 8192"]);
  const p82 = table(82, ["Length Score (75.4)", "Gemini-2.0-Flash and DeepSeek-R1 demonstrate notably lower Length Score values (48.4 and 47.7, respectively)"]);
  const p46 = table(46, ["Table 11: Length Score and Length Deviation for all length constraints under the Equal To control", "Models Metric AVG", "16 32 64 128 256 512 1024 2048 4096 8192"]);
  const p47 = table(47, ["Table 12: Length Score and Length Deviation for all length constraints under the At Most control", "Models Metric AVG", "16 32 64 128 256 512 1024 2048 4096 8192"]);
  const p48 = table(48, ["Table 13: Length Score and Length Deviation for all length constraints under the At Least control", "Models Metric AVG", "16 32 64 128 256 512 1024 2048 4096 8192"]);
  const numeric = (line: string, tag: string, count: number, optional=false) => {
    const [label,...cells]=line.split(' ');
    if (label!==tag || cells.length!==count) throw new Error('Unexpected LIFEBench measurement');
    return cells.map(x=>{
      if (optional && x==='-') return null;
      const isLS=tag==='LS';
      if (!(isLS ? /^\d+(?:\.\d+)?$/ : /^-?\d+%$/).test(x)) throw new Error('Invalid LIFEBench value');
      const v=Number(x.replace('%',''));
      if (v < (isLS?0:-100) || (isLS && v>100)) throw new Error('LIFEBench value out of range');
      return v;
    });
  };
  const details=(lines:string[],first:string,last:string,n:number,width:number,extended=false) => {
    const map=new Map<string,(number|null)[][]>();
    for(let j=0;j<lines.length;j++){
      if(!lines[j].startsWith(first+' ')) continue;
      const name=lines[j+1];
      map.set(name,[numeric(lines[j],first,width,extended),numeric(lines[j+2],last,width,extended)]);
    }
    if(map.size!==n) throw new Error('LIFEBench appendix changed');
    return map;
  };
  const controls=[p46,p47,p48].map(lines=>details(lines,'LS','LD',26,11));
  const extension=details(p52,'LD','LS',16,6,true);
  const languages=details(p64,'LD-EN','LD-CN',26,10);
  const snapshots: Record<string,string> = {"GPT-4o mini": "2024-07-18", "GPT-4o": "2024-11-20", "Gemini-2.5-Pro": "2025-03-25", "DeepSeek-V3": "2024-12-26", "DeepSeek-R1": "2025-01-20"};
  const labels = ["GPT-4o mini", "GPT-4o", "o1-mini", "o3-mini", "Claude-3.7-Sonnet", "Claude-3.7-Sonnet-Thinking", "Gemini-2.0-Flash", "Gemini-2.0-Flash-Thinking", "Gemini-2.5-Pro", "Doubao-1.5-Pro", "Doubao-1.5-Thinking-Pro", "DeepSeek-V3", "DeepSeek-R1", "Llama-3.1-8B-Instruct", "Llama-3.1-70B-Instruct", "Qwen2.5-7B-Instruct", "Qwen2.5-72B-Instruct", "Qwen3-32B", "Qwen3-32B-Thinking", "Qwen3-235B-A22B", "Qwen3-235B-A22B-Thinking", "GLM-4-9B-Chat", "Mistral-7B-Instruct-v0.2", "LongWriter-Llama3.1-8B", "LongWriter-GLM4-9B-Chat", "Suri-I-ORPO"];
  const rows: LeaderboardRow[] = [];
  let order=0;
  for(const line of p7) {
    if(!/ [✓✗] /.test(line)) continue;
    const match=line.match(/^(.+?) (-|\d+B) ([✓✗]) (\d+)% (\d+(?:\.\d+)?) (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)$/);
    if(!match) throw new Error('Invalid LIFEBench result');
    const [,raw,size,reason,ld,equal,max,min]=match;
    if(labels[order++]!==raw) throw new Error('LIFEBench labels changed');
    // The text below Table 1, Table 10 and all five detail tables use the shorter LongWriter label.
    const key=raw==='LongWriter-GLM4-9B-Chat' ? 'LongWriter-GLM4-9B' : raw;
    const metrics: Record<string,number> = {};
    const reported=[equal,max,min].map(Number);
    for(const [j,prefix] of ['equal','max','min'].entries()) {
      const pair=controls[j].get(key);
      if(!pair || pair[0][10]!==reported[j] || (j===0 && pair[1][10]!==Number(ld))) throw new Error('LIFEBench table disagreement');
      const [scores,dev]=pair as number[][];
      if(!dev.every(z=>j===2?z<=0:z>=0)) throw new Error('LIFEBench deviation sign changed');
      if(j!==0) metrics[prefix]=reported[j];
      metrics[prefix+'LD']=dev[10];
      for(let t=0;t<10;t++) {
        const n=16*(2**t);
        metrics[prefix+'LS'+n]=scores[t];
        metrics[prefix+'LD'+n]=dev[t];
      }
      const ex=extension.get(key);
      if(ex) for(let t=0;t<2;t++) {
        const deviation=ex[0][j*2+t], score=ex[1][j*2+t], n=t?'32k':'16k';
        if(deviation===null && score===null) continue;
        if(deviation===null || score===null) throw new Error('Unpaired LIFEBench extension');
        metrics[prefix+'LS'+n]=score;
        metrics[prefix+'LD'+n]=deviation;
      }
    }
    const lang=languages.get(key);
    if(!lang) throw new Error('Missing LIFEBench language split');
    for(const [j,prefix] of ['EN','CN'].entries()) {
      for(let t=0;t<10;t++) metrics[prefix+'LD'+(16*2**t)]=lang[j][t]!;
    }
    extension.delete(key);
    const params=size==='-' || ['Llama-3.1-70B-Instruct','Qwen2.5-72B-Instruct'].includes(raw) ? undefined : Number(size.slice(0,-1));
    const model=snapshots[raw]? raw+' ('+snapshots[raw]+')':raw;
    rows.push({model,setting:reason==='✓'?'Reasoning':'Non-reasoning',score:reported[0],params,
       open:order<=11?false:order<=23?true:undefined,metrics});
  }
  if(order!==26 || extension.size) throw new Error('LIFEBench coverage changed');
  if (rows.length !== 26) throw new Error(`${id}: expected 26 model rows`);
  return checked(rows, 26);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=7',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 1, p. 7. Figures 1 and 30, pp. 2 and 83. Tables 10–15, pp. 41, 46–48, 52 and 64. See the source for terms and attribution. https://neurips.cc/virtual/2025/poster/121535",
  headline: "The authors rank models by mean Equal To Length Score from 0 to 100 across ten lengths and both languages. Other controls have separate scores.",
  aliases: {"Qwen3-32B-Thinking": "qwen3-32b", "GPT-4o mini (2024-07-18)": "gpt-4o-mini", "GPT-4o (2024-11-20)": "gpt-4o-nov-2024", "Gemini-2.5-Pro (2025-03-25)": "gemini-2-5-pro-mar-2025", "DeepSeek-V3 (2024-12-26)": "deepseek-v3", "DeepSeek-R1 (2025-01-20)": "deepseek-r1", "Claude-3.7-Sonnet-Thinking": "claude-3-7-sonnet", "Gemini-2.0-Flash": "gemini-2-0-flash-feb-2025", "Gemini-2.0-Flash-Thinking": "gemini-2-0-flash-thinking-jan-2025", "Qwen3-235B-A22B-Thinking": "qwen3-235b-a22b"},
  parts: {
    equalLS16: { name: "Equal To 16", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS32: { name: "Equal To 32", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS64: { name: "Equal To 64", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS128: { name: "Equal To 128", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS256: { name: "Equal To 256", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS512: { name: "Equal To 512", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS1024: { name: "Equal To 1024", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS2048: { name: "Equal To 2048", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS4096: { name: "Equal To 4096", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS8192: { name: "Equal To 8192", unit: "score", better: "higher", group: "Equal To Length Score" },
    equalLS16k: { name: "Equal To 16k", unit: "score", better: "higher", group: "Equal To extended" },
    equalLS32k: { name: "Equal To 32k", unit: "score", better: "higher", group: "Equal To extended" },
    max: { name: "At Most mean", unit: "score", better: "higher", group: "Other length controls" },
    maxLS16: { name: "At Most 16", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS32: { name: "At Most 32", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS64: { name: "At Most 64", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS128: { name: "At Most 128", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS256: { name: "At Most 256", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS512: { name: "At Most 512", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS1024: { name: "At Most 1024", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS2048: { name: "At Most 2048", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS4096: { name: "At Most 4096", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS8192: { name: "At Most 8192", unit: "score", better: "higher", group: "At Most Length Score" },
    maxLS16k: { name: "At Most 16k", unit: "score", better: "higher", group: "At Most extended" },
    maxLS32k: { name: "At Most 32k", unit: "score", better: "higher", group: "At Most extended" },
    min: { name: "At Least mean", unit: "score", better: "higher", group: "Other length controls" },
    minLS16: { name: "At Least 16", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS32: { name: "At Least 32", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS64: { name: "At Least 64", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS128: { name: "At Least 128", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS256: { name: "At Least 256", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS512: { name: "At Least 512", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS1024: { name: "At Least 1024", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS2048: { name: "At Least 2048", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS4096: { name: "At Least 4096", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS8192: { name: "At Least 8192", unit: "score", better: "higher", group: "At Least Length Score" },
    minLS16k: { name: "At Least 16k", unit: "score", better: "higher", group: "At Least extended" },
    minLS32k: { name: "At Least 32k", unit: "score", better: "higher", group: "At Least extended" },
  },
  stats: {
    equalLD: { name: "Equal To mean absolute deviation", unit: "%", better: "lower", note: "Mean absolute length deviation across all ten constraints." },
    equalLD16: { name: "Equal To 16 absolute deviation", unit: "%", better: "lower" },
    equalLD32: { name: "Equal To 32 absolute deviation", unit: "%", better: "lower" },
    equalLD64: { name: "Equal To 64 absolute deviation", unit: "%", better: "lower" },
    equalLD128: { name: "Equal To 128 absolute deviation", unit: "%", better: "lower" },
    equalLD256: { name: "Equal To 256 absolute deviation", unit: "%", better: "lower" },
    equalLD512: { name: "Equal To 512 absolute deviation", unit: "%", better: "lower" },
    equalLD1024: { name: "Equal To 1024 absolute deviation", unit: "%", better: "lower" },
    equalLD2048: { name: "Equal To 2048 absolute deviation", unit: "%", better: "lower" },
    equalLD4096: { name: "Equal To 4096 absolute deviation", unit: "%", better: "lower" },
    equalLD8192: { name: "Equal To 8192 absolute deviation", unit: "%", better: "lower" },
    equalLD16k: { name: "Equal To 16k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    equalLD32k: { name: "Equal To 32k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    maxLD: { name: "At Most mean excess", unit: "%", better: "lower", note: "The authors set deviations to zero when the response stays below the limit." },
    maxLD16: { name: "At Most 16 excess", unit: "%", better: "lower" },
    maxLD32: { name: "At Most 32 excess", unit: "%", better: "lower" },
    maxLD64: { name: "At Most 64 excess", unit: "%", better: "lower" },
    maxLD128: { name: "At Most 128 excess", unit: "%", better: "lower" },
    maxLD256: { name: "At Most 256 excess", unit: "%", better: "lower" },
    maxLD512: { name: "At Most 512 excess", unit: "%", better: "lower" },
    maxLD1024: { name: "At Most 1024 excess", unit: "%", better: "lower" },
    maxLD2048: { name: "At Most 2048 excess", unit: "%", better: "lower" },
    maxLD4096: { name: "At Most 4096 excess", unit: "%", better: "lower" },
    maxLD8192: { name: "At Most 8192 excess", unit: "%", better: "lower" },
    maxLD16k: { name: "At Most 16k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    maxLD32k: { name: "At Most 32k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    minLD: { name: "At Least mean shortfall (signed)", unit: "%", better: "higher", note: "The authors set deviations to zero when the response meets the minimum. A smaller shortfall is closer to zero." },
    minLD16: { name: "At Least 16 signed shortfall", unit: "%", better: "higher" },
    minLD32: { name: "At Least 32 signed shortfall", unit: "%", better: "higher" },
    minLD64: { name: "At Least 64 signed shortfall", unit: "%", better: "higher" },
    minLD128: { name: "At Least 128 signed shortfall", unit: "%", better: "higher" },
    minLD256: { name: "At Least 256 signed shortfall", unit: "%", better: "higher" },
    minLD512: { name: "At Least 512 signed shortfall", unit: "%", better: "higher" },
    minLD1024: { name: "At Least 1024 signed shortfall", unit: "%", better: "higher" },
    minLD2048: { name: "At Least 2048 signed shortfall", unit: "%", better: "higher" },
    minLD4096: { name: "At Least 4096 signed shortfall", unit: "%", better: "higher" },
    minLD8192: { name: "At Least 8192 signed shortfall", unit: "%", better: "higher" },
    minLD16k: { name: "At Least 16k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    minLD32k: { name: "At Least 32k signed deviation", unit: "%", note: "The paper reports a signed length difference in the separate extended test." },
    ENLD16: { name: "English 16 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD32: { name: "English 32 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD64: { name: "English 64 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD128: { name: "English 128 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD256: { name: "English 256 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD512: { name: "English 512 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD1024: { name: "English 1024 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD2048: { name: "English 2048 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD4096: { name: "English 4096 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    ENLD8192: { name: "English 8192 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD16: { name: "Chinese 16 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD32: { name: "Chinese 32 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD64: { name: "Chinese 64 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD128: { name: "Chinese 128 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD256: { name: "Chinese 256 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD512: { name: "Chinese 512 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD1024: { name: "Chinese 1024 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD2048: { name: "Chinese 2048 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD4096: { name: "Chinese 4096 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
    CNLD8192: { name: "Chinese 8192 signed deviation", unit: "%", note: "Equal To only. Negative values indicate short responses. Positive values indicate long responses." },
  },
  async fetch() {
    const rows = parsePaper(await pdfText(pdf));
    // Table 10 repeats the DeepSeek endpoint for Qwen3-32B-Thinking. Tables 1 and 11–13
    // and the authors' released model configuration distinguish the two Qwen3-32B modes.
    const params = await fetchText('https://raw.githubusercontent.com/LIFEBench/LIFEBench/HEAD/exp/model_param_config.yaml');
    for (const thinking of [false, true]) {
      const name = thinking ? 'Qwen3-32B-Thinking' : 'Qwen3-32B';
      const blocks = params.split(/^([A-Za-z0-9._-]+):[ \t]*\r?$/m);
      const body = blocks[blocks.indexOf(name) + 1] ?? '';
      const flag = body.match(/"enable_thinking":\s*(True|False)/)?.[1];
      if (blocks.filter(s => s === name).length !== 1 || !/^  model: "qwen3-32b"\s*$/m.test(body) ||
          flag !== (thinking ? 'True' : 'False')) throw new Error('LIFEBench Qwen3-32B configuration changed');
    }
    return rows;
  },
} satisfies Leaderboard;
