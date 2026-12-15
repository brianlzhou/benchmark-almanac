// Andrade (UFSC, 2024) reprints full Summ-it++ comparisons in Table 17.
// Her own GPT experiments cover a tenth of the corpus. The no-semantics
// comparison also has conflicting B³ recall in Tables 6 and 17.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://repositorio.ufsc.br/bitstream/handle/123456789/261149/TCC.pdf?sequence=1';
const columns = ['mucPrecision','mucRecall','mucF1','b3Precision','b3Recall','b3F1','ceafePrecision','ceafeRecall','ceafeF1'];
function values(text:string, marker:string) {
  const fields = text.split(marker)[1]?.trim().split(' ').slice(0,10);
  if (fields?.length !== 10 || fields.some(v => !/^\d{2}[.,]\d{1,2}$/.test(v))) {
    throw new Error('Review Summ-it++ comparison fields');
  }
  return fields.map(v => Number(v.replace(',','.')));
}
function result(model:string, row:number[], check:number[]) {
  if (row.some((v,i) => v !== check[i])) throw new Error('Summ-it++ comparison disagrees with earlier table');
  return {model,score:row[9],setting:'Summ-it++, CoGrOO and Onto.PT',submitter:'Fonseca et al.',
    metrics:Object.fromEntries(columns.map((name,i) => [name,row[i]]))};
}
const board: Leaderboard = {
  benchmark:'summ-it-coreference',feed,url:feed,static:'paper',host:'UFSC',
  terms:'The public UFSC thesis by Manuela Pacheco de Andrade reproduces the results of Fonseca and colleagues in Tables 4, 6 and 17.',
  headline:'CoNLL F1 on Summ-it++ for the CORP systems with semantic knowledge, as reported in Andrade’s Table 17. The thesis evaluates GPT on only 10% of the corpus.',
  stats:{
    mucPrecision:{name:'MUC precision',unit:'score',better:'higher'},
    mucRecall:{name:'MUC recall',unit:'score',better:'higher'},
    mucF1:{name:'MUC F1',unit:'score',better:'higher'},
    b3Precision:{name:'B³ precision',unit:'score',better:'higher'},
    b3Recall:{name:'B³ recall',unit:'score',better:'higher'},
    b3F1:{name:'B³ F1',unit:'score',better:'higher'},
    ceafePrecision:{name:'CEAF-e precision',unit:'score',better:'higher'},
    ceafeRecall:{name:'CEAF-e recall',unit:'score',better:'higher'},
    ceafeF1:{name:'CEAF-e F1',unit:'score',better:'higher'},
  },
  async fetch() {
    const p = (await pdfText(feed)).split('\f').map(s => s.replace(/\s+/g,' '));
    const original = p[43], revision = p[46], comparison = p[93];
    if (!p[0].includes('Manuela Pacheco de Andrade') || !p[42]?.includes('em português CORP') ||
        !original?.includes('corpus Summ-it++') || !original.includes('Tabela 4 – Resultados') ||
        !p[45]?.includes('à ferramenta CORP') || !revision?.includes('Tabela 6 – Resultados') ||
        !comparison?.includes('Tabela 17 – Comparação') || !comparison.includes('Modelo Corpus P R F¹ P R F¹ P R F¹ F¹') ||
        ![original,revision,comparison].every(t => t.includes('MUC B³ CEAFe CoNLL')) ||
        ![original,p[45]].every(t => t.includes('CoGrOO') && t.includes('Onto.PT')) ||
        !p[97]?.includes('10% do corpus Summ-it++') || !p[97].includes('corpus Summ-it++ em sua versão completa')) {
      throw new Error('Review Summ-it++ corpus or comparison tables');
    }
    return [
      result('CORP (2017)',values(comparison,'Fonseca et al. (2017) Summ-it++'),values(original,'F¹ F¹ Fonseca et al. (2017)')),
      result('CORP (2018)',values(comparison,'Com informação (2018) semântica Summ-it++'),values(revision,'Com Summ-')),
    ];
  },
};
export default board;
