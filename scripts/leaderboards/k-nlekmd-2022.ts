// Jang et al., PLOS Digital Health, section 3.1 reports all 340 questions with
// five exact prompt scores. Figure 1 also plots a sixth, unlabelled bar.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://journals.plos.org/digitalhealth/article?id=10.1371/journal.pdig.0000416';
const subjects: Record<string,string> = {
  herbology: 'Herbology', psychiatry: 'Neuropsychiatry', pediatrics: 'Pediatrics', gynecology: 'Gynecology',
  internal1: 'Internal medicine (1)', physiology: 'Physiology', preventive: 'Preventive medicine',
  law: 'Public health and medicine-related law', internal2: 'Internal medicine (2)', acupuncture: 'Acupuncture medicine',
};
const parts: Record<string,BoardPart> = {
  ...Object.fromEntries(Object.entries(subjects).map(([k,name]) => [k, {name, group: 'Subject'}])),
  needs: {name:'Requires TKM knowledge',group:'Specialized knowledge'},
  other: {name:'No TKM knowledge required',group:'Specialized knowledge'},
  diagnosis: {name:'Diagnosis',group:'Competency'}, recall: {name:'Recall',group:'Competency'},
  intervention: {name:'Intervention',group:'Competency'},
  interventionOther: {name:'Intervention without TKM expertise',group:'Competency'},
  table: {name:'Includes a table',group:'Input'}, plain: {name:'No table',group:'Input'},
  image: {name:'Includes an image in the exam',group:'Input'},
};
const stats: Record<string,BoardStat> = {};
for (let n=2; n<=7; n++) {
  const group = n + ' identical responses';
  parts['agreement' + n] = {name: group, group: 'Response accuracy by maximum agreement'};
  stats['frequency' + n] = {name: 'Question share with a maximum of ' + group, unit: '%'};
}
const translated = 'Chinese annotations, English instructions and questions';
const settings = ['No prompt techniques','Chinese annotations',translated,
  translated + ', exam-optimized instructions',
  translated + ', exam-optimized instructions, self-consistency'];
const board: Leaderboard = {
  benchmark: 'k-nlekmd-2022', url: feed, feed, static: 'paper', parts, stats,
  terms: 'Jang et al. publish the comparison under the Creative Commons Attribution license in PLOS Digital Health.',
  headline: 'Accuracy across all 340 January 2022 exam questions. The models received tables as text and no image content.',
  async fetch() {
    const src = text(await fetchText(feed));
    const main = src.match(/3\.1\. Overall performance on the K-NLEKMD (.+?) Download:/)?.[1] ?? '';
    const first = main.match(/Without applying any prompt techniques, the model achieved an accuracy of ([\d.]+)%/);
    const rest = main.match(/improved accuracy by ([\d.]+)%, ([\d.]+)%, ([\d.]+)%, and ([\d.]+)%, respectively/);
    if (!src.includes('administered in January 2022') || !src.includes('Out of the 340 questions') ||
        !src.includes('accessed in September 2023') || !first || !rest || !main.includes('optimized prompt achieved an accuracy of ' + rest[4] + '%')) {
      throw new Error('Changed K-NLEKMD overall results');
    }
    const measures: Record<string,number> = {};
    const bySubject = src.match(/GPT-4 scored above the pass mark in 7 out of 12 subjects (.+?)that are localized in Korea/)?.[1] ?? '';
    const subjectValues = [...bySubject.matchAll(/\((?:accuracy of )?([\d.]+)%\)/g)];
    if (subjectValues.length !== 10 || !bySubject.includes('herbology') || !bySubject.includes('acupuncture medicine')) {
      throw new Error('Review K-NLEKMD subject results');
    }
    Object.keys(subjects).forEach((key,i) => { measures[key] = Number(subjectValues[i][1]); });
    const knowledge = src.match(/not necessitating TKM knowledge achieved an accuracy of ([\d.]+)%, those requiring TKM expertise recorded a lower accuracy of ([\d.]+)%/);
    const skills = src.match(/accuracy of ([\d.]+)% for diagnosis-based questions, ([\d.]+)% for recall-based questions, and ([\d.]+)% for intervention-based/);
    const inputs = src.match(/accuracy of ([\d.]+)% for questions with tables, in comparison to ([\d.]+)% for those without.+?contained images, GPT-4 achieved an accuracy of ([\d.]+)%/);
    const intervention = src.match(/accuracy of ([\d.]+)% for intervention-based questions that didn.t call for TKM expertise/);
    const groups = src.match(/maximum number of identical responses ranged from two to seven was (.+?), respectively .+?The accuracies for these corresponding categories were (.+?), indicating/);
    const values = (s: string) => [...s.matchAll(/([\d.]+)%/g)].map(m => Number(m[1]));
    if (!knowledge || !skills || !inputs || !intervention || !groups) throw new Error('Missing K-NLEKMD analysis');
    const frequency = values(groups[1]), accuracy = values(groups[2]);
    if (frequency.length !== 6 || accuracy.length !== 6) throw new Error('Changed K-NLEKMD agreement categories');
    for (let i=0; i<6; i++) {
      measures['frequency' + (i+2)] = frequency[i];
      measures['agreement' + (i+2)] = accuracy[i];
    }
    Object.assign(measures, { other: +knowledge[1], needs: +knowledge[2], diagnosis: +skills[1], recall: +skills[2],
      intervention: +skills[3], interventionOther: +intervention[1], table: +inputs[1], plain: +inputs[2], image: +inputs[3] });
    return [first[1], ...rest.slice(1)].map((score,i) => ({
      // September 2023 is the API access month. Two GPT-4 snapshots existed by then.
      model: 'GPT-4 (snapshot unspecified)', score: Number(score), setting: settings[i], metrics: i === 4 ? measures : undefined,
    }));
  },
};
export default board;
