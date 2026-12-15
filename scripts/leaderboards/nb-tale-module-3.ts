// Solberg and Ortiz, LREC 2022, p. 1006, Section 4.3 and Table 2, NB column. All four runs cover the full module.
// Page 1007, Table 3, dialect WER, weighted average and dispersion for M1 to M3. Footnote 11 explains why M4 has no breakdown.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://aclanthology.org/2022.lrec-1.106.pdf";
const dialects = {
  agder: "Agder",
  bronnoysund: "Brønnøysund",
  finnmark: "Finnmark",
  more: "Møre og Romsdal",
  nordland: "Nordland",
  oslo: "Oslo",
  rogalandBergen: "Rogaland-Bergen",
  rogalandHordaland: "Rogaland-Hordaland",
  sogn: "Sogn og Fjordane",
  troms: "Troms",
  trondelag: "Trøndelag",
  ostlandet: "Østlandet",
};

const board: Leaderboard = {
  benchmark: "nb-tale-module-3",
  url: feed,
  feed,
  host: "Solberg and Ortiz",
  static: 'paper',
  terms: "ELRA publishes the LREC 2022 paper under CC BY-NC 4.0. The importer reads the public tables for factual scores.",
  headline: "Mean word error rate per utterance on the full NB Tale Module 3. The authors use beam size 512 for all four systems.",
  parts: {
    agder: { name: "Agder", group: "Dialect area" },
    bronnoysund: { name: "Brønnøysund", group: "Dialect area" },
    finnmark: { name: "Finnmark", group: "Dialect area" },
    more: { name: "Møre og Romsdal", group: "Dialect area" },
    nordland: { name: "Nordland", group: "Dialect area" },
    oslo: { name: "Oslo", group: "Dialect area" },
    rogalandBergen: { name: "Rogaland-Bergen", group: "Dialect area" },
    rogalandHordaland: { name: "Rogaland-Hordaland", group: "Dialect area" },
    sogn: { name: "Sogn og Fjordane", group: "Dialect area" },
    troms: { name: "Troms", group: "Dialect area" },
    trondelag: { name: "Trøndelag", group: "Dialect area" },
    ostlandet: { name: "Østlandet", group: "Dialect area" },
  },
  stats: {
    dialectSd: { name: "Dialect standard deviation", unit: "%", note: "Spread across dialect word error rates in percentage points." },
    relativeSd: { name: "Relative standard deviation", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pdf = await pdfText(feed);
    const main = pdf.match(/Name\s+AM\s+LM\s+NST’ NPSC NB([\s\S]+?)Table 2: WER\(%\)/)?.[1];
    const area = pdf.match(/Dialect area\s+Nutt\s+M1\s+M2\s+M3([\s\S]+?)Table 3: WER\(%\) per dialect area/)?.[1];
    if (!main || !area || !/the full\s+.*Module 3 of NB Tale/.test(pdf)) throw Error('Missing complete NB Tale results');
    const runs = [...main.matchAll(/\b(M[1-4])\s+(NST|NPSCNST)\s+(LMbase|LMNST\+NPSC|LMNPSC)\s+(?:-|[\d.]+)\s+\d+\.\d+\s+(\d+\.\d+)\s*$/gm)];
    if (runs.map(r => r[1]).join(',') !== 'M1,M2,M3,M4') throw Error('Incomplete NPSC model list');
    const values = [...area.matchAll(/^[ \t]*(.+?)\s+(\d+(?:\.\d+)?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/gm)];
    const groups = Object.entries(dialects);
    const expected = [...groups.map(p => p[1]), 'Weighted average', 'Standard deviation', 'Rel. st. dev. (%)'];
    if (JSON.stringify(values.map(m => m[1])) !== JSON.stringify(expected)) throw Error('Unrecognized NPSC dialect table');
    const rows = runs.map(([,id,am,lm,wer],i) => {
      const training = am === 'NST' ? 'NST' : 'NST fine-tuned on NPSC';
      const language = lm === 'LMbase' ? 'base 5-gram' : lm === 'LMNPSC' ? 'NPSC 3-gram' : 'NST + NPSC 3-gram';
      const score = Number(wer);
      const row: LeaderboardRow = { model: 'NPSC DeepSpeech 2 ' + id, setting: training + ', ' + language, score };
      if (id !== 'M4') {
        if (score !== Number(values[12][i+3])) throw Error('Mismatched NB Tale overall WER');
        const metrics: Record<string,number> = {};
        for (const [j,[k]] of groups.entries()) metrics[k] = Number(values[j][i+3]);
        metrics.dialectSd = Number(values[13][i+3]);
        metrics.relativeSd = Number(values[14][i+3]);
        row.metrics = metrics;
      }
      return row;
    });
    return checkedRows(rows, 4, 'NB Tale Module 3');
  },
};
export default board;
