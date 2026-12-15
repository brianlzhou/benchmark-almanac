// Journal of Dental Sciences, doi:10.1016/j.jds.2025.06.005, Tables 1 and 3. Read All questions, Text-only questions and Visually-based questions.
// Methods, Multimodal large language models and prompting, gives release identifiers, interface and settings.
// Table 1 supplies 95% intervals. Table 3 repeats all three totals and breaks each into nine specialties.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12825506/";
const specialties = ["Structure and function of the human body excluding teeth and oral cavity", "Structure and function of teeth and oral cavity", "Pathology and principles of recovery", "Human and social systems related to dental and oral health promotion and prevention", "Introduction to dental hygiene", "Clinical dentistry", "Theory of dental preventive treatment", "Theory of dental health guidance", "Theory of dental assistance"];
const keys = ["body", "oral", "pathology", "systems", "hygiene", "clinical", "prevention", "guidance", "assistance"];
const names = ["o3-mini", "ChatGPT-4.5 Preview", "Gemini 2.0 Flash Thinking Experimental", "Gemini 2.5 Pro Experimental", "Claude 3.7 Sonnet"];

const board: Leaderboard = {
  benchmark: "japanese-dental-hygienist-exam-2025",
  url: feed,
  feed,
  static: 'paper',
  terms: "The authors publish this open-access article under CC BY-NC-ND 4.0. Only attributed numerical facts and model names are extracted from PubMed Central.",
  headline: "Accuracy across the 213 officially scored questions in the March 2025 Japanese dental hygienist examination. The study used zero-shot prompts in Japanese and reset the session after every question.",
  parts: {
    text: { name: "Text only", group: "Question format", note: "74 questions." },
    visual: { name: "Visual", group: "Question format", note: "139 questions with images, figures or tables." },
    allBody: { name: "Human anatomy and function", group: "All questions by specialty", note: "Structure and function of the human body excluding teeth and oral cavity (6 questions)." },
    allOral: { name: "Oral anatomy and function", group: "All questions by specialty", note: "Structure and function of teeth and oral cavity (8 questions)." },
    allPathology: { name: "Pathology and recovery", group: "All questions by specialty", note: "Pathology and principles of recovery (12 questions)." },
    allSystems: { name: "Health promotion systems", group: "All questions by specialty", note: "Human and social systems related to dental and oral health promotion and prevention (34 questions)." },
    allHygiene: { name: "Introduction to dental hygiene", group: "All questions by specialty", note: "Introduction to dental hygiene (5 questions)." },
    allClinical: { name: "Clinical dentistry", group: "All questions by specialty", note: "Clinical dentistry (64 questions)." },
    allPrevention: { name: "Preventive treatment", group: "All questions by specialty", note: "Theory of dental preventive treatment (23 questions)." },
    allGuidance: { name: "Dental health guidance", group: "All questions by specialty", note: "Theory of dental health guidance (19 questions)." },
    allAssistance: { name: "Dental assistance", group: "All questions by specialty", note: "Theory of dental assistance (42 questions)." },
    textBody: { name: "Human anatomy and function", group: "Text-only questions by specialty", note: "Structure and function of the human body excluding teeth and oral cavity (2 questions)." },
    textOral: { name: "Oral anatomy and function", group: "Text-only questions by specialty", note: "Structure and function of teeth and oral cavity (3 questions)." },
    textPathology: { name: "Pathology and recovery", group: "Text-only questions by specialty", note: "Pathology and principles of recovery (9 questions)." },
    textSystems: { name: "Health promotion systems", group: "Text-only questions by specialty", note: "Human and social systems related to dental and oral health promotion and prevention (21 questions)." },
    textHygiene: { name: "Introduction to dental hygiene", group: "Text-only questions by specialty", note: "Introduction to dental hygiene (4 questions)." },
    textClinical: { name: "Clinical dentistry", group: "Text-only questions by specialty", note: "Clinical dentistry (13 questions)." },
    textPrevention: { name: "Preventive treatment", group: "Text-only questions by specialty", note: "Theory of dental preventive treatment (5 questions)." },
    textGuidance: { name: "Dental health guidance", group: "Text-only questions by specialty", note: "Theory of dental health guidance (6 questions)." },
    textAssistance: { name: "Dental assistance", group: "Text-only questions by specialty", note: "Theory of dental assistance (11 questions)." },
    visualBody: { name: "Human anatomy and function", group: "Visually-based questions by specialty", note: "Structure and function of the human body excluding teeth and oral cavity (4 questions)." },
    visualOral: { name: "Oral anatomy and function", group: "Visually-based questions by specialty", note: "Structure and function of teeth and oral cavity (5 questions)." },
    visualPathology: { name: "Pathology and recovery", group: "Visually-based questions by specialty", note: "Pathology and principles of recovery (3 questions)." },
    visualSystems: { name: "Health promotion systems", group: "Visually-based questions by specialty", note: "Human and social systems related to dental and oral health promotion and prevention (13 questions)." },
    visualHygiene: { name: "Introduction to dental hygiene", group: "Visually-based questions by specialty", note: "Introduction to dental hygiene (1 question)." },
    visualClinical: { name: "Clinical dentistry", group: "Visually-based questions by specialty", note: "Clinical dentistry (51 questions)." },
    visualPrevention: { name: "Preventive treatment", group: "Visually-based questions by specialty", note: "Theory of dental preventive treatment (18 questions)." },
    visualGuidance: { name: "Dental health guidance", group: "Visually-based questions by specialty", note: "Theory of dental health guidance (13 questions)." },
    visualAssistance: { name: "Dental assistance", group: "Visually-based questions by specialty", note: "Theory of dental assistance (31 questions)." },
  },
  aliases: {
    "o3-mini": "o3-mini",
    "ChatGPT-4.5 Preview": "gpt-4-5",
    "Gemini 2.0 Flash Thinking Experimental": "gemini-2-0-flash-thinking-jan-2025",
    "Gemini 2.5 Pro Experimental": "gemini-2-5-pro-mar-2025",
    "Claude 3.7 Sonnet": "claude-3-7-sonnet",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(feed);
    const body = text(page);
    const columns = ['o3-mh','GPT-4.5','Gemini 2.0','Gemini 2.5','Claude 3.7'];
    const matches = tables(page).map(t => t.map(r => r.map(c => c.text)))
      .filter(t => t[0]?.slice(-5).join('|') === columns.join('|'));
    const summary = matches.find(t => t.length === 4 && t[1][0] === 'All questions');
    const detail = matches.find(t => t.length === 31 && t[0][0] === 'Specialty');
    if (!summary || !detail || !body.includes('213 questions were scored') || !body.includes('zero-shot approach') ||
        !body.includes('January 21, 2025') || !body.includes('March 25, 2025') || !body.includes('95 % CIs') ||
        !body.includes('extended thinking mode')) throw Error('Missing exam results or changed model editions');
    const groups = ['all','text','visual'];
    const headings = ['All questions','Text-only questions','Visually-based questions'];
    const rows: LeaderboardRow[] = names.map((model,i) => {
      const metrics: Record<string,number> = {};
      const studio = i === 2 || i === 3;
      const option = studio ? ', temperature 0' : i === 4 ? ', extended thinking' : i === 0 ? ', high effort' : '';
      const row: LeaderboardRow = { model, score: NaN, setting: 'Zero-shot' + option,
        harness: studio ? 'Google AI Studio' : 'Official web interface', metrics };
      groups.forEach((group,b) => {
        const start = 1 + b * 10, heading = headings[b];
        const interval = summary[b+1][i+1].match(/^(\d+\.\d+)\s*\((\d+\.\d+)\s*[–-]\s*(\d+\.\d+)\)$/);
        if (!interval || !summary[b+1][0].startsWith(heading) || !detail[start][0].startsWith(heading) ||
            detail[start][1] !== ['213','74','139'][b]) throw Error('Changed response interval or group');
        const [score,low,high] = interval.slice(1).map(Number);
        if (score !== Number(detail[start][i+2]) || !(low <= score && score <= high && high <= 100)) {
          throw Error('Exam summary and specialty totals disagree');
        }
        if (group === 'all') Object.assign(row,{score,low,high});
        else {
          metrics[group] = score;
          metrics[group + 'CiLow'] = low;
          metrics[group + 'CiHigh'] = high;
        }
        let total = 0;
        specialties.forEach((name,j) => {
          const record = detail[start+1+j], value = record[i+2], key = keys[j];
          if (record[0] !== name || !/^\d+$/.test(record[1]) || !/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100) {
            throw Error('Missing specialty result');
          }
          total += Number(record[1]);
          metrics[group + key.charAt(0).toUpperCase() + key.slice(1)] = Number(value);
        });
        if (total !== Number(detail[start][1])) throw Error('Incomplete specialty table');
      });
      return row;
    });
    return checkedRows(rows, 5, 'Japanese dental hygienist examination');
  },
};
export default board;
