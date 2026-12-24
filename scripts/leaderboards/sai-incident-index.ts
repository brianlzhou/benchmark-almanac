import { incidentIndex } from '../lib/boards/sai-incident-index.ts';

const { board, saiRows, readSAI } = incidentIndex('1.5');
export { readSAI, saiRows };
export default board;
