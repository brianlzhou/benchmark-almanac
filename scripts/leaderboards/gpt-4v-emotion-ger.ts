import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2312.04293';

function splitSlashNums(cell: string | undefined): number[] {
  if (!cell) return [];
  return cell
    .split('/')
    .map((s) => firstNum(s))
    .filter((v): v is number => v !== undefined);
}

export default {
  benchmark: 'gpt-4v-emotion-ger',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Generalized Emotion Recognition (arXiv:${ARXIV}, Tables 3 to 8).`,
  headline: 'Unweighted mean zero-shot accuracy/recall/F-score (%) of GPT-4V (gpt-4-vision-preview) across all 21 datasets spanning six emotion recognition tasks from Tables 3 to 8 (using Twitter I 5-agree per Figure 1 and 3-frame video sampling in Table 8), with all dataset and task-average scores in parts.',
  parts: {
    vsaAvg: { name: 'Visual Sentiment Analysis Average', group: 'Task Average' },
    microAvg: { name: 'Micro-Expression Recognition Average', group: 'Task Average' },
    tsaAvg: { name: 'Tweet Sentiment Analysis Average', group: 'Task Average' },
    multiAvg: { name: 'Multimodal Emotion Recognition Average', group: 'Task Average' },
    ferAvg: { name: 'Facial Emotion Recognition Average', group: 'Task Average' },
    dferAvg: { name: 'Dynamic Facial Emotion Recognition Average', group: 'Task Average' },
    twitterI5: { name: 'Twitter I (5-agree)', group: 'Visual Sentiment Analysis' },
    twitterI4: { name: 'Twitter I (4-agree)', group: 'Visual Sentiment Analysis' },
    twitterI3: { name: 'Twitter I (3-agree)', group: 'Visual Sentiment Analysis' },
    twitterII: { name: 'Twitter II', group: 'Visual Sentiment Analysis' },
    abstract: { name: 'Abstract', group: 'Visual Sentiment Analysis' },
    artPhoto: { name: 'ArtPhoto', group: 'Visual Sentiment Analysis' },
    casme: { name: 'CASME', group: 'Micro-Expression Recognition' },
    casmeII: { name: 'CASME II', group: 'Micro-Expression Recognition' },
    samm: { name: 'SAMM', group: 'Micro-Expression Recognition' },
    mvsaSingle: { name: 'MVSA-Single', group: 'Tweet Sentiment Analysis' },
    mvsaMultiple: { name: 'MVSA-Multiple', group: 'Tweet Sentiment Analysis' },
    cmuMosi: { name: 'CMU-MOSI', group: 'Multimodal Emotion Recognition' },
    chSims: { name: 'CH-SIMS', group: 'Multimodal Emotion Recognition' },
    merMulti: { name: 'MER-MULTI', group: 'Multimodal Emotion Recognition' },
    ckPlus: { name: 'CK+', group: 'Facial Emotion Recognition' },
    sfew2: { name: 'SFEW 2.0', group: 'Facial Emotion Recognition' },
    rafDb: { name: 'RAF-DB', group: 'Facial Emotion Recognition' },
    ferPlus: { name: 'FERPlus', group: 'Facial Emotion Recognition' },
    affectNet: { name: 'AffectNet', group: 'Facial Emotion Recognition' },
    dfew: { name: 'DFEW', group: 'Dynamic Facial Emotion Recognition' },
    ferv39k: { name: 'FERV39k', group: 'Dynamic Facial Emotion Recognition' },
    ravdess: { name: 'RAVDESS', group: 'Dynamic Facial Emotion Recognition' },
    enterface05: { name: 'eNTERFACE05', group: 'Dynamic Facial Emotion Recognition' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /visual sentiment analysis/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /micro-expression recognition/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /tweet sentiment analysis/i.test(t.caption));
    const t6 = tables.find((t) => /Table 6:/i.test(t.caption) && /multimodal emotion recognition/i.test(t.caption));
    const t7 = tables.find((t) => /Table 7:/i.test(t.caption) && /facial emotion recognition/i.test(t.caption) && !/dynamic/i.test(t.caption));
    const t8 = tables.find((t) => /Table 8:/i.test(t.caption) && /dynamic facial emotion recognition/i.test(t.caption));
    if (!t3 || !t4 || !t5 || !t6 || !t7 || !t8) {
      throw new Error('gpt-4v-emotion-ger: missing one or more results tables (Tables 3 to 8)');
    }

    const findRow = (rows: string[][], re: RegExp) => rows.find((r) => re.test((r[0] ?? '').trim()));

    const r3 = findRow(t3.rows, /^GPT-4V$/i);
    const r4 = findRow(t4.rows, /^GPT-4V$/i);
    const r5 = findRow(t5.rows, /^GPT-4V$/i);
    const r6 = findRow(t6.rows, /^GPT-4V$/i);
    const r7 = findRow(t7.rows, /^GPT-4V$/i);
    const r8 = findRow(t8.rows, /^GPT-4V\s*\(3-frm\)$/i);
    if (!r3 || !r4 || !r5 || !r6 || !r7 || !r8) {
      throw new Error('gpt-4v-emotion-ger: missing GPT-4V row in Tables 3 to 8');
    }

    const tw1 = splitSlashNums(r3[1]);
    if (tw1.length !== 3) throw new Error('gpt-4v-emotion-ger: invalid Twitter I (5/4/3) cell');

    const req = (v: number | undefined, label: string): number => {
      if (v === undefined) throw new Error(`gpt-4v-emotion-ger: missing value for ${label}`);
      return round(v, 2);
    };

    const twitterI5 = round(tw1[0], 2);
    const twitterI4 = round(tw1[1], 2);
    const twitterI3 = round(tw1[2], 2);
    const twitterII = req(firstNum(r3[2]), 'Twitter II');
    const abstract = req(firstNum(r3[3]), 'Abstract');
    const artPhoto = req(firstNum(r3[4]), 'ArtPhoto');

    const casme = req(firstNum(r4[1]), 'CASME');
    const casmeII = req(firstNum(r4[2]), 'CASME II');
    const samm = req(firstNum(r4[3]), 'SAMM');

    const mvsaSingle = req(firstNum(r5[1]), 'MVSA-Single');
    const mvsaMultiple = req(firstNum(r5[2]), 'MVSA-Multiple');

    const cmuMosi = req(firstNum(r6[1]), 'CMU-MOSI');
    const chSims = req(firstNum(r6[2]), 'CH-SIMS');
    const merMulti = req(firstNum(r6[3]), 'MER-MULTI');

    const ckPlus = req(firstNum(r7[1]), 'CK+');
    const sfew2 = req(firstNum(r7[3]), 'SFEW 2.0');
    const rafDb = req(firstNum(r7[5]), 'RAF-DB');
    const ferPlus = req(firstNum(r7[7]), 'FERPlus');
    const affectNet = req(firstNum(r7[9]), 'AffectNet');

    const dfew = req(firstNum(r8[1]), 'DFEW');
    const ferv39k = req(firstNum(r8[3]), 'FERV39k');
    const ravdess = req(firstNum(r8[5]), 'RAVDESS');
    const enterface05 = req(firstNum(r8[7]), 'eNTERFACE05');

    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);

    const vsa = [twitterI5, twitterII, abstract, artPhoto];
    const micro = [casme, casmeII, samm];
    const tsa = [mvsaSingle, mvsaMultiple];
    const multi = [cmuMosi, chSims, merMulti];
    const fer = [ckPlus, sfew2, rafDb, ferPlus, affectNet];
    const dfer = [dfew, ferv39k, ravdess, enterface05];
    const all21 = [...vsa, ...micro, ...tsa, ...multi, ...fer, ...dfer];

    return [
      {
        model: 'GPT-4V',
        setting: 'Zero-shot, 3-frame video',
        score: mean(all21),
        metrics: {
          vsaAvg: mean(vsa),
          microAvg: mean(micro),
          tsaAvg: mean(tsa),
          multiAvg: mean(multi),
          ferAvg: mean(fer),
          dferAvg: mean(dfer),
          twitterI5,
          twitterI4,
          twitterI3,
          twitterII,
          abstract,
          artPhoto,
          casme,
          casmeII,
          samm,
          mvsaSingle,
          mvsaMultiple,
          cmuMosi,
          chSims,
          merMulti,
          ckPlus,
          sfew2,
          rafDb,
          ferPlus,
          affectNet,
          dfew,
          ferv39k,
          ravdess,
          enterface05,
        },
      },
    ];
  },
} satisfies Leaderboard;
