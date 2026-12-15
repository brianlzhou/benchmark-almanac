// MultiClinSum-2 at CLEF 2026, §9.3, Table 5 (p. 19), SummaC mean, median, standard deviation and extremes. Only the three systems with Langs. = 15 cover the full benchmark.
// Sections 5 and 8 identify the runs and generation settings. Appendix A, Tables 6–20, gives the eight other metrics by language. Section 6.3 defines no composite.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://ceur-ws.org/Vol-4283/paper2.pdf";
const systems = ["MCS-mT5-2epoch", "Llama3.1-8B-Ins (ZS)", "Qwen2.5-7B-Ins (ZS)"];
const languages = [["English", "EN"], ["Spanish", "ES"], ["Catalan", "CA"], ["French", "FR"], ["Portuguese", "PT"], ["Dutch", "NL"], ["Italian", "IT"], ["Romanian", "RO"], ["German", "DE"], ["Russian", "RU"], ["Czech", "CS"], ["Danish", "DA"], ["Greek", "EL"], ["Norwegian", "NO"], ["Swedish", "SV"]];
const fields = ["Rouge1", "Rouge2", "RougeLsum", "BertScore", "Faithfulness", "Completeness", "Fluency", "Consistency"];
const labels = ['ROUGE-1','ROUGE-2','ROUGE-Lsum','BERTScore','Faithfulness','Completeness','Fluency','Consistency'];
const stats: NonNullable<Leaderboard['stats']> = {
  median: { name: 'Median SummaC', unit: 'score', better: 'higher' },
  sd: { name: 'SummaC standard deviation', unit: 'score' },
  minimum: { name: 'Minimum SummaC', unit: 'score', better: 'higher' },
  maximum: { name: 'Maximum SummaC', unit: 'score', better: 'higher' },
};
for (const [language,iso] of languages) {
  fields.forEach((field,i) => {
    stats[iso.toLowerCase()+field] = { name: language + ', ' + labels[i], unit: 'score', better: 'higher' };
  });
}

const board: Leaderboard = {
  benchmark: "multiclinsum-2",
  url: "https://ceur-ws.org/Vol-4283/paper2.pdf#page=19",
  feed,
  host: "MultiClinSum-2 organizers",
  static: 'paper',
  terms: "The organizers’ CLEF 2026 overview is published by CEUR-WS under CC BY 4.0. The importer extracts attributed numerical results.",
  headline: "Mean SummaC factual consistency across all 15 languages, as published in Table 5. Higher scores indicate stronger support for the summary in the clinical case. The authors report the other eight metrics separately for each language.",
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const paper = await pdfText(feed);
    const table = paper.match(/Table 5\s+SummaC scores by team, ranked by mean score\.\s+Rank\s+Team\s+Langs\.\s+Mean\s+Median\s+std\s+min\s+max\s+([\s\S]*?)9\.4\./)?.[1];
    if (!table || !paper.includes('No composite ranking score is defined') || !paper.includes('1,024 new tokens') ||
        !paper.includes('temperature 𝑇 = 0.3') || !paper.includes('MCS-mT5-1epoch and MCS-mT5-2epoch') ||
        !paper.includes('512 tokens and target sequences to 256 tokens')) throw Error('MultiClinSum-2 protocol or Table 5 changed');
    const names = ['MCS-mT5-2epoch','Llama-3.1-8B-Instruct','Qwen2.5-7B-Instruct'];
    const complete = table.trim().split('\n').filter(l => /\s15\s/.test(l));
    if (complete.length !== systems.length) throw Error('Changed all-language coverage');
    const rows: LeaderboardRow[] = complete.map((line,i) => {
      const hit = line.trim().match(/^\d+\s+(.+?)\s+15\s+([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([-\d.]+)\s+([-\d.]+)$/);
      if (!hit || hit[1] !== systems[i]) throw Error('Unknown all-language system');
      const [score, median, sd, minimum, maximum] = hit.slice(2).map(Number);
      if (!(minimum >= -1 && minimum <= score && score <= maximum && maximum <= 1 &&
            minimum <= median && median <= maximum && sd >= 0)) throw Error('Invalid SummaC distribution');
      const setting = i === 0 ? 'Fine-tuned for 2 epochs, 512 input and 256 output tokens, length penalty 2, no repeated trigrams' :
        'Zero-shot, temperature 0.3, up to 1,024 new tokens';
      return { model: names[i], score, setting, harness: i === 0 ? undefined : 'vLLM',
        params: [0.738,8,7][i], metrics: { median, sd, minimum, maximum } };
    });
    const appendix = paper.split('A. Per-language Leaderboard Tables').at(-1)!;
    const blocks = appendix.split(/Table \d+\s+Per-language leaderboard for /).slice(1);
    if (blocks.length !== 15) throw Error('Incomplete MultiClinSum-2 language tables');
    blocks.forEach((block,index) => {
      const [language,iso] = languages[index];
      if (!block.startsWith(language+' ('+iso+'), ranked by BERTScore') ||
          !/Team Name\s+Run\s+R-1 \(R-2\)\s+R-L\s+BERTScore\s+Faith\.\s+Compl\.\s+Fluen\.\s+Consist\./.test(block)) {
        throw Error('Changed language table or metric labels');
      }
      systems.forEach((system,i) => {
        const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith(system+' '));
        const cells = lines[0]?.slice(system.length).trim().split(/\s+/);
        if (lines.length !== 1 || cells.length !== 9 || cells.shift() !== '1' || !/^\(0\.\d{3}\)$/.test(cells[1])) {
          throw Error('Missing or changed language run for '+system);
        }
        fields.forEach((field,j) => {
          const value = cells[j].replace(/[()]/g,'');
          if (!/^(?:0\.\d{3}|1\.000)$/.test(value)) throw Error('Invalid language score');
          rows[i].metrics![iso.toLowerCase()+field] = Number(value);
        });
      });
    });
    return checkedRows(rows, 3, 'MultiClinSum-2');
  },
};
export default board;
