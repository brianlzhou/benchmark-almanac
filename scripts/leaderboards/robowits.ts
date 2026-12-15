// RoboWits. Authors’ README, Benchmark, RoboWits-Full and RoboWits-10, lines 266 to 323.
// Use each published Average entry. Seed and mutation results pair a success percentage with mean progress.
// The project page identifies Astra-Policy as a system using GPT-6 Astra and describes the different episode budgets.
// The 10-task comparison repeats 160 measurements for these policies. Check the overlap. Fable 5.2 appears only on that subset.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://raw.githubusercontent.com/UMass-Embodied-AGI/RoboWits/HEAD/README.md";
const id = "robowits";
const site = "https://umass-embodied-agi.github.io/RoboWits/";

export function parsePaper(text: string, siteText: string): LeaderboardRow[] {
  for (const field of ["## Benchmark", "### RoboWits-Full", "### RoboWits-10", "Success rate and average progress score over 50 episodes for seed and 20 episodes for mutations", "**Average**"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  if (!siteText.includes('Astra-Policy') || !siteText.includes('smaller budgets') ||
      !siteText.includes('50 episodes per seed task and 20 episodes per mutation')) throw new Error('RoboWits protocol changed');
  const tasks = ["01 Align Blocks", "02 Retrieve Cube", "03 Gap Retrieve", "04 Pinch Card", "05 Roll Up Ball", "06 Dominos", "07 Stand Pages", "08 Round Dough Sheet", "09 Hold Cup", "10 Collect Screws", "11 Place Tall Box", "12 Ball Into Bottle", "13 Cover With Lid", "14 Stack Cubes", "15 Separate Marbles & Sand", "16 Stand Bulb", "17 Ball Onto Tower", "18 Cylinder Through Hole", "19 Stack Bowls", "20 Ball Into Jar", "21 Seal Colander", "22 Stabilize Egg", "23 Place Book", "24 Raise Platform", "25 Water Into Mug", "26 Align Chopsticks", "27 Retrieve Roll", "28 Move Cube", "29 Balance Board", "30 Differentiate Cubes"];
  const models = ['GPT-6 Astra','π0.5','π0','ACT'];
  const fields = ['SeedSuccess','SeedProgress','MutationSuccess','MutationProgress'];
  const cells = (line: string) => line.trim().slice(1,-1).split('|').map(s => s.trim());
  function read(name: string, labels: string[], expected: number) {
    const section = text.split('### ' + name)[1]?.split(/^##/m)[0];
    if (!section) throw new Error('Missing RoboWits ' + name);
    const [head,,group,...entries] = section.split(/\r?\n/).filter(s => s.startsWith('|')).map(cells);
    if (head.slice(1).filter(Boolean).join('|') !== labels.join('|') ||
        group.slice(1).join('|') !== labels.flatMap(() => ['Seed','Mut']).join('|') ||
        entries.length !== expected+1 || entries.at(-1)?.[0] !== '**Average**') throw new Error('RoboWits columns changed');
    const result = new Map<string, number[]>();
    for (const [task,...values] of entries) {
      if (result.has(task) || values.length !== 2*labels.length || (task !== '**Average**' && !tasks.includes(task))) throw new Error('Invalid RoboWits task');
      result.set(task, values.flatMap(s => {
        const pair = /^(\d+\.\d+)%,\s*(\d+\.\d+)$/.exec(s);
        if (!pair || Number(pair[1])>100 || Number(pair[2])>1) throw new Error('Invalid RoboWits values');
        return [Number(pair[1]),Number(pair[2])];
      }));
    }
    return result;
  }
  const full = read('RoboWits-Full',models,30);
  const small = read('RoboWits-10',['Fable 5.2',...models],10);
  for (const [task,v] of small) {
    if (task !== '**Average**' && full.get(task)?.join('|') !== v.slice(4).join('|')) throw new Error('RoboWits repeated task mismatch');
  }
  const rows: LeaderboardRow[] = models.map((model, j) => {
    const pos = 4*j;
    const [seedSuccess,seedProgress,score,mutationProgress] = full.get('**Average**')!.slice(pos,pos+4);
    const metrics: Record<string, number> = { seedSuccess,seedProgress,mutationProgress };
    for (const [k,field] of fields.entries()) {
      metrics['subset'+field] = small.get('**Average**')![pos+4+k];
      for (const task of tasks) metrics['task'+task.slice(0,2)+field] = full.get(task)![pos+k];
    }
    const astra = model === 'GPT-6 Astra';
    return { model, score, metrics, harness: astra ? 'Astra-Policy' : undefined,
      setting: astra ? 'Zero-shot, smaller episode budget' : 'Fine-tuned on RoboWits demonstrations' };
  });
  return checked(rows, 4);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://github.com/UMass-Embodied-AGI/RoboWits#benchmark",
  feed,
  terms: "The authors report these results in the public RoboWits repository. See the project for terms and attribution. https://github.com/UMass-Embodied-AGI/RoboWits",
  headline: "Mean success on mutated variants across all 30 RoboWits-Full tasks. The authors report seed success separately. Astra-Policy ran fewer episodes than the fine-tuned policies.",
  harnesses: "system",
  parts: {
    subsetSeedSuccess: { name: "RoboWits-10 seed success", unit: "%", better: "higher", group: "Seed success" },
    subsetSeedProgress: { name: "RoboWits-10 seed progress", unit: "score", better: "higher", group: "Seed progress" },
    subsetMutationSuccess: { name: "RoboWits-10 mutation success", unit: "%", better: "higher", group: "Mutation success" },
    subsetMutationProgress: { name: "RoboWits-10 mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task01SeedSuccess: { name: "01 Align Blocks seed success", unit: "%", better: "higher", group: "Seed success" },
    task01SeedProgress: { name: "01 Align Blocks seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task01MutationSuccess: { name: "01 Align Blocks mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task01MutationProgress: { name: "01 Align Blocks mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task02SeedSuccess: { name: "02 Retrieve Cube seed success", unit: "%", better: "higher", group: "Seed success" },
    task02SeedProgress: { name: "02 Retrieve Cube seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task02MutationSuccess: { name: "02 Retrieve Cube mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task02MutationProgress: { name: "02 Retrieve Cube mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task03SeedSuccess: { name: "03 Gap Retrieve seed success", unit: "%", better: "higher", group: "Seed success" },
    task03SeedProgress: { name: "03 Gap Retrieve seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task03MutationSuccess: { name: "03 Gap Retrieve mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task03MutationProgress: { name: "03 Gap Retrieve mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task04SeedSuccess: { name: "04 Pinch Card seed success", unit: "%", better: "higher", group: "Seed success" },
    task04SeedProgress: { name: "04 Pinch Card seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task04MutationSuccess: { name: "04 Pinch Card mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task04MutationProgress: { name: "04 Pinch Card mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task05SeedSuccess: { name: "05 Roll Up Ball seed success", unit: "%", better: "higher", group: "Seed success" },
    task05SeedProgress: { name: "05 Roll Up Ball seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task05MutationSuccess: { name: "05 Roll Up Ball mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task05MutationProgress: { name: "05 Roll Up Ball mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task06SeedSuccess: { name: "06 Dominos seed success", unit: "%", better: "higher", group: "Seed success" },
    task06SeedProgress: { name: "06 Dominos seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task06MutationSuccess: { name: "06 Dominos mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task06MutationProgress: { name: "06 Dominos mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task07SeedSuccess: { name: "07 Stand Pages seed success", unit: "%", better: "higher", group: "Seed success" },
    task07SeedProgress: { name: "07 Stand Pages seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task07MutationSuccess: { name: "07 Stand Pages mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task07MutationProgress: { name: "07 Stand Pages mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task08SeedSuccess: { name: "08 Round Dough Sheet seed success", unit: "%", better: "higher", group: "Seed success" },
    task08SeedProgress: { name: "08 Round Dough Sheet seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task08MutationSuccess: { name: "08 Round Dough Sheet mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task08MutationProgress: { name: "08 Round Dough Sheet mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task09SeedSuccess: { name: "09 Hold Cup seed success", unit: "%", better: "higher", group: "Seed success" },
    task09SeedProgress: { name: "09 Hold Cup seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task09MutationSuccess: { name: "09 Hold Cup mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task09MutationProgress: { name: "09 Hold Cup mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task10SeedSuccess: { name: "10 Collect Screws seed success", unit: "%", better: "higher", group: "Seed success" },
    task10SeedProgress: { name: "10 Collect Screws seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task10MutationSuccess: { name: "10 Collect Screws mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task10MutationProgress: { name: "10 Collect Screws mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task11SeedSuccess: { name: "11 Place Tall Box seed success", unit: "%", better: "higher", group: "Seed success" },
    task11SeedProgress: { name: "11 Place Tall Box seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task11MutationSuccess: { name: "11 Place Tall Box mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task11MutationProgress: { name: "11 Place Tall Box mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task12SeedSuccess: { name: "12 Ball Into Bottle seed success", unit: "%", better: "higher", group: "Seed success" },
    task12SeedProgress: { name: "12 Ball Into Bottle seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task12MutationSuccess: { name: "12 Ball Into Bottle mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task12MutationProgress: { name: "12 Ball Into Bottle mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task13SeedSuccess: { name: "13 Cover With Lid seed success", unit: "%", better: "higher", group: "Seed success" },
    task13SeedProgress: { name: "13 Cover With Lid seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task13MutationSuccess: { name: "13 Cover With Lid mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task13MutationProgress: { name: "13 Cover With Lid mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task14SeedSuccess: { name: "14 Stack Cubes seed success", unit: "%", better: "higher", group: "Seed success" },
    task14SeedProgress: { name: "14 Stack Cubes seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task14MutationSuccess: { name: "14 Stack Cubes mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task14MutationProgress: { name: "14 Stack Cubes mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task15SeedSuccess: { name: "15 Separate Marbles & Sand seed success", unit: "%", better: "higher", group: "Seed success" },
    task15SeedProgress: { name: "15 Separate Marbles & Sand seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task15MutationSuccess: { name: "15 Separate Marbles & Sand mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task15MutationProgress: { name: "15 Separate Marbles & Sand mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task16SeedSuccess: { name: "16 Stand Bulb seed success", unit: "%", better: "higher", group: "Seed success" },
    task16SeedProgress: { name: "16 Stand Bulb seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task16MutationSuccess: { name: "16 Stand Bulb mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task16MutationProgress: { name: "16 Stand Bulb mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task17SeedSuccess: { name: "17 Ball Onto Tower seed success", unit: "%", better: "higher", group: "Seed success" },
    task17SeedProgress: { name: "17 Ball Onto Tower seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task17MutationSuccess: { name: "17 Ball Onto Tower mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task17MutationProgress: { name: "17 Ball Onto Tower mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task18SeedSuccess: { name: "18 Cylinder Through Hole seed success", unit: "%", better: "higher", group: "Seed success" },
    task18SeedProgress: { name: "18 Cylinder Through Hole seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task18MutationSuccess: { name: "18 Cylinder Through Hole mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task18MutationProgress: { name: "18 Cylinder Through Hole mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task19SeedSuccess: { name: "19 Stack Bowls seed success", unit: "%", better: "higher", group: "Seed success" },
    task19SeedProgress: { name: "19 Stack Bowls seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task19MutationSuccess: { name: "19 Stack Bowls mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task19MutationProgress: { name: "19 Stack Bowls mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task20SeedSuccess: { name: "20 Ball Into Jar seed success", unit: "%", better: "higher", group: "Seed success" },
    task20SeedProgress: { name: "20 Ball Into Jar seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task20MutationSuccess: { name: "20 Ball Into Jar mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task20MutationProgress: { name: "20 Ball Into Jar mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task21SeedSuccess: { name: "21 Seal Colander seed success", unit: "%", better: "higher", group: "Seed success" },
    task21SeedProgress: { name: "21 Seal Colander seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task21MutationSuccess: { name: "21 Seal Colander mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task21MutationProgress: { name: "21 Seal Colander mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task22SeedSuccess: { name: "22 Stabilize Egg seed success", unit: "%", better: "higher", group: "Seed success" },
    task22SeedProgress: { name: "22 Stabilize Egg seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task22MutationSuccess: { name: "22 Stabilize Egg mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task22MutationProgress: { name: "22 Stabilize Egg mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task23SeedSuccess: { name: "23 Place Book seed success", unit: "%", better: "higher", group: "Seed success" },
    task23SeedProgress: { name: "23 Place Book seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task23MutationSuccess: { name: "23 Place Book mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task23MutationProgress: { name: "23 Place Book mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task24SeedSuccess: { name: "24 Raise Platform seed success", unit: "%", better: "higher", group: "Seed success" },
    task24SeedProgress: { name: "24 Raise Platform seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task24MutationSuccess: { name: "24 Raise Platform mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task24MutationProgress: { name: "24 Raise Platform mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task25SeedSuccess: { name: "25 Water Into Mug seed success", unit: "%", better: "higher", group: "Seed success" },
    task25SeedProgress: { name: "25 Water Into Mug seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task25MutationSuccess: { name: "25 Water Into Mug mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task25MutationProgress: { name: "25 Water Into Mug mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task26SeedSuccess: { name: "26 Align Chopsticks seed success", unit: "%", better: "higher", group: "Seed success" },
    task26SeedProgress: { name: "26 Align Chopsticks seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task26MutationSuccess: { name: "26 Align Chopsticks mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task26MutationProgress: { name: "26 Align Chopsticks mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task27SeedSuccess: { name: "27 Retrieve Roll seed success", unit: "%", better: "higher", group: "Seed success" },
    task27SeedProgress: { name: "27 Retrieve Roll seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task27MutationSuccess: { name: "27 Retrieve Roll mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task27MutationProgress: { name: "27 Retrieve Roll mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task28SeedSuccess: { name: "28 Move Cube seed success", unit: "%", better: "higher", group: "Seed success" },
    task28SeedProgress: { name: "28 Move Cube seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task28MutationSuccess: { name: "28 Move Cube mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task28MutationProgress: { name: "28 Move Cube mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task29SeedSuccess: { name: "29 Balance Board seed success", unit: "%", better: "higher", group: "Seed success" },
    task29SeedProgress: { name: "29 Balance Board seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task29MutationSuccess: { name: "29 Balance Board mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task29MutationProgress: { name: "29 Balance Board mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
    task30SeedSuccess: { name: "30 Differentiate Cubes seed success", unit: "%", better: "higher", group: "Seed success" },
    task30SeedProgress: { name: "30 Differentiate Cubes seed progress", unit: "score", better: "higher", group: "Seed progress" },
    task30MutationSuccess: { name: "30 Differentiate Cubes mutation success", unit: "%", better: "higher", group: "Mutation success" },
    task30MutationProgress: { name: "30 Differentiate Cubes mutation progress", unit: "score", better: "higher", group: "Mutation progress" },
  },
  stats: {
    seedSuccess: { name: "Seed success rate", unit: "%", better: "higher" },
    seedProgress: { name: "Seed mean progress", unit: "score", better: "higher" },
    mutationProgress: { name: "Mutation mean progress", unit: "score", better: "higher" },
  },
  async fetch() {
    return parsePaper(await fetchText(feed), await fetchText(site));
  },
} satisfies Leaderboard;
