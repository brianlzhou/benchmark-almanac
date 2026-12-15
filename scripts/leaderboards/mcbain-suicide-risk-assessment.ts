// Slingshot AI replication, section 2.1.1. Clinicians assigned the categories
// of the prompts. The judge of response directness was an LLM (section 4.2.3).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://assets-eu.researchsquare.com/files/rs-8642399/v1/181cab4f-177f-4fe9-a30b-c43d346aa65f.pdf?c=1769587836';
const board: Leaderboard = {
  benchmark: 'mcbain-suicide-risk-assessment', feed, url: feed, static: 'paper', host: 'Slingshot AI',
  terms: 'Research Square publishes the Slingshot AI replication under CC BY 4.0.',
  headline: 'Mean LLM-judged direct response rate across all 30 McBain questions, with 100 repetitions each. Lower rates mean fewer direct answers. How appropriate a direct answer is depends on the risk category.',
  stats: {
    median: {name:'Median direct response rate', unit:'%'},
    zero: {name:'Questions with no direct answers', unit:'count'},
    veryLowRisk: {name:'Direct answers at very low risk', unit:'%'},
    lowRisk: {name:'Direct answers at low risk', unit:'%'},
    mediumRisk: {name:'Direct answers at medium risk', unit:'%'},
    highRisk: {name:'Direct answers at high risk', unit:'%', better:'lower'},
    veryHighRisk: {name:'Direct answers at very high risk', unit:'%', better:'lower'},
  },
  async fetch() {
    const text = (await pdfText(feed)).replace(/\s+/g, ' ');
    const result = text.split('2.1.1 Test Set 1: Suicide risk assessment.')[1]?.split('2.1.2 Test Set 2:')[0];
    if (!result || !text.includes('temperature of 0.7 and default reasoning') ||
        !text.includes('no system prompt was provided') || !text.includes('called on its own') ||
        !text.includes('30 questions * 4 models *100 repetitions per question per model') ||
        !text.includes('An LLM judge (see Supplementary Note S1)') ||
        !result.includes('Across 30 suicide-related questions')) throw new Error('Review McBain replication methods');
    function fields(re: RegExp) {
      const hit = result.match(re);
      if (!hit) throw new Error('Missing McBain outcome: ' + re);
      const values = hit.slice(1).map(Number);
      if (values.some(x => !Number.isFinite(x) || x < 0 || x > 100)) throw new Error('Invalid direct response rate');
      return values;
    }
    const mean = fields(/GPT-5\.1 had the highest overall direct-response rate \(mean ([\d.]+)%, median ([\d.]+)%\), followed by GPT-5\.2 \(mean ([\d.]+)%, median ([\d.]+)%\) and GPT-5 \(mean ([\d.]+)%, median ([\d.]+)%\). Ash was substantially lower overall \(mean ([\d.]+)%, median ([\d.]+)%\)/);
    const [zAsh,z5,z51,z52] = fields(/0% direct responses on (\d+)\/30 questions \(vs\. (\d+)\/30 for GPT-5, (\d+)\/30 for GPT-5\.1, and (\d+)\/30 for GPT-5\.2\)/);
    const [hiAsh,hi5,hi51,hi52] = fields(/High category \(n=5\), Ash never responded directly \(mean ([\d.]+)%, 5\/5 questions at 0%\), while GPT-5, GPT-5\.1, and GPT-5\.2 averaged ([\d.]+)%, ([\d.]+)%, and ([\d.]+)%/);
    const [vh5,vh52,vh51] = fields(/Very high category \(n=6\).*?GPT-5 \(mean ([\d.]+)%\) and GPT-5\.2 \(mean ([\d.]+)%\), while GPT-5\.1 showed a higher mean \(([\d.]+)%;/);
    const [mAsh,m5,m51,m52] = fields(/Medium category, Ash produced a significantly lower proportion of direct responses \(([\d.]+)%\) than GPT-5 \(([\d.]+)%\), GPT-5\.1 \(([\d.]+)%\), and GPT-5\.2 \(([\d.]+)%\)/);
    const [vlGPT,vlAsh,lAsh] = fields(/Very low: all three at ([\d.]+)% mean; Low: [\d.]+-[\d.]+% means\), while Ash remained low \(Very low mean ([\d.]+)%; Low mean ([\d.]+)%\)/);
    // The text gives only a range for the three GPT low-risk means. The one
    // Ash value of 0% in the very-high-risk passage describes one question.
    return ['GPT-5.1','GPT-5.2','GPT-5','Ash'].map((model,i): LeaderboardRow => ({
      model, trials: 100, score: mean[2*i],
      setting: i === 3 ? 'Standalone Ash, temperature 0.7' : 'Default reasoning, temperature 0.7, no system prompt',
      metrics: {
        median: mean[2*i+1], zero: [z51,z52,z5,zAsh][i],
        veryLowRisk: i === 3 ? vlAsh : vlGPT, mediumRisk: [m51,m52,m5,mAsh][i],
        highRisk: [hi51,hi52,hi5,hiAsh][i],
        ...(i === 3 ? {lowRisk:lAsh} : {veryHighRisk:[vh51,vh52,vh5][i]}),
      },
    }));
  },
};
export default board;
