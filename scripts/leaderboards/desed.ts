// DESED tests domestic sound event detection on real and synthetic soundscapes.
// The headline score is event-based F-score on the DCASE 2019 evaluation set.
// This importer reads the official DCASE 2019 results and classifier tables.
import type {Leaderboard,LeaderboardRow} from './types.ts';import {fetchText} from '../lib/util.ts';import {num,tables} from '../lib/html.ts';import {checked} from '../lib/boards/arxiv-span-tables.ts';
const feed='http://dcase.community/challenge2019/task-sound-event-detection-in-domestic-environments-results';
const classes = [
  ['alarmBellRinging','Alarm bell ringing'], ['blender','Blender'], ['cat','Cat'], ['dishes','Dishes'], ['dog','Dog'],
  ['electricShaveToothbrush','Electric shave toothbrush'], ['frying','Frying'], ['runningWater','Running water'],
  ['speech','Speech'], ['vacuumCleaner','Vacuum cleaner'],
];
const board:Leaderboard={benchmark:'desed',url:'https://project.inria.fr/desed/dcase-challenge/dcase-2019-task-4/',feed,terms:'DCASE challenge results are publicly displayed on the DCASE website. https://dcase.community/documents/challenge2019/terms-of-use',
  stats: {
    developmentFScore: { name:'Development F-score', unit:'%', better:'higher' },
    youtubeFScore: { name:'YouTube event-based F-score', unit:'%', better:'higher' },
    vimeoFScore: { name:'Vimeo event-based F-score', unit:'%', better:'higher' },
    segmentFScore: { name:'Evaluation segment-based F-score', unit:'%', better:'higher' },
    samplingRate: { name:'Sampling rate (kHz)' },
    complexity: { name:'Model complexity', unit:'count' },
    subsystems: { name:'Ensemble subsystems', unit:'count' },
    trainingHours: { name:'Training time on the reported hardware', unit:'hours', note:'Elapsed training hours in the DCASE complexity table.' },
    trainingDevices: { name:'Devices used for training', unit:'count' },
    ...Object.fromEntries(classes.map(([key,label]) => [key, { name: label + ' F-score', unit: '%', better: 'higher' }])),
  },
  async fetch() {
    const body = await fetchText(feed);
    const ts = tables(body);
    const reports = new Set(Array.from(body.matchAll(/<div class="panel publication-item" id="([\w-]+)"/g), m => m[1]));
    const byHead = (label:string) => {
      const table = ts.find(t => t.length > 50 && t[0]?.some(c => c.text.replace(/\s/g,'') === label));
      if (!table) throw new Error('Missing DESED table for ' + label);
      return table;
    };
    const results = byHead('Event-basedF-score(Developmentdataset)');
    const evaluation = byHead('Event-basedF-score(Youtubedataset)');
    const perClass = byHead('AlarmBellRinging');
    const properties = byHead('Samplingrate');
    const classifiers = byHead('Classifier');
    const complexity = byHead('Modelcomplexity');
    if (classes.some(([,label],i) => perClass[0][5+i]?.text.replace(/\s/g,'').toLowerCase() !== label.replace(/\s/g,'').toLowerCase())) {
      throw new Error('DESED class columns changed');
    }
    const rows: LeaderboardRow[] = [];
    const used = new Map<string,number>();
    for (const [index,c] of classifiers.entries()) {
      if (!index) continue;
      const base = results[index];
      const code = c[1].text;
      const report = base[3].text;
      const score = num(base[4].text);
      const dev = num(base[5].text);
      if (!code || !reports.has(report) || score === undefined || dev === undefined || !c[4].text) throw new Error('Incomplete DESED row');
      // The code CANCES_IRIT_task4_2 occurs twice with different scores. Verify every table on both keys.
      for (const t of [results, evaluation, perClass, properties, classifiers, complexity]) {
        const row = t[index];
        const reportIndex = (t === results || t === evaluation || t === perClass) ? 3 : 2;
        if (!row || row[1].text !== code || row[reportIndex].text !== report || num(row[reportIndex+1].text) !== score) {
          throw new Error('DESED submission mismatch for ' + code);
        }
      }
      const metrics: Record<string,number> = { developmentFScore: dev };
      const numeric = (key:string, cell:string) => {
        if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('Invalid DESED value for ' + key);
        metrics[key] = Number(cell);
      };
      ['youtubeFScore','vimeoFScore','segmentFScore'].forEach((key,i) => numeric(key,evaluation[index][5+i].text));
      classes.forEach(([key],i) => numeric(key,perClass[index][5+i].text));
      const rate = /^(\d+(?:\.\d+)?)kHz$/i.exec(properties[index][4].text);
      if (!rate) throw new Error('Missing DESED rate in kHz');
      numeric('samplingRate',rate[1]);
      const hardware = complexity[index];
      if (hardware[4].text) numeric('complexity',hardware[4].text);
      if (hardware[5].text) numeric('subsystems',hardware[5].text);
      if (hardware[6].text) {
        const hours = /^(\d+(?:\.\d+)?)h\s+\((\d+)\s+[^)]+\)$/.exec(hardware[6].text);
        if (!hours) throw new Error('Unexpected DESED training time');
        numeric('trainingHours',hours[1]);
        numeric('trainingDevices',hours[2]);
      }
      const idx = used.get(code) ?? 0;
      used.set(code,idx+1);
      // The report ID is an actual publication panel on this page, including the challenge baseline.
      rows.push({model:c[4].text,setting:idx?code+' #'+(idx+1):code,submitter:base[2].text,
        link:feed+'#'+report,score,metrics});
    }
    return checked(rows, 2);
  },
};
export default board;
