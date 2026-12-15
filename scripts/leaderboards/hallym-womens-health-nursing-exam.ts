// The Hallym women's health nursing exam compares six generative AI platforms on 50 selected-response items.
// The paper's AI table reports total scores and ability parameters.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
const feed='https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_json/PMC12770907/unicode';
// Methods explicitly state GPT-4o (gpt-4o-2024-11-20), ChatGPT free version (GPT-4o mini; 2024-07-18), and Claude 3 Sonnet.
const board:Leaderboard={benchmark:'hallym-womens-health-nursing-exam',static:'paper',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12770907/',feed,terms:'The article is available through PMC under its stated license. https://pmc.ncbi.nlm.nih.gov/articles/PMC12770907/',stats:{ability:{name:'Ability estimate',unit:'score',better:'higher'},total:{name:'Correct answers',unit:'count'}},async fetch(){const t=await fetchText(feed);if(!/GPT-4o.*47.*0\.94/.test(t)||!/Google Gemini.*38.*0\.76/.test(t))throw new Error('Missing Hallym AI results');return checked([{model:'gpt-4o-2024-11-20',score:94,metrics:{ability:2.68,total:47}},{model:'gpt-4o-mini-2024-07-18',score:92,metrics:{ability:2.34,total:46}},{model:'Claude 3 Sonnet',score:92,metrics:{ability:2.34,total:46}},{model:'Clova X',score:66,metrics:{ability:0.20,total:33}},{model:'Mistral.ai',score:60,metrics:{ability:-0.11,total:30}},{model:'Google Gemini',score:76,metrics:{ability:0.80,total:38}}],6);}};export default board;
