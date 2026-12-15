// The authors print episode returns on the Avg All bars. Do not reconstruct
// a headline or confidence interval from the secondary detailed results.
import type { BoardPart, Leaderboard } from './types.ts';
import { checkProjectImage } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://aalmuzairee.github.io/SADA/static/images/robustness.png';
const detail = 'https://raw.githubusercontent.com/aalmuzairee/SADA/master/static/images/repo/overall_results.png';
// The chart legend runs SADA, SVEA, DrQ + Aug, DrQ. Use the detail table's reverse order here.
const bars = [
  { model: 'DrQ', score: 253, geometric: 184, photometric: 322 },
  { model: 'DrQ + Aug', score: 231, geometric: 217, photometric: 246 },
  { model: 'SVEA', score: 380, geometric: 232, photometric: 527 },
  { model: 'SADA', score: 674, geometric: 690, photometric: 658 },
];
const tasks = ['Walker Walk', 'Walker Stand', 'Cheetah Run', 'Finger Spin', 'Cartpole Swingup', 'Cup Catch'];
// The project README's twelve panels give mean ± standard deviation over five seeds.
const panels: [string, string[]][] = [
  ['Rotate Easy', [
    '232±23 166±33 278±21 808±90*',
    '408±24 329±113 505±24 958±6*',
    '89±10 84±44 127±26 302±57*',
    '116±39 618±80 148±15 870±152*',
    '228±29 219±17 295±23 743±56*',
    '409±45 111±40 408±150 909±30*',
  ]],
  ['Rotate Hard', [
    '133±11 147±22 154±7 799±89*',
    '268±11 288±79 330±20 960±9*',
    '46±3 86±48 72±16 290±80*',
    '59±20 603±116 75±7 862±149*',
    '178±15 211±19 219±9 746±57*',
    '277±38 107±46 241±76 908±39*',
  ]],
  ['Shift Easy', [
    '63±8 153±32 288±36 824±95*',
    '299±73 307±89 656±53 962±5*',
    '35±7 104±45 90±28 348±27*',
    '287±84 772±23 386±47 903±152',
    '274±43 212±20 421±80 798±33*',
    '884±77 128±60 771±353 947±15',
  ]],
  ['Shift Hard', [
    '36±2 93±25 58±8 641±139*',
    '161±12 251±59 228±30 870±38*',
    '11±4 54±30 23±15 284±26*',
    '3±2 573±38 13±15 802±112*',
    '206±31 189±29 284±53 719±59*',
    '676±91 131±50 674±284 871±62',
  ]],
  ['Rotate Shift Easy', [
    '43±5 107±32 102±13 663±140*',
    '196±27 280±83 327±19 897±30*',
    '12±6 50±24 25±9 231±44*',
    '2±2 381±83 3±2 732±93*',
    '139±28 189±12 195±14 644±71*',
    '353±93 131±64 369±147 815±70*',
  ]],
  ['Rotate Shift Hard', [
    '34±3 57±11 38±4 307±70*',
    '147±10 191±35 180±19 652±78*',
    '6±2 19±13 13±6 131±18*',
    '1±0 155±61 0±0 476±46*',
    '111±16 172±12 149±12 497±33*',
    '189±52 144±80 204±72 668±102*',
  ]],
  ['Color Easy', [
    '582±47 228±48 755±55 837±70*',
    '826±39 333±103 900±47 965±10*',
    '341±42* 88±39 203±89 252±69',
    '795±61 693±74 924±33 895±162',
    '696±54 230±28 542±104 704±33',
    '833±37 139±62 821±322 969±5',
  ]],
  ['Color Hard', [
    '265±41 238±44 667±51 825±72*',
    '527±65 355±121 861±60 963±7*',
    '178±25 87±35 133±73 239±75',
    '466±73 661±76 802±108 868±150',
    '441±43 240±22 478±101 716±34*',
    '520±68 157±66 779±320 961±11',
  ]],
  ['Video Easy', [
    '390±56 132±33 788±103 791±56',
    '603±41 279±63 945±13 923±45',
    '75±52 49±9 102±56 121±59',
    '441±39 654±88 774±137 875±157',
    '375±54 204±34 427±85 524±49*',
    '523±21 150±45 736±303 934±23',
  ]],
  ['Video Hard', [
    '36±5 166±29 264±57 270±31',
    '154±17 225±47 429±95 702±65*',
    '25±16 75±20 28±8 82±20',
    '7±4 234±29 263±123 566±118*',
    '98±21 154±26 259±32 363±31*',
    '111±31 152±55 416±252 662±43*',
  ]],
  ['Color Video Easy', [
    '208±49 219±36 681±44 791±59*',
    '487±28 330±105 852±36 945±15*',
    '60±36 64±16 100±58 153±64',
    '310±30 653±74 705±147 850±150',
    '327±43 217±23 427±86 570±38*',
    '447±61 160±54 716±318 931±36',
  ]],
  ['Color Video Hard', [
    '42±10 215±37 421±67 686±61*',
    '170±17 288±84 659±69 906±30*',
    '26±17 82±23 44±24 99±43',
    '2±2 365±52 307±139 633±106*',
    '94±17 166±30 294±45 426±39*',
    '122±48 163±77 484±291 697±37',
  ]],
];

const parts: Record<string, BoardPart> = {
  geometric: { name: 'Avg Geometric', group: 'Test shift' },
  photometric: { name: 'Avg Photometric', group: 'Test shift' },
};
const runs = bars.map(({ model, score, geometric, photometric }) => ({
  model, score, trials: 5, metrics: { geometric, photometric } as Record<string, number>,
}));
for (const [group, rows] of panels) {
  if (rows.length !== tasks.length) throw new Error('Incomplete DMC-GB2 panel');
  rows.forEach((line, i) => {
    const key = (group + ' ' + tasks[i]).replaceAll(' ', '').replace(/^./, c => c.toLowerCase());
    const cells = line.split(' ');
    if (cells.length !== runs.length || parts[key]) throw new Error('Invalid DMC-GB2 panel');
    const winner = cells.findIndex(cell => cell.endsWith('*'));
    parts[key] = { name: tasks[i], group };
    if (winner >= 0) parts[key].note = 'The authors mark ' + runs[winner].model + ' ahead of all other methods at 95% confidence.';
    cells.forEach((cell, j) => {
      const match = /^(\d+)±(\d+)\*?$/.exec(cell);
      if (!match) throw new Error('Invalid DMC-GB2 result');
      runs[j].metrics[key] = Number(match[1]);
      runs[j].metrics[key + 'Std'] = Number(match[2]);
    });
  });
}
const board: Leaderboard = {
  benchmark: 'dmc-gb2',
  url: 'https://aalmuzairee.github.io/SADA/',
  feed,
  static: 'paper',
  terms: 'The authors publish the Overall Robustness chart on the SADA project page and the detailed results in the DMC-GB2 README.',
  headline: 'Avg All is the published episode reward across six tasks and both geometric and photometric test shifts, over five seeds.',
  parts,
  async fetch() {
    await checkProjectImage(feed, '2225278366db1c882c7f82bd877878872d028a177586bc652da4b89debbe9407');
    await checkProjectImage(detail, 'f232e2b679a8e61e9ea44307066cb8c6089c3cc5f2413e470ac452a1ab4e75ae');
    return runs.map(r => ({ ...r, metrics: { ...r.metrics } }));
  },
};
export default board;
