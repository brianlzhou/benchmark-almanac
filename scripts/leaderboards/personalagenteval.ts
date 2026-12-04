// PersonalAgentEval: contributed by MatrAIx to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("personalagenteval", "personal-agents/personalagenteval");
delete source.chart;
source.stats = {"duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "toolCalls": {"name": "Tool calls per task", "unit": "count"}};
export default source;
