// Agent Tasks: contributed by monday.com to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("monday-com-agent-tasks", "agentic-workflows/monday-com-agent-tasks");
delete source.chart;
source.stats = {"k": {"name": "Attempts (k)", "unit": "count"}, "toolCalls": {"name": "Tool calls per task", "unit": "count"}};
export default source;
