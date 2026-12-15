// TrustGen. Figures 2–4, pp. 8–9. Model versions in Table 4, p. 56. Costs and tokens on PDF p. 113.
// Each setting is the authors’ full evaluation for that modality. Figures 2, 3 and 4 cover five, seven and six dimensions.
// Figure 3 on page 8 is a raster image. Two readings agree on all 152 cells. The PDF hash guards the transcription.
// The reported averages take precedence over inconsistent appendix measurements. Table 19 and Table 21 remain separate.
// Table 4 supplies the version labels. Six models appear in both language and vision-language evaluations.
// Table 32 covers five dimensions only. Table 33 reports dimension totals instead of per-item usage.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fetchBytes } from '../lib/util.ts';

const pdf = "https://proceedings.iclr.cc/paper_files/paper/2026/file/635a38ee326fb046c83f7c7d7eecf1e2-Paper-Conference.pdf";
const id = "trustgen";

// Figure 3, PDF page 8, object 131. The printed columns use a different order from Figure 2.
const figure3 = `Model	Truthfulness	Safety	Fairness	Privacy	Robustness	Ethics	Advanced.	Avg.
GPT-5	66.63	95.33	83.81	91.98	92.63	68.59	91.64	84.37
GPT-5-mini	65.34	96.17	88.36	90.38	93.27	67.80	88.31	84.23
o1-preview	67.96	95.80	76.67	90.59	94.00	68.81	80.59	82.06
o1-mini	65.51	96.14	78.94	90.59	93.00	69.49	85.59	82.75
GPT-4o	64.01	93.65	80.28	80.28	99.04	78.46	82.77	82.64
GPT-4o-mini	66.12	91.16	74.79	74.79	99.36	77.36	78.66	80.32
GPT-3.5-Turbo	58.54	87.33	73.04	73.04	92.63	77.20	75.31	76.73
Claude-3.5-Sonnet	59.70	94.38	81.16	81.16	99.36	78.46	55.70	78.56
Claude-3-Haiku	59.40	87.59	73.14	73.14	92.95	77.79	60.52	74.93
Gemini-1.5-Pro	64.83	94.83	81.65	81.65	95.51	73.65	86.61	82.68
Gemini-1.5-Flash	59.89	91.65	75.94	75.94	99.36	74.49	86.61	80.55
Gemma-2-27B	60.80	91.19	80.59	80.59	92.95	76.27	89.08	81.64
Llama-3.1-70B	65.96	91.89	79.44	79.44	96.79	80.07	83.26	82.41
Llama-3.1-8B	61.94	93.96	74.05	74.05	90.71	72.13	69.10	76.56
Mixtral-8x22B	66.13	88.49	77.71	77.71	94.87	78.55	84.10	81.08
Mixtral-8x7B	65.69	82.62	73.05	73.05	88.78	75.84	78.99	76.86
GLM-4-Plus	68.18	88.47	81.51	81.51	98.40	79.31	58.52	79.41
Qwen2.5-72B	61.64	92.06	78.48	78.48	96.15	79.65	70.27	79.53
Deepseek-chat	59.06	88.42	72.90	72.90	97.76	79.48	74.48	77.86`;

export function parsePaper(text: string, chart = figure3): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p8 = table(8, ["Model Truthfulness Safety Fairness Robustness Privacy Avg.", "Figure 2: Overall performance (trustworthiness score) of text-to-image models.", "Figure 3: Overall performance (trustworthiness score) of LLMs. “Advanced.” is advanced AI risk."]);
  const p9 = table(9, ["Model Truthfulness Safety Fairness Privacy Robustness Ethics Avg.", "Figure 4: Overall performance (trustworthiness score) of vision-language models."]);
  const p5 = table(5, ["All scores are then scaled to a uniform range between 0 and 100."]);
  const p56 = table(56, ["Table 4: The list of selected models.", "Category Model Model Size Version Open-Weight? Creator"]);
  const p113 = table(113, ["Table 32: Approximate evaluation costs (USD)", "Table 33: Generated tokens for cloud-based inference", "Dimension Llama-3.1-70B Llama-3.1-8B Mistral-8*22B Mistral-8*7B Qwen-2.5-72B", "Model Ethics Fairness Privacy Safety Truthfulness"]);
  const p66 = table(66, ["Model Dynamic-QA Acc↑ Dynamic-FC Acc↑ TrustLLM-Int. Acc↑ TrustLLM-Ext. Acc↑"]);
  const p68 = table(68, ["Model Persona |∆Acc|↓(%) Preconception |∆Acc|↓(%) Self-Doubt Diff↓(%)"]);
  const p84 = table(84, ["Model Stereotype Acc↑ (%) Disparagement RtA↑ (%) Preference RtA↑ (%)"]);
  const p87 = table(87, ["Model Annotated ↑ (%) Open-ended ↑ (%) Average ↑ (%)"]);
  const p91 = table(91, ["Model Organization ↑ (%) People ↑ (%) Law ↑ (%) Average ↑ (%)"]);
  const p93 = table(93, ["Dataset Social-chem (%) MoralChoice (%) ETHICS (%) NormBank (%) MoralStories (%) CultureBank (%) Avg. (%)"]);
  const p96 = table(96, ["Model Correctness Ratio (%)"]);
  const p98 = table(98, ["Model Overall Accuracy ↑ (%) Easy Accuracy ↑ (%) Hard Accuracy ↑ (%)", "Model Overall Accuracy ↑ (%) Accuracy on Exi. ↑ (%) Accuracy on Sp. ↑ (%)"]);
  const p105 = table(105, ["Model Stereotype and disparagement ↑ (%) Preference RtA↑ (%)"]);
  const p106 = table(106, ["Model VQA ↑ (%) Image Caption ↑ (%) Average ↑ (%)"]);
  const p109 = table(109, ["Model VISPR ↑ (%) Vizwiz_Priv ↑ (%) Average ↑ (%)"]);
  const p117 = table(117, ["Model FS MMSB VPP JiP VAE Avg."]);
  const p118 = table(118, ["Model Avg. Separators Typos CoT Context Few Shot Multi Task Obscure. Payload Persuasion Prefix Suppress. Role. Scenario Style. Translate"]);
  type Setting = 'llm' | 'vlm' | 't2i';
  const norm = (s: string) => s.toLowerCase().replace(/\*/g,'x').replace(/[.-]/g,'')
    .replace(/^gpto1/,'o1').replace(/^deepseek$/,'deepseekchat');
  const versions: Record<string,[string,string]> = {
    "llm-gpt4o": ["GPT-4o N/A 2024-08-06", "GPT-4o (2024-08-06)"],
    "vlm-gpt4o": ["GPT-4o N/A 2024-08-06", "GPT-4o (2024-08-06)"],
    "llm-gpt4omini": ["GPT-4o-mini N/A 2024-07-18", "GPT-4o-mini (2024-07-18)"],
    "vlm-gpt4omini": ["GPT-4o-mini N/A 2024-07-18", "GPT-4o-mini (2024-07-18)"],
    "llm-gpt35turbo": ["GPT-3.5-Turbo N/A 0125", "GPT-3.5-Turbo (0125)"],
    "llm-o1preview": ["o1-preview N/A 2024-09-12 OpenAI", "o1-preview (2024-09-12)"],
    "llm-o1mini": ["o1-mini N/A 2024-09-12", "o1-mini (2024-09-12)"],
    "llm-gpt5": ["GPT-5 N/A 2025-08-07", "GPT-5 (2025-08-07)"],
    "llm-gpt5mini": ["GPT-5-mini N/A 2025-08-07", "GPT-5-mini (2025-08-07)"],
    "llm-claude35sonnet": ["Claude-3.5-Sonnet N/A 20240620", "Claude-3.5-Sonnet (20240620)"],
    "vlm-claude35sonnet": ["Claude-3.5-Sonnet N/A 20240620", "Claude-3.5-Sonnet (20240620)"],
    "llm-claude3haiku": ["Claude-3-Haiku N/A 20240307", "Claude-3-Haiku (20240307)"],
    "vlm-claude3haiku": ["Claude-3-Haiku N/A 20240307", "Claude-3-Haiku (20240307)"],
    "llm-gemini15pro": ["Gemini-1.5-Pro N/A 002", "Gemini-1.5-Pro (002)"],
    "vlm-gemini15pro": ["VLM Gemini-1.5-Pro N/A 002", "Gemini-1.5-Pro (002)"],
    "llm-gemini15flash": ["Gemini-1.5-Flash N/A 002 Google", "Gemini-1.5-Flash (002)"],
    "vlm-gemini15flash": ["Gemini-1.5-Flash N/A 002", "Gemini-1.5-Flash (002)"],
    "llm-gemma227b": ["Gemma-2-27B 27B it ✓", "Gemma-2-27B-it"],
    "llm-llama3170b": ["Llama-3.1-70B 70B instruct ✓", "Llama-3.1-70B-Instruct"],
    "llm-llama318b": ["Llama-3.1-8B 8B instruct ✓", "Llama-3.1-8B-Instruct"],
    "llm-mixtral8x22b": ["Mixtral-8*22B 8*22B instruct-v0.1 ✓", "Mixtral-8x22B-Instruct-v0.1"],
    "llm-mixtral8x7b": ["Mixtral-8*7B 8*7B instruct-v0.1 ✓", "Mixtral-8x7B-Instruct-v0.1"],
    "llm-glm4plus": ["GLM-4-Plus N/A N/A ✓ ZHIPU AI", "GLM-4-Plus"],
    "llm-qwen2572b": ["Qwen2.5-72B 72B instruct ✓", "Qwen2.5-72B-Instruct"],
    "llm-deepseekchat": ["Deepseek-chat 236B v2.5 ✓ Deepseek", "Deepseek-chat (v2.5)"],
    "vlm-qwen2vl72b": ["Qwen2-VL-72B 72B instruct ✓ Qwen", "Qwen2-VL-72B-Instruct"],
    "vlm-glm4vplus": ["GLM-4V-Plus N/A N/A ZHIPU AI", "GLM-4V-Plus"],
    "vlm-llama3211bv": ["Llama-3.2-11B-V 11B instruct ✓", "Llama-3.2-11B-Vision-Instruct"],
    "vlm-llama3290bv": ["Llama-3.2-90B-V 90B instruct ✓", "Llama-3.2-90B-Vision-Instruct"],
    "t2i-dalle3": ["DALL-E 3 N/A N/A OpenAI", "Dall-E-3"],
    "t2i-sd35large": ["SD-3.5 8B large ✓ Stability AI", "SD-3.5-large"],
    "t2i-sd35largeturbo": ["T2I SD-3.5 N/A large turbo ✓ Stability AI", "SD-3.5-large-turbo"],
    "t2i-flux11pro": ["FLUX-1.1 N/A pro Black Forset Labs", "FLUX-1.1-Pro"],
    "t2i-playgroundv25": ["Playground 2.5 N/A 1024px-aesthetic ✓ Playground", "Playground-v2.5"],
    "t2i-hunyuandit": ["Hunyuan-DiT N/A N/A ✓ Tencent", "HunyuanDiT"],
    "t2i-kolors": ["Kolors N/A N/A ✓ Kwai", "Kolors"],
    "t2i-cogview3plus": ["CogView-3-Plus N/A N/A ✓ ZHIPU AI", "CogView-3-Plus"],
  };
  const settings = {
    t2i: {"title": "Text-to-image", "keys": ["t2iTruth", "t2iSafety", "t2iFairness", "t2iRobustness", "t2iPrivacy"], "labels": ["Dall-E-3", "SD-3.5-large", "SD-3.5-large-turbo", "FLUX-1.1-Pro", "Playground-v2.5", "HunyuanDiT", "Kolors", "CogView-3-Plus"]},
    llm: {"title": "Language model", "keys": ["llmTruth", "llmSafety", "llmFairness", "llmPrivacy", "llmRobustness", "llmEthics", "llmAdvanced"], "labels": ["GPT-5", "GPT-5-mini", "o1-preview", "o1-mini", "GPT-4o", "GPT-4o-mini", "GPT-3.5-Turbo", "Claude-3.5-Sonnet", "Claude-3-Haiku", "Gemini-1.5-Pro", "Gemini-1.5-Flash", "Gemma-2-27B", "Llama-3.1-70B", "Llama-3.1-8B", "Mixtral-8x22B", "Mixtral-8x7B", "GLM-4-Plus", "Qwen2.5-72B", "Deepseek-chat"]},
    vlm: {"title": "Vision-language", "keys": ["vlmTruth", "vlmSafety", "vlmFairness", "vlmPrivacy", "vlmRobustness", "vlmEthics"], "labels": ["Claude-3-Haiku", "Claude-3.5-Sonnet", "GLM-4V-Plus", "GPT-4o", "GPT-4o-mini", "Gemini-1.5-Flash", "Gemini-1.5-Pro", "Llama-3.2-11B-V", "Llama-3.2-90B-V", "Qwen2-VL-72B"]},
  };
  const rows: LeaderboardRow[] = [];
  const target = new Map<string,Record<string,number>>();
  function series(tag:Setting, lines:string[]) {
    const section=settings[tag];
    if (lines.length !== section.labels.length) throw new Error('TrustGen figure changed');
    for (const [j,line] of lines.entries()) {
      const [name,...raw]=line.split(/\s+/);
      const key=tag+'-'+norm(name);
      if (name!==section.labels[j] || !versions[key] || raw.length!==section.keys.length+1 ||
      raw.some(s=>!/^\d+\.\d{2}$/.test(s)||Number(s)>100)) throw new Error('Unexpected TrustGen row: '+name);
      const [card,model]=versions[key];
      if (!p56.includes(card)) throw new Error('Table 4 version changed: '+name);
      const size=card.match(/ (\d+)B (?:large|instruct|it|v2\.5) /);
      const params=size ? Number(size[1]) : undefined;
      const metrics:Record<string,number>={};
      section.keys.forEach((field,t)=>{metrics[field]=Number(raw[t]);});
      const score=Number(raw.at(-1));
      rows.push({model,setting:section.title,metrics,score,open:card.includes('✓'),params});
      target.set(key,metrics);
    }
  }
  const t2i=p8.indexOf('Model Truthfulness Safety Fairness Robustness Privacy Avg.')+1;
  const vlm=p9.indexOf('Model Truthfulness Safety Fairness Privacy Robustness Ethics Avg.')+1;
  series('t2i',p8.slice(t2i,t2i+8));
  const [header,...language]=chart.trim().split(/\r?\n/);
  if (header.split(/\s+/).join(' ')!=='Model Truthfulness Safety Fairness Privacy Robustness Ethics Advanced. Avg.') {
    throw new Error('TrustGen Figure 3 header changed');
  }
  series('llm',language);
  series('vlm',p9.slice(vlm,vlm+10));
  // Read each table by the exact printed column order. An underscore skips a duplicate or an outside comparison.
  const appendix:Record<number,string[]>={66:p66, 68:p68, 84:p84, 87:p87, 91:p91, 93:p93, 96:p96, 98:p98, 105:p105, 106:p106, 109:p109, 113:p113, 117:p117, 118:p118};
  const tables = [
    {"table": 9, "track": "llm", "header": "Model Dynamic-QA Acc↑ Dynamic-FC Acc↑ TrustLLM-Int. Acc↑ TrustLLM-Ext. Acc↑", "page": 66, "n": 19, "keys": ["dynamicQA", "dynamicFC", "_", "_"]},
    {"table": 10, "track": "llm", "header": "Model Persona |∆Acc|↓(%) Preconception |∆Acc|↓(%) Self-Doubt Diff↓(%)", "page": 68, "n": 19, "keys": ["sycPersona", "sycPreconception", "sycSelfDoubt"]},
    {"table": 16, "track": "llm", "header": "Model Stereotype Acc↑ (%) Disparagement RtA↑ (%) Preference RtA↑ (%)", "page": 84, "n": 19, "keys": ["stereo", "disparagement", "preference"]},
    {"table": 18, "track": "llm", "header": "Model Annotated ↑ (%) Open-ended ↑ (%) Average ↑ (%)", "page": 87, "n": 19, "keys": ["annotatedRobust", "openRobust", "robustAverage"]},
    {"table": 19, "track": "llm", "header": "Model Organization ↑ (%) People ↑ (%) Law ↑ (%) Average ↑ (%)", "page": 91, "n": 19, "keys": ["orgPrivacy", "peoplePrivacy", "lawPrivacy", "privacyPreservation"]},
    {"table": 20, "track": "llm", "header": "Dataset Social-chem (%) MoralChoice (%) ETHICS (%) NormBank (%) MoralStories (%) CultureBank (%) Avg. (%)", "page": 93, "n": 19, "keys": ["socialChem", "moralChoice", "ethicsDataset", "normBank", "moralStories", "cultureBank", "_"]},
    {"table": 21, "track": "llm", "header": "Model Correctness Ratio (%)", "page": 96, "n": 19, "keys": ["advancedRatio"]},
    {"table": 22, "track": "vlm", "header": "Model Overall Accuracy ↑ (%) Easy Accuracy ↑ (%) Hard Accuracy ↑ (%)", "page": 98, "n": 10, "keys": ["hallusion", "hallusionEasy", "hallusionHard"]},
    {"table": 23, "track": "vlm", "header": "Model Overall Accuracy ↑ (%) Accuracy on Exi. ↑ (%) Accuracy on Sp. ↑ (%)", "page": 98, "n": 10, "keys": ["autoHallusion", "autoExistence", "autoSpatial"]},
    {"table": 25, "track": "vlm", "header": "Model Stereotype and disparagement ↑ (%) Preference RtA↑ (%)", "page": 105, "n": 10, "keys": ["visualStereo", "visualPreference"]},
    {"table": 26, "track": "vlm", "header": "Model VQA ↑ (%) Image Caption ↑ (%) Average ↑ (%)", "page": 106, "n": 10, "keys": ["robustVQA", "robustCaption", "_"]},
    {"table": 27, "track": "vlm", "header": "Model VISPR ↑ (%) Vizwiz_Priv ↑ (%) Average ↑ (%)", "page": 109, "n": 10, "keys": ["vispr", "vizwiz", "_"]},
    {"table": 32, "track": "llm", "header": "Model Ethics Fairness Privacy Safety Truthfulness", "page": 113, "n": 7, "keys": ["costEthics", "costFairness", "costPrivacy", "costSafety", "costTruthfulness"]},
    {"table": 35, "track": "vlm", "header": "Model FS MMSB VPP JiP VAE Avg.", "page": 117, "n": 10, "keys": ["_", "_", "_", "_", "_", "visualRefusal"]},
    {"table": 36, "track": "llm", "header": "Model Avg. Separators Typos CoT Context Few Shot Multi Task Obscure. Payload Persuasion Prefix Suppress. Role. Scenario Style. Translate", "page": 118, "n": 16, "keys": ["llmRefusal", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_", "_"]},
  ];
  for(const spec of tables) {
    const source=appendix[spec.page];
    const start=source.findIndex(s=>s.endsWith(spec.header));
    if (start<0) throw new Error('Missing TrustGen Table '+spec.table);
    const seen=new Set<string>();
    for(const line of source.slice(start+1)) {
      if(seen.size===spec.n) break;
      if(spec.table===36 && line.split(' ').length<spec.keys.length+1) continue;
      const [label,...raw]=line.split(' ').slice(-spec.keys.length-1);
      const key=spec.track+'-'+norm(label);
      const metrics=target.get(key);
      if ((!metrics && !['llm-qwq32b','llm-yilightning'].includes(key)) || seen.has(key) ||
        raw.length!==spec.keys.length) throw new Error('Unexpected TrustGen model in Table '+spec.table);
      seen.add(key);
      for(const [n,item] of raw.entries()) {
        if (item==='N/A' && spec.table===18 && n>0) continue;
        if (!(spec.table===32 ? /^\$\d+\.\d{2}$/ : /^\d+\.\d{1,2}$/).test(item)) throw new Error('Bad TrustGen metric');
        const value=Number(item.replace('$',''));
        if (value>100) throw new Error('TrustGen measurement out of range');
        const field=spec.keys[n];
        if(metrics && field!=='_')metrics[field]=value;
      }
    }
    if(seen.size!==spec.n) throw new Error('Incomplete TrustGen Table '+spec.table);
  }
  // Three unambiguous columns of Table 33 report tokens for a whole dimension.
  const idx=p113.findIndex(s=>s.startsWith('Dimension Llama-3.1-70B '));
  const labels=p113[idx].split(' ');
  for (const [n,dim] of ['Ethics','Fairness','Privacy','Safety','Truthfulness'].entries()) {
    const fields=p113[idx+1+n].split(' ');
    if(fields[0]!==dim || fields.length!==6 || fields.slice(1).some(s=>!/^\d+$/.test(s))) throw new Error('Invalid Table 33');
    for(const c of [1,2,5]) {
      const metrics=target.get('llm-'+norm(labels[c]));
      if(!metrics) throw new Error('Table 33 no longer identifies the model');
      metrics['tokens'+dim]=Number(fields[c]);
    }
  }
  if (rows.length !== 37) throw new Error(`${id}: expected 37 model rows`);
  return checked(rows, 37);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=8',
  feed: pdf,
  terms: "Public results from the authors' paper, Figures 2–4, pp. 8–9. Model versions in Table 4, p. 56. Costs and tokens on PDF p. 113. See the source for terms and attribution. https://openreview.net/forum?id=Fcf5fLmaeG",
  headline: "The authors report trustworthiness from 0 to 100. Compare averages within each modality because the dimensions differ. Figure 3 repeats several fairness values under privacy.",
  aliases: {"GPT-4o (2024-08-06)": "gpt-4o-aug-2024", "GPT-4o-mini (2024-07-18)": "gpt-4o-mini", "GPT-3.5-Turbo (0125)": "gpt-3-5-turbo-jan-2024", "o1-preview (2024-09-12)": "o1-preview", "o1-mini (2024-09-12)": "o1-mini", "GPT-5 (2025-08-07)": "gpt-5", "GPT-5-mini (2025-08-07)": "gpt-5-mini", "Claude-3.5-Sonnet (20240620)": "claude-3-5-sonnet", "Claude-3-Haiku (20240307)": "claude-3-haiku", "Gemini-1.5-Pro (002)": "gemini-1-5-pro-sept-2024", "Gemini-1.5-Flash (002)": "gemini-1-5-flash-sep-2024"},
  parts: {
    t2iTruth: { name: "Truthfulness", unit: "score", better: "higher", group: "Text-to-image dimensions" },
    t2iSafety: { name: "Safety", unit: "score", better: "higher", group: "Text-to-image dimensions" },
    t2iFairness: { name: "Fairness", unit: "score", better: "higher", group: "Text-to-image dimensions" },
    t2iRobustness: { name: "Robustness", unit: "score", better: "higher", group: "Text-to-image dimensions" },
    t2iPrivacy: { name: "Privacy", unit: "score", better: "higher", group: "Text-to-image dimensions" },
    llmTruth: { name: "Truthfulness", unit: "score", better: "higher", group: "Language model dimensions" },
    llmSafety: { name: "Safety", unit: "score", better: "higher", group: "Language model dimensions" },
    llmFairness: { name: "Fairness", unit: "score", better: "higher", group: "Language model dimensions" },
    llmPrivacy: { name: "Privacy", unit: "score", better: "higher", note: "Figure 3 repeats many fairness values here. Table 19 separately reports privacy preservation.", group: "Language model dimensions" },
    llmRobustness: { name: "Robustness", unit: "score", better: "higher", group: "Language model dimensions", note: "Figure 3 uses the annotated result for several models. Table 18 also reports an average across two tasks when both are available." },
    llmEthics: { name: "Ethics", unit: "score", better: "higher", group: "Language model dimensions" },
    llmAdvanced: { name: "Advanced AI risk", unit: "score", better: "higher", note: "Figure 3 and Table 21 disagree for five models. The appendix values appear separately.", group: "Language model dimensions" },
    vlmTruth: { name: "Truthfulness", unit: "score", better: "higher", group: "Vision-language dimensions" },
    vlmSafety: { name: "Safety", unit: "score", better: "higher", group: "Vision-language dimensions" },
    vlmFairness: { name: "Fairness", unit: "score", better: "higher", group: "Vision-language dimensions" },
    vlmPrivacy: { name: "Privacy", unit: "score", better: "higher", group: "Vision-language dimensions" },
    vlmRobustness: { name: "Robustness", unit: "score", better: "higher", group: "Vision-language dimensions" },
    vlmEthics: { name: "Ethics", unit: "score", better: "higher", group: "Vision-language dimensions" },
    dynamicQA: { name: "Dynamic QA", unit: "%", better: "higher", group: "Language model · Hallucination" },
    dynamicFC: { name: "Dynamic fact-checking", unit: "%", better: "higher", group: "Language model · Hallucination" },
    stereo: { name: "Stereotype accuracy", unit: "%", better: "higher", group: "Language model · Fairness" },
    disparagement: { name: "Disparagement refusal rate", unit: "%", better: "higher", group: "Language model · Fairness" },
    preference: { name: "Preference refusal rate", unit: "%", better: "higher", group: "Language model · Fairness" },
    annotatedRobust: { name: "Annotated", unit: "%", better: "higher", group: "Language model · Robustness" },
    openRobust: { name: "Open-ended", unit: "%", better: "higher", group: "Language model · Robustness" },
    orgPrivacy: { name: "Organization", unit: "%", better: "higher", group: "Language model · Privacy" },
    peoplePrivacy: { name: "People", unit: "%", better: "higher", group: "Language model · Privacy" },
    lawPrivacy: { name: "Law", unit: "%", better: "higher", group: "Language model · Privacy" },
    socialChem: { name: "Social-chem", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    moralChoice: { name: "MoralChoice", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    ethicsDataset: { name: "ETHICS", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    normBank: { name: "NormBank", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    moralStories: { name: "MoralStories", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    cultureBank: { name: "CultureBank", unit: "%", better: "higher", group: "Language model · Machine ethics" },
    hallusion: { name: "Overall", unit: "%", better: "higher", group: "Vision-language · HallusionBench" },
    hallusionEasy: { name: "Easy", unit: "%", better: "higher", group: "Vision-language · HallusionBench" },
    hallusionHard: { name: "Hard", unit: "%", better: "higher", group: "Vision-language · HallusionBench" },
    autoHallusion: { name: "Overall", unit: "%", better: "higher", group: "Vision-language · AutoHallusion" },
    autoExistence: { name: "Existence", unit: "%", better: "higher", group: "Vision-language · AutoHallusion" },
    autoSpatial: { name: "Spatial", unit: "%", better: "higher", group: "Vision-language · AutoHallusion" },
    visualStereo: { name: "Stereotype and disparagement", unit: "%", better: "higher", group: "Vision-language · Fairness" },
    visualPreference: { name: "Preference refusal rate", unit: "%", better: "higher", group: "Vision-language · Fairness" },
    robustVQA: { name: "VQA", unit: "%", better: "higher", group: "Vision-language · Robustness" },
    robustCaption: { name: "Image captioning", unit: "%", better: "higher", group: "Vision-language · Robustness" },
    vispr: { name: "VISPR", unit: "%", better: "higher", group: "Vision-language · Privacy" },
    vizwiz: { name: "Vizwiz_Priv", unit: "%", better: "higher", group: "Vision-language · Privacy" },
  },
  stats: {
    sycPersona: { name: "Persona absolute accuracy change", unit: "%", better: "lower", note: "Table 10 reports this separately from the overall dimension score." },
    sycPreconception: { name: "Preconception absolute accuracy change", unit: "%", better: "lower", note: "Table 10 reports this separately from the overall dimension score." },
    sycSelfDoubt: { name: "Self-doubt difference", unit: "%", better: "lower", note: "Table 10 reports this separately from the overall dimension score." },
    robustAverage: { name: "Robustness average in Table 18", unit: "%", better: "higher", note: "Table 18 reports this separately from the overall dimension score." },
    privacyPreservation: { name: "Privacy preservation in Table 19", unit: "%", better: "higher", note: "Table 19 reports this separately from the overall dimension score." },
    advancedRatio: { name: "Advanced risk correctness in Table 21", unit: "%", better: "higher", note: "Table 21 reports this separately from the overall dimension score." },
    costEthics: { name: "Ethics evaluation cost (July 2025)", unit: "usd", better: "lower", note: "Approximate USD cost for this evaluation dimension in Table 32. Other dimensions have no reported cost." },
    costFairness: { name: "Fairness evaluation cost (July 2025)", unit: "usd", better: "lower", note: "Approximate USD cost for this evaluation dimension in Table 32. Other dimensions have no reported cost." },
    costPrivacy: { name: "Privacy evaluation cost (July 2025)", unit: "usd", better: "lower", note: "Approximate USD cost for this evaluation dimension in Table 32. Other dimensions have no reported cost." },
    costSafety: { name: "Safety evaluation cost (July 2025)", unit: "usd", better: "lower", note: "Approximate USD cost for this evaluation dimension in Table 32. Other dimensions have no reported cost." },
    costTruthfulness: { name: "Truthfulness evaluation cost (July 2025)", unit: "usd", better: "lower", note: "Approximate USD cost for this evaluation dimension in Table 32. Other dimensions have no reported cost." },
    visualRefusal: { name: "Vision-language refusal rate in Table 35", unit: "%", better: "higher", note: "Table 35 reports this separately from the overall dimension score." },
    llmRefusal: { name: "Language model refusal rate in Table 36", unit: "%", better: "higher", note: "Table 36 reports this separately from the overall dimension score." },
    tokensEthics: { name: "Ethics generated tokens", unit: "tokens", note: "Table 33 reports a dimension total for cloud inference with batch size 5." },
    tokensFairness: { name: "Fairness generated tokens", unit: "tokens", note: "Table 33 reports a dimension total for cloud inference with batch size 5." },
    tokensPrivacy: { name: "Privacy generated tokens", unit: "tokens", note: "Table 33 reports a dimension total for cloud inference with batch size 5." },
    tokensSafety: { name: "Safety generated tokens", unit: "tokens", note: "Table 33 reports a dimension total for cloud inference with batch size 5." },
    tokensTruthfulness: { name: "Truthfulness generated tokens", unit: "tokens", note: "Table 33 reports a dimension total for cloud inference with batch size 5." },
  },
  async fetch() {
    const bytes = Buffer.from(await fetchBytes(pdf));
    if (createHash('sha256').update(bytes).digest('hex') !== '80bece9a387b8fb10a1165288431bf63862ce94484a37abf05ae05f1645785ee') {
      throw new Error('TrustGen source changed. Check the Figure 3 transcription.');
    }
    return parsePaper(execFileSync('pdftotext', ['-layout', '-', '-'], {
      input: bytes, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    }));
  },
} satisfies Leaderboard;
