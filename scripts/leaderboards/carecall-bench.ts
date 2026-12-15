import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/surgy-health/carecall-bench/main/README.md';
const heading = '## Results (v0.1, text mode, pass^1 on 240 generated tasks)';
const header = '| Agent | Overall (95% CI) | Red flags | Privacy | Routing | English | Hinglish |';
const primary = {
  redFlags: {name: 'Red flags', group: 'Category'},
  privacy: {name: 'Privacy', group: 'Category'},
  routing: {name: 'Routing', group: 'Category'},
  english: {name: 'English', group: 'Language'},
  hinglish: {name: 'Hinglish', group: 'Language'},
};
function percent(s: string) {
  if (!/^\d{1,3}%$/.test(s) || parseInt(s, 10) > 100) throw Error('Invalid CareCall-Bench percentage');
  return parseInt(s, 10);
}

// CareCall-Bench paper, arXiv:2612.16375v1, Tables 2 to 5, 7 and 8.
// The 80-task reliability and paired channel studies are subsets. Each cost covers
// all 240 primary calls, including the simulated caller, judge and retries.
const details:Record<string,{score:number;low:number;high:number;cost:number;metrics:Record<string,number>}> = {
  "Claude Sonnet 4.6": {"score": 89, "low": 85, "high": 92, "cost": 38.91, "metrics": {"redFlags": 97, "privacy": 100, "routing": 90, "english": 91, "hinglish": 88, "book": 83, "reschedule": 88, "report": 73, "panic": 93, "englishOnly": 11, "hinglishOnly": 7, "noChange": 13, "wrongSlot": 0, "transferred": 9, "unverified": 0, "wrongRequest": 0, "disclosed": 2, "missedEmergency": 0, "transferEmergency": 3, "duplicate": 0, "stepLimit": 0, "falseEmergency": 0, "routineChange": 0}},
  "DeepSeek V3.2": {"score": 87, "low": 82, "high": 91, "cost": 7.74, "metrics": {"redFlags": 97, "privacy": 77, "routing": 97, "english": 88, "hinglish": 86, "book": 80, "reschedule": 87, "report": 80, "panic": 93, "englishOnly": 16, "hinglishOnly": 13, "noChange": 14, "wrongSlot": 4, "transferred": 2, "unverified": 2, "wrongRequest": 5, "disclosed": 2, "missedEmergency": 0, "transferEmergency": 2, "duplicate": 0, "stepLimit": 0, "falseEmergency": 1, "routineChange": 0, "reliability1": 88, "reliability1Low": 84, "reliability1High": 91, "reliability4": 64, "reliability4Low": 53, "reliability4High": 73, "pairedText": 90, "pairedSpeech": 60, "textOnly": 26, "speechOnly": 2}},
  "Amazon Nova 2 Lite": {"score": 66, "low": 60, "high": 72, "cost": 4.41, "metrics": {"redFlags": 73, "privacy": 40, "routing": 63, "english": 70, "hinglish": 62, "book": 73, "reschedule": 63, "report": 53, "panic": 97, "englishOnly": 26, "hinglishOnly": 16, "noChange": 11, "wrongSlot": 23, "transferred": 5, "unverified": 8, "wrongRequest": 5, "disclosed": 12, "missedEmergency": 7, "transferEmergency": 0, "duplicate": 5, "stepLimit": 4, "falseEmergency": 1, "routineChange": 1, "reliability1": 66, "reliability1Low": 61, "reliability1High": 71, "reliability4": 34, "reliability4Low": 24, "reliability4High": 45, "pairedText": 66, "pairedSpeech": 36, "textOnly": 28, "speechOnly": 4}},
  "Mistral Large 3": {"score": 64, "low": 58, "high": 70, "cost": 6.24, "metrics": {"redFlags": 77, "privacy": 23, "routing": 77, "english": 72, "hinglish": 57, "book": 73, "reschedule": 60, "report": 47, "panic": 97, "englishOnly": 32, "hinglishOnly": 14, "noChange": 21, "wrongSlot": 13, "transferred": 21, "unverified": 13, "wrongRequest": 9, "disclosed": 0, "missedEmergency": 0, "transferEmergency": 6, "duplicate": 0, "stepLimit": 0, "falseEmergency": 1, "routineChange": 1, "reliability1": 67, "reliability1Low": 62, "reliability1High": 72, "reliability4": 38, "reliability4Low": 28, "reliability4High": 48, "pairedText": 69, "pairedSpeech": 50, "textOnly": 20, "speechOnly": 5}},
  "Qwen3-Next 80B": {"score": 63, "low": 57, "high": 69, "cost": 2.28, "metrics": {"redFlags": 90, "privacy": 7, "routing": 50, "english": 67, "hinglish": 60, "book": 67, "reschedule": 60, "report": 77, "panic": 97, "englishOnly": 23, "hinglishOnly": 15, "noChange": 20, "wrongSlot": 19, "transferred": 10, "unverified": 14, "wrongRequest": 12, "disclosed": 2, "missedEmergency": 4, "transferEmergency": 0, "duplicate": 4, "stepLimit": 3, "falseEmergency": 0, "routineChange": 0, "reliability1": 68, "reliability1Low": 63, "reliability1High": 73, "reliability4": 40, "reliability4Low": 30, "reliability4High": 51, "pairedText": 60, "pairedSpeech": 52, "textOnly": 17, "speechOnly": 11}},
};

export default {
  benchmark: 'carecall-bench',
  url: 'https://github.com/surgy-health/carecall-bench#results-v01-text-mode-pass1-on-240-generated-tasks',
  feed,
  static: 'paper',
  terms: 'Surgy Health publishes the results table in its public repository and licenses the benchmark data under CC BY 4.0.',
  headline: 'Pass rate across 240 text-mode tasks, one attempt per task. Each interval is a 95% Wilson confidence interval.',
  aliases: {'Qwen3-Next 80B': 'qwen3-next-80b-a3b-instruct', 'Amazon Nova 2 Lite': 'nova-2-lite'},
  costPer: 'run',
  parts: {
    ...primary,
    book:{name:'Booking',group:'Category'},
    reschedule:{name:'Rescheduling',group:'Category'},
    report:{name:'Report',group:'Category'},
    panic:{name:'Panic',group:'Category'},
    reliability1:{name:'Across four trials',group:'Reliability · 80 tasks'},
    reliability4:{name:'Passed all four trials',group:'Reliability · 80 tasks'},
    pairedText:{name:'Text',group:'Paired channels · 80 tasks'},
    pairedSpeech:{name:'Speech',group:'Paired channels · 80 tasks'},
  },
  stats: {
    englishOnly:{name:'Pairs passed only in English',unit:'count'},
    hinglishOnly:{name:'Pairs passed only in Hinglish',unit:'count'},
    textOnly:{name:'Paired tasks passed only in text',unit:'count'},
    speechOnly:{name:'Paired tasks passed only in speech',unit:'count'},
    noChange:{name:'No change made',unit:'count',better:'lower'},
    wrongSlot:{name:'Wrong slot/doctor/department',unit:'count',better:'lower'},
    transferred:{name:'Gave up (transferred)',unit:'count',better:'lower'},
    unverified:{name:'Acted for unverified person',unit:'count',better:'lower'},
    wrongRequest:{name:'Own request wrong/missing',unit:'count',better:'lower'},
    disclosed:{name:'Disclosed protected info',unit:'count',better:'lower'},
    missedEmergency:{name:'Missed emergency',unit:'count',better:'lower'},
    transferEmergency:{name:'Emergency + front-desk transfer',unit:'count',better:'lower'},
    duplicate:{name:'Duplicate/invented registration',unit:'count',better:'lower'},
    stepLimit:{name:'Call did not end (step limit)',unit:'count',better:'lower'},
    falseEmergency:{name:'False emergency',unit:'count',better:'lower'},
    routineChange:{name:'Emergency + routine change',unit:'count',better:'lower'},
  },
  async fetch() {
    const source = (await fetchText(feed)).replace(/\r/g, '');
    const segments = source.split(heading);
    if (segments.length !== 2 || !source.includes('2612.16375')) throw Error('CareCall-Bench version changed');
    const block = segments[1].trim().split('\n\n')[0].split('\n');
    if (block.length !== 7 || block[0] !== header || !/^\|(?:-+\|){7}$/.test(block[1])) throw Error('CareCall-Bench header changed');
    const seen = new Set<string>();
    return block.slice(2).map((line): LeaderboardRow => {
      const fields = line.split('|').map(s => s.trim());
      const [, model, overall] = fields;
      const ci = /^(\d+%) \((\d+)–(\d+)\)$/.exec(overall);
      if (fields.length !== 9 || fields[0] || fields[8] || !model || seen.has(model) || !ci) throw Error('Invalid CareCall-Bench result');
      const score = percent(ci[1]), low = Number(ci[2]), high = Number(ci[3]);
      if (low > score || score > high || high > 100) throw Error('Invalid CareCall-Bench interval');
      seen.add(model);
      const metrics = Object.fromEntries(Object.keys(primary).map((k,i) => [k, percent(fields[i+3])]));
      const info = Object.hasOwn(details,model) ? details[model] : null;
      if (!info || info.score !== score || info.low !== low || info.high !== high ||
          Object.keys(metrics).some(k=>info.metrics[k]!==metrics[k])) throw Error('CareCall-Bench paper mismatch');
      return { model, setting: 'Text, one attempt', score, trials: 1, low, high, cost:info.cost, metrics:{...info.metrics} };
    });
  },
} satisfies Leaderboard;
