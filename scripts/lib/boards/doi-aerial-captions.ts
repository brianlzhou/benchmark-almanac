// English image captioning. Read each comparison once. The RS-CapRet appendix also has
// retrieval experiments and ablations, which are outside this evaluation.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { pdfText } from './pdf-text.ts';
import { paperHtml } from './arxiv-throttled.ts';
import { flatInlinePaperTables } from './pb-ac-tables.ts';
import { numberIn, reviewedTable, sourceTable } from './doi-source-table.ts';

type Dataset = 'NWPU' | 'Sydney' | 'UCM';
const translationPaper = 'https://research.unl.pt/ws/portalfiles/portal/110465396/Silva_J_Magalh_es_J_Devis_T_Martins_B._2024._Multilingual_Vision-Language_Pre-training_for_the_Remote_Sensing_Domain..pdf';
const metrics = ['bleu1', 'bleu2', 'bleu3', 'bleu4', 'meteor', 'rouge'];

function captionScores(cells: string[], scale = 1) {
  const values: Record<string, number> = {};
  const convert = (s: string) => scale === 1 ? numberIn(s) : Number((numberIn(s) / scale).toFixed(4));
  metrics.forEach((k, i) => { if (cells[i] !== '-') values[k] = convert(cells[i]); });
  if (cells[7] && cells[7] !== 'NA') values.spice = numberIn(cells[7]);
  return { score: convert(cells[6]), metrics: values };
}

async function readWorkshop(feed: string, dataset: Dataset): Promise<LeaderboardRow[]> {
  const lines = (await pdfText(feed)).split('\n').map(s => s.normalize('NFKC').trim().replace(/\s+/g, ' ')).filter(Boolean);
  const index = lines.findIndex(s => s.startsWith('Table 1: Image Captioning results on the NWPU-Captions'));
  const header = lines[index + 1];
  if (index < 0 || !header.endsWith('BLEU-1 BLEU-2 BLEU-3 BLEU-4 METEOR ROUGE L CIDEr SPICE')) {
    throw new Error('Missing RS-CapRet captioning comparison');
  }
  const all = lines.slice(index + 2, index + 20);
  const start = { NWPU: 0, UCM: 8, Sydney: 13 }[dataset];
  const block = all.slice(start, start + (dataset === 'NWPU' ? 3 : 5));
  if (!block.some(l => l.startsWith(dataset + ' '))) throw new Error('Wrong RS-CapRet data set');
  return block.flatMap(line => {
    const fields = line.replace(dataset + ' ', '').replace(/ \([^)]*et al\., \d{4}\)/, '')
      .replace(/RS-CapRetf\s*inetuned/, 'RS-CapRet-finetuned').split(' ');
    if (fields.length !== 11) throw new Error('Unexpected RS-CapRet row');
    const [name, encoder, decoder, ...cells] = fields;
    // Use RSGPT's original results with higher precision below.
    if (name === 'RSGPT') return [];
    const finetuned = name.endsWith('-finetuned');
    const model = name.replace(/-finetuned$/, '');
    const setting = encoder + ' and ' + (decoder === 'LLamaV2' ? 'Llama 2 7B' : decoder) + (finetuned ? ', fine-tuned' : '');
    return [{ model, setting, ...captionScores(cells) }];
  });
}

async function readLmcap(dataset: Dataset): Promise<LeaderboardRow> {
  const lines = (await pdfText(translationPaper)).split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const start = lines.findIndex(s => s.startsWith('Table 6: LMCap image captioning results'));
  const table = lines.slice(start, start + 24);
  if (start < 0 || !table.includes('RSICD UCM-Captions Sydney-Captions NWPU-Captions') ||
      !table.includes('BLEU_1 BLEU_4 CIDEr BLEU_1 BLEU_4 CIDEr BLEU_1 BLEU_4 CIDEr BLEU_1 BLEU_4 CIDEr')) {
    throw new Error('Unexpected LMCap comparison');
  }
  // Both panels use the original English reference captions for the English result.
  const rows = table.filter(l => /^English \d/.test(l));
  if (rows.length !== 2 || rows[0] !== rows[1]) throw new Error('LMCap English results changed');
  const at = { UCM: 4, Sydney: 7, NWPU: 10 }[dataset];
  const [bleu1, bleu4, score] = rows[0].split(' ').slice(at, at + 3).map(numberIn);
  return {
    model: 'LMCap with RS-M-CLIP and TowerInstruct', setting: 'English, 6 examples, 4 retrieved captions',
    score, metrics: { bleu1, bleu4 }, link: translationPaper,
  };
}

async function readEarlier(dataset: 'UCM' | 'Sydney'): Promise<LeaderboardRow[]> {
  const ucm = dataset === 'UCM';
  const base = 'https://arxiv.org/html/1712.07835';
  const grids = flatInlinePaperTables(await paperHtml(base));
  const recurrent = reviewedTable(grids, ucm ? '02e152cd495f42894533' : '21d845bb4ae76bc1e8fc');
  const attention = reviewedTable(grids, ucm ? '1de0830718cf850f2e59' : '82171a9c96108dc5f25f');
  const original = [...recurrent.slice(1).map(([decoder, encoder, ...cells]) => ({
    model: encoder + ' + ' + decoder, ...captionScores(cells), link: base,
  })), ...attention.slice(1).map(([cnn, type, ...cells]) => ({
    model: cnn + ' with ' + type + ' attention', ...captionScores(cells), link: base,
  }))];
  const link = 'https://arxiv.org/html/2307.15266';
  const more = await sourceTable(link, ucm ? '4b085976ef3ddd562969' : '861a52a08de124e753be');
  // RSGPT explicitly prints these scores as percentages. Its VLAD and attention
  // baselines repeat the earlier tables, which give the unrounded scores.
  const additional = more.slice(1).flatMap(([name, ...cells]) => {
    if (/^(VLAD \+|Soft-attention|Hard-attention)/.test(name)) return [];
    const model = name.replace(/\s*\(ours\)$/, '').replace(/\s*\[\s*\d+\s*\]$/, '');
    const setting = model === 'RSGPT' ? 'Fine-tuned for 5 epochs' : undefined;
    return [{ model, setting, ...captionScores(cells, 100), link }];
  });
  return [...original, ...additional];
}

export async function aerialCaptions(feed: string, dataset: Dataset): Promise<LeaderboardRow[]> {
  const rows = await readWorkshop(feed, dataset);
  rows.push(await readLmcap(dataset));
  if (dataset !== 'NWPU') rows.push(...await readEarlier(dataset));
  return rows;
}
