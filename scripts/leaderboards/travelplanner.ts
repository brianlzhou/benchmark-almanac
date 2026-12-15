// Official leaderboard for the 1,000-query test. Validation results are
// auxiliary and join only on the entire configuration, including submitter.
// The paper adds GPT-4 difficulty breakdowns that the Space does not show.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://osunlp-travelplannerleaderboard.hf.space/config';
const headers = ['Model', 'Tool-use Strategy', 'Planning Strategy', 'Organization', 'Delivery Rate',
  'Commonsense Constraint Micro Pass Rate', 'Commonsense Constraint Macro Pass Rate',
  'Hard Constraint Micro Pass Rate', 'Hard Constraint Macro Pass Rate', 'Final Pass Rate'];
const names = ['delivery', 'commonsenseMicro', 'commonsenseMacro', 'hardMicro', 'hardMacro', 'final'];
type Node = { id: number; children?: Node[] };
type Part = { id: number; type: string; props: { label?: string; value?: { headers: string[]; data: unknown[][] } } };
type Data = { components: Part[]; layout: Node };

// Original TravelPlanner constraint analysis, arXiv:2402.01622.
const difficulty: Record<string, Record<string, number>> = {
  'Sole-planning, Direct': {
    easyWithinSandbox: 76.4, mediumWithinSandbox: 71.5, hardWithinSandbox: 79.3,
    easyCompleteInformation: 94.5, mediumCompleteInformation: 96.4, hardCompleteInformation: 96.2,
    easyWithinCurrentCity: 89.1, mediumWithinCurrentCity: 80.8, hardWithinCurrentCity: 82.4,
    easyReasonableCityRoute: 99.4, mediumReasonableCityRoute: 99.7, hardReasonableCityRoute: 99.1,
    easyDiverseRestaurants: 91.1, mediumDiverseRestaurants: 89.8, hardDiverseRestaurants: 87.8,
    easyDiverseAttractions: 100, mediumDiverseAttractions: 100, hardDiverseAttractions: 100,
    easyNonconfTransportation: 60.1, mediumNonconfTransportation: 56.5, hardNonconfTransportation: 87.5,
    easyMinimumNightsStay: 37.4, mediumMinimumNightsStay: 28.8, hardMinimumNightsStay: 30.1,
    easyBudget: 37.4, mediumBudget: 35.1, hardBudget: 25.1,
    mediumRoomRule: 31.5, hardRoomRule: 43.6, mediumCuisine: 57.5,
    hardCuisine: 46.7, mediumRoomType: 45.7, hardRoomType: 56.7,
    hardTransportation: 77.5, easy: 8, medium: 2.7,
    hard: 2.2,
  },
  'Two-stage': {
    easyWithinSandbox: 37.4, mediumWithinSandbox: 31.2, hardWithinSandbox: 33.9,
    easyCompleteInformation: 53.4, mediumCompleteInformation: 52.9, hardCompleteInformation: 58,
    easyWithinCurrentCity: 69.3, mediumWithinCurrentCity: 67.3, hardWithinCurrentCity: 68.3,
    easyReasonableCityRoute: 44.5, mediumReasonableCityRoute: 45.6, hardReasonableCityRoute: 54.9,
    easyDiverseRestaurants: 85.1, mediumDiverseRestaurants: 81.4, hardDiverseRestaurants: 86.8,
    easyDiverseAttractions: 94.3, mediumDiverseAttractions: 90.4, hardDiverseAttractions: 94,
    easyNonconfTransportation: 70.1, mediumNonconfTransportation: 73.3, hardNonconfTransportation: 83.1,
    easyMinimumNightsStay: 46.8, mediumMinimumNightsStay: 46.2, hardMinimumNightsStay: 51.1,
    easyBudget: 10.1, mediumBudget: 8.4, hardBudget: 4.4,
    mediumRoomRule: 5.6, hardRoomRule: 11.3, mediumCuisine: 10.8,
    hardCuisine: 11.4, mediumRoomType: 12.4, hardRoomType: 13.8,
    hardTransportation: 18.6, easy: 1.1, medium: 0.3,
    hard: 0.3,
  },
};
const difficultyConstraintStats: Leaderboard['stats'] = Object.fromEntries([
  ['WithinSandbox', 'Within sandbox', ['easy', 'medium', 'hard']],
  ['CompleteInformation', 'Complete information', ['easy', 'medium', 'hard']],
  ['WithinCurrentCity', 'Within current city', ['easy', 'medium', 'hard']],
  ['ReasonableCityRoute', 'Reasonable city route', ['easy', 'medium', 'hard']],
  ['DiverseRestaurants', 'Diverse restaurants', ['easy', 'medium', 'hard']],
  ['DiverseAttractions', 'Diverse attractions', ['easy', 'medium', 'hard']],
  ['NonconfTransportation', 'Non-conflicting transportation', ['easy', 'medium', 'hard']],
  ['MinimumNightsStay', 'Minimum nights stay', ['easy', 'medium', 'hard']],
  ['Budget', 'Budget', ['easy', 'medium', 'hard']],
  ['RoomRule', 'Room rule', ['medium', 'hard']],
  ['Cuisine', 'Cuisine', ['medium', 'hard']],
  ['RoomType', 'Room type', ['medium', 'hard']],
  ['Transportation', 'Transportation', ['hard']],
].flatMap(([suffix, label, levels]) =>
  (levels as string[]).map(level => [
    level + suffix,
    { name: `${level[0].toUpperCase()}${level.slice(1)}: ${label}`, unit: '%', better: 'higher' as const },
  ]),
));

const board: Leaderboard = {
  benchmark: 'travelplanner',
  url: 'https://huggingface.co/spaces/osunlp/TravelPlannerLeaderboard',
  feed,
  terms: 'The TravelPlanner authors publish official and participant scores on their public Space. The two GPT-4 breakdowns come from arXiv:2402.01622.',
  headline: 'Final pass rate across 1,000 test queries. The Space gives more decimal places than the paper. Two-stage delivery for Mixtral and validation commonsense for Gemini Pro differ slightly. Both paper values appear separately.',
  aliases: {
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'Mixtral-8×7B-MoE': 'mixtral-8x7b-instruct-v0-1',
    'Mistral-7B': 'mistral-7b-instruct-v0-2',
    'gpt-6.1-sol': 'gpt-6-1-sol',
  },
  harnesses: 'system',
 parts: {
   easy: { name: 'Easy', group: 'Difficulty' },
   medium: { name: 'Medium', group: 'Difficulty' },
   hard: { name: 'Hard', group: 'Difficulty' },
 },
 stats: {
   validationDelivery: {name: 'Validation delivery', unit: '%', better: 'higher'}, validationCommonsenseMicro: {name: 'Validation commonsense micro', unit: '%', better: 'higher'},
   validationCommonsenseMacro: {name: 'Validation commonsense macro', unit: '%', better: 'higher'}, validationHardMicro: {name: 'Validation hard micro', unit: '%', better: 'higher'},
   validationHardMacro: {name: 'Validation hard macro', unit: '%', better: 'higher'}, validationFinal: {name: 'Validation final pass rate', unit: '%', better: 'higher'},
   delivery: {name: 'Delivery pass rate', unit: '%', better: 'higher'}, commonsenseMicro: {name: 'Commonsense micro pass rate', unit: '%', better: 'higher'},
   commonsenseMacro: {name: 'Commonsense macro pass rate', unit: '%', better: 'higher'}, hardMicro: {name: 'Hard micro pass rate', unit: '%', better: 'higher'},
   hardMacro: {name: 'Hard macro pass rate', unit: '%', better: 'higher'},
   paperDelivery: {name: 'Two-stage delivery in the paper', unit: '%', better: 'higher'},
   paperValidationCommonsenseMicro: {name: 'Two-stage validation commonsense micro in the paper', unit: '%', better: 'higher'},
   ...difficultyConstraintStats,
 },

  async fetch() {
    const d: Data = JSON.parse(await fetchText(feed));
    const byId = new Map(d.components.map(c => [c.id, c]));
    const found = new Set<string>();
    const tests = new Map<string, LeaderboardRow>();
    const val = new Map<string, Record<string, number>>();
    function visit(node: Node): void {
      const tab = byId.get(node.id);
      if (tab?.type !== 'tabitem') return node.children?.forEach(visit);
      const m = tab.props.label?.trim().match(/^Results: (Test|Validation) \| (Two-Stage|Sole-Planning)$/);
      if (!m || found.has(m[0]) || node.children?.length !== 1) throw new Error('TravelPlanner: unexpected results tab');
      found.add(m[0]);
      const table = byId.get(node.children[0].id);
      const value = table?.props.value;
      if (table?.type !== 'dataframe' || !value || value.headers.join('|') !== headers.join('|')) {
        throw new Error('TravelPlanner: changed score columns');
      }
      for (const row of value.data) {
        if (row[0] === 'human') continue;
        const [id, tool, plan, submitter, ...values] = row;
        if (typeof id !== 'string' || typeof tool !== 'string' || typeof plan !== 'string' || typeof submitter !== 'string' ||
            !id || !tool || !plan || !submitter || values.length !== 6 ||
            !values.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100)) {
          throw new Error('TravelPlanner: incomplete run');
        }
        if ((m[2] === 'Two-Stage') !== (tool !== '-')) throw new Error('TravelPlanner: ambiguous tool use');
        const key = JSON.stringify([m[2], id, tool, plan, submitter]);
        const validation = m[1] === 'Validation';
        const metrics: Record<string, number> = {};
        for (let i = 0; i < (validation ? 6 : 5); i++) {
          const name = names[i];
          metrics[validation ? 'validation' + name[0].toUpperCase() + name.slice(1) : name] = values[i] as number;
        }
        if (validation) {
          if (val.has(key)) throw new Error('TravelPlanner: duplicate validation result');
          val.set(key, metrics);
          continue;
        }
        if (tests.has(key)) throw new Error('TravelPlanner: duplicate test result');
        let model = id === 'Gemini Pro' ? 'Gemini Pro (snapshot unspecified)' : id;
        let setting = m[2] === 'Two-Stage' ? 'Two-stage' : 'Sole-planning';
        let harness: string | undefined;
        if (submitter === 'TravelPlanner Team') {
          if (tool === '-') setting += ', ' + plan;
          else if (tool !== 'ReAct' || plan !== 'Direct') setting += ', ' + tool + ' / ' + plan;
          if (id === 'gpt-4-1106-preview' && difficulty[setting]) Object.assign(metrics, difficulty[setting]);
          if (id === 'Mixtral-8×7B-MoE' && setting === 'Two-stage') metrics.paperDelivery = 51.2;
          if (id === 'Gemini Pro' && setting === 'Two-stage') metrics.paperValidationCommonsenseMicro = 18.9;
        } else {
          if (id === 'gpt-6.1-sol (high)') {
            model = 'gpt-6.1-sol';
            setting += ', high';
          }
          harness = [tool === '-' ? '' : tool, plan].filter(Boolean).join(' / ');
        }
        tests.set(key, { model, setting, harness, submitter, score: values[5] as number, metrics });
      }
    }
    visit(d.layout);
    let paired = 0;
    for (const [key, row] of tests) {
      const v = val.get(key);
      if (v) { paired++; Object.assign(row.metrics!, v); }
    }
    const rows = [...tests.values()];
    if (found.size !== 4 || paired < 12 || rows.filter(r => r.metrics?.easy !== undefined).length !== 2) {
      throw new Error('TravelPlanner: incomplete split or original configurations');
    }
    return checked(rows, 14);
  },
};
export default board;
