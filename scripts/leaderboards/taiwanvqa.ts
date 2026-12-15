// TaiwanVQA. Table 4, p. 6. Tables 3, 6, 8, 11, 12 and 15, pp. 6, 10, 26, 28–29 and 32.
// Use the overall column of Table 4. The authors reserve 2,000 of 5,472 questions for evaluation.
// Appendix D identifies exact model variants and API access dates. The dates do not identify the Gemini releases.
// Table 3 reports a text-only ablation. Tables 6 and 15 describe an exploratory GPT-4.1-judged open-answer comparison.
// Use Table 11 for topics. Table 12 repeats three unsplit topics and has conflicting values for daily life.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://papers.nips.cc/paper_files/paper/2025/file/1c27e0352b819d61fbd6b65eef125b23-Paper-Datasets_and_Benchmarks_Track.pdf";
const id = "taiwanvqa";

export function parsePaper(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p6 = table(6, ["Table 4: Model performance analysis by different question types (%)", "Model Overall w/ OCR w/o OCR All Basic External Complex All", "(n=344) (n=656) (n=1000) (n=246) (n=674) (n=80) (n=1000)", "Table 3: Model performance (%) with/without visual information.", "Model w/ w/o ∆ w/ w/o ∆ w/ w/o ∆", "Prompt template for the zero-shot setting", "four iterations with circular shifts of the answer choices"]);
  const p2 = table(2, ["1,000 images and 2,000 QA pairs form the official benchmark set"]);
  const p10 = table(10, ["Table 6: Performance on MCQ and Open-QA(%)", "Model All Recog. Reason. All ∆ Recog. ∆ Reason. ∆", "GPT-4.1 as a judge model"]);
  const p25 = table(25, ["GPT-4o: Accessed via the OpenAI API on 2025-10-21", "chatgpt-4o-latest.", "Gemini-2.5-flash and Gemini-2.5-pro", "AI API on 2025-08-06"]);
  const p26 = table(26, ["Table 8: Model specifications of evaluated VLMs.", "Model (Shorthand) Exact Model Variant LLM Vision Encoder Size", "temperature 0 Deterministic sampling"]);
  const p28 = table(28, ["Table 11: Model performance comparison across different topics", "Recognition Questions", "Model S&S Att Food Trans C&A Pol Geo Spo F&F His Ent DN ODL", "Reasoning Questions"]);
  const p29 = table(29, ["Table 12: Subtopic Performance of Recognition and Reasoning Questions (Accuracy, %)", "T&S PN IS NS CL C&I Men CO TS TrS F&B IC AA NG HG", "PS PE PFP SAV Ath T&M Ani Pla His FTS Mus Gam DN ODL"]);
  const p32 = table(32, ["Table 15: Performance Analysis of Open-Ended Question Answering (%)", "Model Overall Recognition Reasoning", "w/ OCR w/o OCR All Basic External Complex All"]);
  const main = p6.indexOf('(n=344) (n=656) (n=1000) (n=246) (n=674) (n=80) (n=1000)') + 1;
  const visual = p6.indexOf('Model w/ w/o ∆ w/ w/o ∆ w/ w/o ∆') + 1;
  const comparison = p10.indexOf('Model All Recog. Reason. All ∆ Recog. ∆ Reason. ∆') + 1;
  const specs = p26.indexOf('Model (Shorthand) Exact Model Variant LLM Vision Encoder Size') + 1;
  const free = p32.indexOf('w/ OCR w/o OCR All Basic External Complex All') + 1;
  const topic = p28.indexOf('Model S&S Att Food Trans C&A Pol Geo Spo F&F His Ent DN ODL') + 1;
  const left = 'T&S PN IS NS CL C&I Men CO TS TrS F&B IC AA NG HG';
  const right = 'PS PE PFP SAV Ath T&M Ani Pla His FTS Mus Gam DN ODL';
  const labels = ["Phi-3.5-Vision", "Llama-3.2-11B", "Llama-3.2-90B", "InternVL3-8B", "InternVL3-38B", "InternVL3-78B", "Qwen2.5-VL-7B", "Qwen2.5-VL-32B", "Qwen2.5-VL-72B", "Gemini-2.5-flash", "Gemini-2.5-pro", "GPT-4o"];
  const types = ["ocr", "noOcr", "recognition", "basic", "external", "complex", "reasoning"];
  const topics = ["Signs", "Attractions", "Food", "Transport", "Culture", "Politics", "Geography", "Sports", "Wildlife", "History", "Entertainment", "Daily", "Other"];
  const subtopics = ["Store", "Notices", "Instructions", "Scenery", "Landmarks", "Ingredients", "Menus", "CuisineOrigins", "Transit", "Traffic", "Beliefs", "Indigenous", "Art", "NaturalGeo", "HumanGeo", "Systems", "Events", "Figures", "Venues", "Athletes", "Teams", "Animals", "Plants", "History", "Film", "Music", "Gaming", "Daily", "Other"];
  const cells = (line: string, name: string, n: number, signed=false) => {
    const [tag,...tokens] = line.replace(/ \[[^\]]+\]/g,'').split(' ');
    if (tag!==name || tokens.length!==n || tokens.some(s=>!/^[+-]?\d+\.\d{2}$/.test(s) ||
      Math.abs(Number(s))>100 || (!signed && Number(s)<0))) throw new Error('Invalid TaiwanVQA row for '+name);
    return tokens.map(Number);
  };
  const rows: LeaderboardRow[] = [];
  for (const [j,name] of labels.entries()) {
    const mcq = cells(p6[main+j],name,8);
    const open = cells(p32[free+j],name,8);
    const both = cells(p10[comparison+j],name,9,true);
    const [short,variant,...suffix] = p26[specs+j].split(' ');
    const published = j<9;
    const params = published ? Number(suffix.at(-1)) : undefined;
    if (short!==name || (published && (!/instruct$/i.test(variant) || !params)) ||
        (!published && variant!=='–')) throw new Error('Unexpected model in Table 8');
    const model = published ? variant : name==='GPT-4o' ? 'chatgpt-4o-latest' : name+' (snapshot unspecified)';
    const date = published ? undefined : name==='GPT-4o' ? '2025-10-21' : '2025-08-06';
    const metrics: Record<string,number> = { openAll: open[0] };
    for (const [k,key] of types.entries()) {
      metrics[key] = mcq[k+1];
      metrics['open'+key[0].toUpperCase()+key.slice(1)] = open[k+1];
    }
    const index = [2,5,8,10,11].indexOf(j);
    const ablation = index<0 ? undefined : cells(p6[visual+index],name,9,true);
    for (const [k,tag] of ['All','Recognition','Reasoning'].entries()) {
      const column = [0,3,7][k];
      if (mcq[column]!==both[k] || open[column]!==both[3+2*k]) throw new Error('Table 6 disagrees with Tables 4 or 15');
      metrics['open'+tag+'Change']=both[4+2*k];
      if (ablation) {
        if (ablation[3*k]!==mcq[column]) throw new Error('Table 3 disagrees with Table 4');
        metrics['text'+tag]=ablation[3*k+1];
        metrics['text'+tag+'Change']=ablation[3*k+2];
      }
    }
    for (const [prefix,start,locA,locB] of [
      ['rec',topic,p29.indexOf(left)+1,p29.indexOf(right)+1],
      ['rea',p28.indexOf('Reasoning Questions')+1,p29.lastIndexOf(left)+1,p29.lastIndexOf(right)+1],
    ] as const) {
      const group = cells(p28[start+j],name,13);
      const detail = [...cells(p29[locA+j],name,15),...cells(p29[locB+j],name,14)];
      for(const [k,key] of topics.entries()) metrics[prefix+key]=group[k];
      for(const [k,key] of subtopics.entries()) if(!topics.includes(key)) metrics[prefix+key]=detail[k];
    }
    rows.push({model, score:mcq[0], setting:"Zero-shot multiple choice with images, CircularEval (4 rotations)", metrics, params, open:published, date});
  }
  if (rows.length !== 12) throw new Error(`${id}: expected 12 model rows`);
  return checked(rows, 12);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=6',
  feed: pdf,
  terms: "Public results from the authors' paper, Table 4, p. 6. Tables 3, 6, 8, 11, 12 and 15, pp. 6, 10, 26, 28–29 and 32. See the source for terms and attribution. https://neurips.cc/virtual/2025/poster/121559",
  headline: "Overall zero-shot accuracy on the 2,000 official multiple-choice questions with images. Each answer must be correct across all four option rotations.",
  parts: {
    ocr: { name: "With OCR", unit: "%", better: "higher", group: "Multiple choice · Recognition" },
    noOcr: { name: "Without OCR", unit: "%", better: "higher", group: "Multiple choice · Recognition" },
    recognition: { name: "All recognition", unit: "%", better: "higher", group: "Multiple choice · Recognition" },
    basic: { name: "Basic", unit: "%", better: "higher", group: "Multiple choice · Reasoning" },
    external: { name: "External knowledge", unit: "%", better: "higher", group: "Multiple choice · Reasoning" },
    complex: { name: "Visual complex", unit: "%", better: "higher", group: "Multiple choice · Reasoning" },
    reasoning: { name: "All reasoning", unit: "%", better: "higher", group: "Multiple choice · Reasoning" },
    openOcr: { name: "With OCR", unit: "%", better: "higher", group: "Open QA · Recognition" },
    openNoOcr: { name: "Without OCR", unit: "%", better: "higher", group: "Open QA · Recognition" },
    openRecognition: { name: "All recognition", unit: "%", better: "higher", group: "Open QA · Recognition" },
    openBasic: { name: "Basic", unit: "%", better: "higher", group: "Open QA · Reasoning" },
    openExternal: { name: "External knowledge", unit: "%", better: "higher", group: "Open QA · Reasoning" },
    openComplex: { name: "Visual complex", unit: "%", better: "higher", group: "Open QA · Reasoning" },
    openReasoning: { name: "All reasoning", unit: "%", better: "higher", group: "Open QA · Reasoning" },
    recSigns: { name: "Symbols and Signs", unit: "%", better: "higher", group: "Recognition topic" },
    recAttractions: { name: "Attractions", unit: "%", better: "higher", group: "Recognition topic" },
    recFood: { name: "Food", unit: "%", better: "higher", group: "Recognition topic" },
    recTransport: { name: "Transportation", unit: "%", better: "higher", group: "Recognition topic" },
    recCulture: { name: "Culture and Arts", unit: "%", better: "higher", group: "Recognition topic" },
    recPolitics: { name: "Politics", unit: "%", better: "higher", group: "Recognition topic" },
    recGeography: { name: "Geography", unit: "%", better: "higher", group: "Recognition topic" },
    recSports: { name: "Sports", unit: "%", better: "higher", group: "Recognition topic" },
    recWildlife: { name: "Flora and Fauna", unit: "%", better: "higher", group: "Recognition topic" },
    recHistory: { name: "History", unit: "%", better: "higher", group: "Recognition topic" },
    recEntertainment: { name: "Entertainment", unit: "%", better: "higher", group: "Recognition topic" },
    recDaily: { name: "Daily Necessities", unit: "%", better: "higher", group: "Recognition topic" },
    recOther: { name: "Other Daily Life", unit: "%", better: "higher", group: "Recognition topic" },
    recStore: { name: "Trademarks and Store Signs", unit: "%", better: "higher", group: "Recognition subtopic" },
    recNotices: { name: "Public Notices", unit: "%", better: "higher", group: "Recognition subtopic" },
    recInstructions: { name: "Instruction Signs", unit: "%", better: "higher", group: "Recognition subtopic" },
    recScenery: { name: "Natural Scenery", unit: "%", better: "higher", group: "Recognition subtopic" },
    recLandmarks: { name: "Cultural Landmarks", unit: "%", better: "higher", group: "Recognition subtopic" },
    recIngredients: { name: "Cuisine and Ingredients", unit: "%", better: "higher", group: "Recognition subtopic" },
    recMenus: { name: "Menus", unit: "%", better: "higher", group: "Recognition subtopic" },
    recCuisineOrigins: { name: "Cuisine Origin", unit: "%", better: "higher", group: "Recognition subtopic" },
    recTransit: { name: "Transit Systems", unit: "%", better: "higher", group: "Recognition subtopic" },
    recTraffic: { name: "Traffic Signs", unit: "%", better: "higher", group: "Recognition subtopic" },
    recBeliefs: { name: "Folklore and Beliefs", unit: "%", better: "higher", group: "Recognition subtopic" },
    recIndigenous: { name: "Indigenous Culture", unit: "%", better: "higher", group: "Recognition subtopic" },
    recArt: { name: "Artistic Activities", unit: "%", better: "higher", group: "Recognition subtopic" },
    recNaturalGeo: { name: "Natural Geography", unit: "%", better: "higher", group: "Recognition subtopic" },
    recHumanGeo: { name: "Human Geography", unit: "%", better: "higher", group: "Recognition subtopic" },
    recSystems: { name: "Political System", unit: "%", better: "higher", group: "Recognition subtopic" },
    recEvents: { name: "Political Events", unit: "%", better: "higher", group: "Recognition subtopic" },
    recFigures: { name: "Political Figures and Parties", unit: "%", better: "higher", group: "Recognition subtopic" },
    recVenues: { name: "Sports Activities and Venues", unit: "%", better: "higher", group: "Recognition subtopic" },
    recAthletes: { name: "Athletes", unit: "%", better: "higher", group: "Recognition subtopic" },
    recTeams: { name: "Teams and Mascots", unit: "%", better: "higher", group: "Recognition subtopic" },
    recAnimals: { name: "Animals", unit: "%", better: "higher", group: "Recognition subtopic" },
    recPlants: { name: "Plants", unit: "%", better: "higher", group: "Recognition subtopic" },
    recFilm: { name: "Films and TV Shows", unit: "%", better: "higher", group: "Recognition subtopic" },
    recMusic: { name: "Music", unit: "%", better: "higher", group: "Recognition subtopic" },
    recGaming: { name: "Gaming", unit: "%", better: "higher", group: "Recognition subtopic" },
    reaSigns: { name: "Symbols and Signs", unit: "%", better: "higher", group: "Reasoning topic" },
    reaAttractions: { name: "Attractions", unit: "%", better: "higher", group: "Reasoning topic" },
    reaFood: { name: "Food", unit: "%", better: "higher", group: "Reasoning topic" },
    reaTransport: { name: "Transportation", unit: "%", better: "higher", group: "Reasoning topic" },
    reaCulture: { name: "Culture and Arts", unit: "%", better: "higher", group: "Reasoning topic" },
    reaPolitics: { name: "Politics", unit: "%", better: "higher", group: "Reasoning topic" },
    reaGeography: { name: "Geography", unit: "%", better: "higher", group: "Reasoning topic" },
    reaSports: { name: "Sports", unit: "%", better: "higher", group: "Reasoning topic" },
    reaWildlife: { name: "Flora and Fauna", unit: "%", better: "higher", group: "Reasoning topic" },
    reaHistory: { name: "History", unit: "%", better: "higher", group: "Reasoning topic" },
    reaEntertainment: { name: "Entertainment", unit: "%", better: "higher", group: "Reasoning topic" },
    reaDaily: { name: "Daily Necessities", unit: "%", better: "higher", group: "Reasoning topic" },
    reaOther: { name: "Other Daily Life", unit: "%", better: "higher", group: "Reasoning topic" },
    reaStore: { name: "Trademarks and Store Signs", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaNotices: { name: "Public Notices", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaInstructions: { name: "Instruction Signs", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaScenery: { name: "Natural Scenery", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaLandmarks: { name: "Cultural Landmarks", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaIngredients: { name: "Cuisine and Ingredients", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaMenus: { name: "Menus", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaCuisineOrigins: { name: "Cuisine Origin", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaTransit: { name: "Transit Systems", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaTraffic: { name: "Traffic Signs", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaBeliefs: { name: "Folklore and Beliefs", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaIndigenous: { name: "Indigenous Culture", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaArt: { name: "Artistic Activities", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaNaturalGeo: { name: "Natural Geography", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaHumanGeo: { name: "Human Geography", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaSystems: { name: "Political System", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaEvents: { name: "Political Events", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaFigures: { name: "Political Figures and Parties", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaVenues: { name: "Sports Activities and Venues", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaAthletes: { name: "Athletes", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaTeams: { name: "Teams and Mascots", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaAnimals: { name: "Animals", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaPlants: { name: "Plants", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaFilm: { name: "Films and TV Shows", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaMusic: { name: "Music", unit: "%", better: "higher", group: "Reasoning subtopic" },
    reaGaming: { name: "Gaming", unit: "%", better: "higher", group: "Reasoning subtopic" },
  },
  stats: {
    openAll: { name: "Open QA accuracy", unit: "%", better: "higher", note: "GPT-4.1 judges free-form answers. The authors describe this as an exploratory comparison." },
    textAll: { name: "Text-only overall accuracy", unit: "%", better: "higher" },
    textAllChange: { name: "Without image minus with image, overall (percentage points)", unit: "score" },
    openAllChange: { name: "Open QA minus multiple choice, overall (percentage points)", unit: "score" },
    textRecognition: { name: "Text-only recognition accuracy", unit: "%", better: "higher" },
    textRecognitionChange: { name: "Without image minus with image, recognition (percentage points)", unit: "score" },
    openRecognitionChange: { name: "Open QA minus multiple choice, recognition (percentage points)", unit: "score" },
    textReasoning: { name: "Text-only reasoning accuracy", unit: "%", better: "higher" },
    textReasoningChange: { name: "Without image minus with image, reasoning (percentage points)", unit: "score" },
    openReasoningChange: { name: "Open QA minus multiple choice, reasoning (percentage points)", unit: "score" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
