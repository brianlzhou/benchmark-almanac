// MISTT Bench: contributed by Bluejay to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("mistt-bench", "speech-to-text/mistt-bench");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}};
export default source;
