// Agentic Shopping: contributed by Align AI to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("align-ai-agentic-shopping", "computer-use/align-ai-agentic-shopping");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "scored": {"name": "Cases scored", "unit": "count"}};
export default source;
