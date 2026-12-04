// BiomniBench-DA v2: contributed by Phylo to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("biomnibench-da-v2", "life-sciences/biomnibench-da-v2");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}};
export default source;
