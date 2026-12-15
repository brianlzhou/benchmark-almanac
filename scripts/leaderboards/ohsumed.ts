// Tian and Zhang, PLOS ONE 2016, Tables 2–4. The LETOR 3.0 experiment
// covers all 106 queries. The fold 1 learning curve concerns convergence only.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4972358/fullTextXML';
const url = 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0157994';
const chen = {
  name: 'Chen et al. (2017)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5331172/#tab4',
  feed: 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC5331172/fullTextXML',
  terms: 'Chen et al. publish the kernel approximation comparison under CC BY. Europe PMC supplies the article XML.',
};
const counts = [1,2,4,8];
const measures = {ndcg1:'NDCG@1', ndcg3:'NDCG@3', ndcg5:'NDCG@5', p1:'P@1', p3:'P@3'};
const stats: Record<string,BoardStat> = Object.fromEntries(Object.entries(measures)
  .map(([id,name]) => [id,{name, unit: 'score', better: 'higher'}]));
for (const n of counts) {
  const processors = n === 1 ? '1 processor' : n + ' processors';
  stats['time' + n] = { name: 'Learning time, ' + processors, unit: 'seconds', better: 'lower',
    note: 'RankBCA five-fold timing experiment in Table 4.' };
  stats['speedup' + n] = { name: 'Speedup, ' + processors, unit: 'speedup', better: 'higher',
    note: 'RankBCA speed relative to serial execution, as reported in Table 4.' };
}
const board: Leaderboard = {
  benchmark: 'ohsumed', url, feed, static: 'paper', stats, sources: {chen},
  terms: 'Tian and Zhang published the results in PLOS ONE under CC BY. Europe PMC supplies the open article XML.',
  headline: 'Mean average precision on the 106 OHSUMED queries in LETOR. Tian and Zhang use five-fold cross-validation. Chen et al. also report precision and NDCG at fixed ranks.',
  async fetch() {
    const xml = await fetchText(feed);
    const src = text(xml);
    if (!src.includes('10.1371/journal.pone.0157994') || !src.includes('LETOR3.0 OHSUMED') ||
        !src.includes('348566 documents, 106 queries, and 16140 query-document pairs') ||
        !src.includes('Each dataset was subjected to a 5-fold cross validation') ||
        !src.includes('average of 10 valid experiments') || !src.includes('number of processors was set to eight') ||
        !src.includes('RankBCA took 1212 seconds to finish 5-fold validation learning on the OHSUMED dataset')) {
      throw new Error('Review OHSUMED evaluation protocol');
    }
    function articleTable(number: number, heading: string, size: number) {
      const section = xml.split('<table-wrap id="pone.0157994.t00' + number + '"')[1]?.split('</table-wrap>')[0];
      const cells = tables(section ?? '')[0]?.map(row => row.map(c => c.text));
      if (!cells || cells.length !== size + 1 || cells[0].join('|') !== heading) {
        throw new Error('Review OHSUMED Table ' + number);
      }
      return cells.slice(1);
    }
    const config = articleTable(2, 'Parameter|Meaning|Value', 5);
    if (config.map(c => c[2]).join('|') !== '7|60|0.5|64|10') throw new Error('Unexpected RankBCA configuration');
    const scores = articleTable(3, 'Algorithms|MAP(OHSUMED)|MAP(MQ2007)', 5);
    const times = articleTable(4, 'Processor number|Time/s|Speed-up ratio', 4);
    const metrics: Record<string,number> = {};
    for (const [i,[n,time,speed]] of times.entries()) {
      if (+n !== counts[i] || !/^[1-9]\d*$/.test(time) || !/^\d+(?:\.\d+)?$/.test(speed)) {
        throw new Error('Malformed RankBCA times');
      }
      metrics['time' + n] = Number(time);
      metrics['speedup' + n] = Number(speed);
    }
    if (metrics.time8 !== 1212 || metrics.speedup1 !== 1) throw new Error('Inconsistent RankBCA timings');
    if (scores.map(row => row[0]).join('|') !== 'RankSVM|RankBoost|ListNet|AdaRank-MAP|RankBCA') {
      throw new Error('Review OHSUMED comparators');
    }
    const rows = scores.map(([model,value]): LeaderboardRow => {
      if (!/^0\.\d{4}$/.test(value)) throw new Error('Invalid OHSUMED MAP');
      const row = { model, score: Number(value), link: url + '#pone-0157994-t003' };
      if (model !== 'RankBCA') return { ...row, setting: 'LETOR 3.0 baseline, 5-fold' };
      return { ...row, setting: 'LETOR 3.0, 5-fold, 8 processors, H=7, 60 iterations, clone factor 0.5, population 64',
        trials: 10, metrics };
    });
    const extra = await fetchText(chen.feed);
    const data = tables(extra.split('<table-wrap id="tab1"')[1]?.split('</table-wrap>')[0] ?? '')[0];
    const section = extra.split('<table-wrap id="tab4"')[1]?.split('</table-wrap>')[0] ?? '';
    const values = tables(section)[0]?.map(row => row.map(c => c.text)).filter(row => row.some(Boolean));
    if (!extra.includes('10.1155/2017/4629534') || !data?.some(row => row.map(c => c.text).slice(0,4).join('|') === 'OHSUMED|106|16,140|45') ||
        !text(section).includes('Performance comparison on OHSUMED data set.') ||
        !text(extra).includes('m is set to 500') || values?.length !== 10 ||
        values[0].join('|') !== '|' + Object.values(measures).join('|') + '|MAP') {
      throw new Error('Review the Chen et al. OHSUMED comparison');
    }
    for (const [label,...cells] of values.slice(1)) {
      const model = label.replace(/\s*\[\s*\d+\s*\]$/, '');
      if (cells.length !== 6 || cells.some(s => !/^0\.\d{4}$/.test(s))) throw new Error('Invalid OHSUMED result for ' + model);
      const score = Number(cells[5]);
      const metrics = Object.fromEntries(Object.keys(measures).map((k,i) => [k, Number(cells[i])]));
      const prior = rows.find(row => row.model === model);
      if (prior) {
        // The two studies print the same three LETOR baselines. Keep the more detailed table.
        if (prior.score !== score || prior.metrics || !['ListNet','AdaRank-MAP','RankBoost'].includes(model)) {
          throw new Error('Inconsistent OHSUMED result for ' + model);
        }
        Object.assign(prior, {source:'chen', metrics, link:chen.url});
      } else {
        const setting = model === 'RankNystöm' ? 'LETOR, Nyström approximation, m=500' :
          model === 'RankRandomFourier' ? 'LETOR, random Fourier features, m=500' : 'LETOR comparison';
        rows.push({model, score, source:'chen', link:chen.url, setting, metrics});
      }
    }
    if (rows.length !== 11) throw new Error('Review OHSUMED baseline overlap');
    return rows;
  },
};
export default board;
