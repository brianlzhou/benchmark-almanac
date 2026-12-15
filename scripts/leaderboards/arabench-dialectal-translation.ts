// AraBench. Tables 4, 5, 7 and 8.
// Table 5 reports average BLEU on the dialect test sets (D-Test) for each training setting.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.coling-main.447.pdf';
const digest = 'd8f7fc90ac4a5feedf76aeabec14fff1fb09e57f11a821c5c16a2d97309c5413';
const board: Leaderboard = {
  benchmark: 'arabench-dialectal-translation',
  static: 'paper',
  url: 'https://aclanthology.org/2020.coling-main.447/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Table 5 reports average BLEU on the dialect test sets (D-Test) for each training setting.",
  parts: {
    "testMediaMGRMa": {"name": "Media MGR ma", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRTnSfax": {"name": "MADAR MGR tn Sfax", "unit": "score", "better": "higher", "group": "Test"},
    "testMDCMGRTn": {"name": "MDC MGR tn", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRTnTunis": {"name": "MADAR MGR tn Tunis", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRDzAlgiers": {"name": "MADAR MGR dz Algiers", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRMaRabat": {"name": "MADAR MGR ma Rabat", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRLyTripoli": {"name": "MADAR MGR ly Tripoli", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRMaFes": {"name": "MADAR MGR ma Fes", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMGRLyBenghazi": {"name": "MADAR MGR ly Benghazi", "unit": "score", "better": "higher", "group": "Test"},
    "testMaghrebiAverage": {"name": "Maghrebi average", "unit": "score", "better": "higher", "group": "Test"},
    "testMDCLEVPs": {"name": "MDC LEV ps", "unit": "score", "better": "higher", "group": "Test"},
    "testMediaLEVLb": {"name": "Media LEV lb", "unit": "score", "better": "higher", "group": "Test"},
    "testMDCLEVJo": {"name": "MDC LEV jo", "unit": "score", "better": "higher", "group": "Test"},
    "testMDCLEVSy": {"name": "MDC LEV sy", "unit": "score", "better": "higher", "group": "Test"},
    "testAPTLEVLv": {"name": "APT LEV lv", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVLbBeirut": {"name": "MADAR LEV lb Beirut", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVSyDamascus": {"name": "MADAR LEV sy Damascus", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVPsJerusalem": {"name": "MADAR LEV ps Jerusalem", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVSyAleppo": {"name": "MADAR LEV sy Aleppo", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVJoSalt": {"name": "MADAR LEV jo Salt$", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARLEVJoAmman": {"name": "MADAR LEV jo Amman", "unit": "score", "better": "higher", "group": "Test"},
    "testLevantineAverage": {"name": "Levantine average", "unit": "score", "better": "higher", "group": "Test"},
    "testQAraCGulfQa": {"name": "QAraC Gulf qa", "unit": "score", "better": "higher", "group": "Test"},
    "testMediaGulfOm": {"name": "Media Gulf om", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfQaDoha": {"name": "MADAR Gulf qa Doha", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfIqBasra": {"name": "MADAR Gulf iq Basra", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfIqBaghdad": {"name": "MADAR Gulf iq Baghdad", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfSaJeddah": {"name": "MADAR Gulf sa Jeddah", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfIqMosul": {"name": "MADAR Gulf iq Mosul", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfYeSanaA": {"name": "MADAR Gulf ye Sana’a", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfOmMuscat": {"name": "MADAR Gulf om Muscat", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARGulfSaRiyadh": {"name": "MADAR Gulf sa Riyadh", "unit": "score", "better": "higher", "group": "Test"},
    "testGulfAverage": {"name": "Gulf average", "unit": "score", "better": "higher", "group": "Test"},
    "testAPTNileEg": {"name": "APT Nile eg", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARNileEgAswan": {"name": "MADAR Nile eg Aswan", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARNileEgCairo": {"name": "MADAR Nile eg Cairo", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARNileEgAlexandria": {"name": "MADAR Nile eg Alexandria", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARNileSdKhartoum": {"name": "MADAR Nile sd Khartoum", "unit": "score", "better": "higher", "group": "Test"},
    "testNileAverage": {"name": "Nile average", "unit": "score", "better": "higher", "group": "Test"},
    "testMDCMSAMs": {"name": "MDC MSA ms", "unit": "score", "better": "higher", "group": "Test"},
    "testMediaMSAMs1": {"name": "Media MSA ms 1", "unit": "score", "better": "higher", "group": "Test"},
    "testMediaMSAMs2": {"name": "Media MSA ms 2", "unit": "score", "better": "higher", "group": "Test"},
    "testMADARMSAMs": {"name": "MADAR MSA ms", "unit": "score", "better": "higher", "group": "Test"},
    "testMSAAverage": {"name": "MSA average", "unit": "score", "better": "higher", "group": "Test"},
    "developmentMDCLEVSy": {"name": "MDC LEV sy", "unit": "score", "better": "higher", "group": "Development"},
    "developmentAPTNileEg": {"name": "APT Nile eg", "unit": "score", "better": "higher", "group": "Development"},
    "developmentAPTLEV": {"name": "APT LEV", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARGulfQaDoha": {"name": "MADAR Gulf qa Doha", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARLEVLbBeirut": {"name": "MADAR LEV lb Beirut", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARMGRMaRabat": {"name": "MADAR MGR ma Rabat", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARMGRTnTunis": {"name": "MADAR MGR tn Tunis", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARMSAMs": {"name": "MADAR MSA ms", "unit": "score", "better": "higher", "group": "Development"},
    "developmentMADARNileEgCairo": {"name": "MADAR Nile eg Cairo", "unit": "score", "better": "higher", "group": "Development"},
    "developmentQAraCGulfQa": {"name": "QAraC Gulf qa", "unit": "score", "better": "higher", "group": "Development"},
    "developmentBibleMGRMa": {"name": "Bible MGR ma", "unit": "score", "better": "higher", "group": "Development"},
    "developmentBibleMGRTn": {"name": "Bible MGR tn", "unit": "score", "better": "higher", "group": "Development"},
    "developmentBibleMSAMs1": {"name": "Bible MSA ms 1", "unit": "score", "better": "higher", "group": "Development"},
    "developmentBibleMSAMs2": {"name": "Bible MSA ms 2", "unit": "score", "better": "higher", "group": "Development"},
    "bibleTestBibleMGRMa": {"name": "Bible MGR ma", "unit": "score", "better": "higher", "group": "Bible test"},
    "bibleTestBibleMGRTn": {"name": "Bible MGR tn", "unit": "score", "better": "higher", "group": "Bible test"},
    "bibleTestBibleMSAMs1": {"name": "Bible MSA ms 1", "unit": "score", "better": "higher", "group": "Bible test"},
    "bibleTestBibleMSAMs2": {"name": "Bible MSA ms 2", "unit": "score", "better": "higher", "group": "Bible test"},
  },
  stats: {
    "dev": {"name": "D-Dev BLEU", "unit": "score", "better": "higher"},
    "ted": {"name": "TED-News BLEU", "unit": "score", "better": "higher"},
    "avg": {"name": "Average of averages", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "OpenNMT Transformer", "score": 23.04, "setting": "MSA", "metrics": {"dev": 19.02, "ted": 39.38, "avg": 27.15, "testMediaMGRMa": 5.6, "testMADARMGRTnSfax": 10.8, "testMDCMGRTn": 8.2, "testMADARMGRTnTunis": 11.4, "testMADARMGRDzAlgiers": 17.3, "testMADARMGRMaRabat": 14.7, "testMADARMGRLyTripoli": 22.8, "testMADARMGRMaFes": 20.9, "testMADARMGRLyBenghazi": 28.4, "testMaghrebiAverage": 15.6, "testMDCLEVPs": 8.7, "testMediaLEVLb": 13, "testMDCLEVJo": 10.7, "testMDCLEVSy": 11.1, "testAPTLEVLv": 10.8, "testMADARLEVLbBeirut": 17, "testMADARLEVSyDamascus": 25.9, "testMADARLEVPsJerusalem": 27, "testMADARLEVSyAleppo": 26.4, "testMADARLEVJoSalt": 29.6, "testMADARLEVJoAmman": 30, "testLevantineAverage": 30, "testQAraCGulfQa": 11.9, "testMediaGulfOm": 19.5, "testMADARGulfQaDoha": 27.6, "testMADARGulfIqBasra": 27.7, "testMADARGulfIqBaghdad": 28.3, "testMADARGulfSaJeddah": 27.4, "testMADARGulfIqMosul": 30, "testMADARGulfYeSanaA": 29.9, "testMADARGulfOmMuscat": 39.5, "testMADARGulfSaRiyadh": 40.7, "testGulfAverage": 28.3, "testAPTNileEg": 14, "testMADARNileEgAswan": 26.3, "testMADARNileEgCairo": 28.9, "testMADARNileEgAlexandria": 34.5, "testMADARNileSdKhartoum": 36.7, "testNileAverage": 28.1, "testMDCMSAMs": 16.9, "testMediaMSAMs1": 29.5, "testMediaMSAMs2": 35.4, "testMADARMSAMs": 43.4, "testMSAAverage": 31.3, "developmentMDCLEVSy": 9.2, "developmentAPTNileEg": 13.4, "developmentAPTLEV": 11, "developmentMADARGulfQaDoha": 28.1, "developmentMADARLEVLbBeirut": 21.8, "developmentMADARMGRMaRabat": 10, "developmentMADARMGRTnTunis": 12.1, "developmentMADARMSAMs": 45.8, "developmentMADARNileEgCairo": 27.1, "developmentQAraCGulfQa": 11.7, "developmentBibleMGRMa": 4.1, "developmentBibleMGRTn": 7.2, "developmentBibleMSAMs1": 16.6, "developmentBibleMSAMs2": 12.9, "bibleTestBibleMGRMa": 4.2, "bibleTestBibleMGRTn": 7, "bibleTestBibleMSAMs1": 17, "bibleTestBibleMSAMs2": 12.8}},
      {"model": "OpenNMT Transformer", "score": 23.22, "setting": "MSA to ALLD", "metrics": {"dev": 21.62, "ted": 27.08, "avg": 23.97, "testMediaMGRMa": 9.4, "testMADARMGRTnSfax": 11, "testMDCMGRTn": 13.7, "testMADARMGRTnTunis": 13.4, "testMADARMGRDzAlgiers": 17.2, "testMADARMGRMaRabat": 19.2, "testMADARMGRLyTripoli": 22, "testMADARMGRMaFes": 24.8, "testMADARMGRLyBenghazi": 27, "testMaghrebiAverage": 17.5, "testMDCLEVPs": 15.3, "testMediaLEVLb": 16.2, "testMDCLEVJo": 17.7, "testMDCLEVSy": 19.6, "testAPTLEVLv": 21.5, "testMADARLEVLbBeirut": 21, "testMADARLEVSyDamascus": 27.6, "testMADARLEVPsJerusalem": 27.4, "testMADARLEVSyAleppo": 28.7, "testMADARLEVJoSalt": 28.7, "testMADARLEVJoAmman": 29.2, "testLevantineAverage": 29.2, "testQAraCGulfQa": 15.8, "testMediaGulfOm": 18, "testMADARGulfQaDoha": 23.9, "testMADARGulfIqBasra": 23, "testMADARGulfIqBaghdad": 23.8, "testMADARGulfSaJeddah": 24.5, "testMADARGulfIqMosul": 26.2, "testMADARGulfYeSanaA": 26.2, "testMADARGulfOmMuscat": 32.1, "testMADARGulfSaRiyadh": 33.4, "testGulfAverage": 24.7, "testAPTNileEg": 22.6, "testMADARNileEgAswan": 25, "testMADARNileEgCairo": 27, "testMADARNileEgAlexandria": 31.5, "testMADARNileSdKhartoum": 32.9, "testNileAverage": 27.8, "testMDCMSAMs": 20.4, "testMediaMSAMs1": 25.5, "testMediaMSAMs2": 29.2, "testMADARMSAMs": 33.9, "testMSAAverage": 27.3, "developmentMDCLEVSy": 17.9, "developmentAPTNileEg": 21.1, "developmentAPTLEV": 22.6, "developmentMADARGulfQaDoha": 24, "developmentMADARLEVLbBeirut": 25.4, "developmentMADARMGRMaRabat": 14.3, "developmentMADARMGRTnTunis": 14.1, "developmentMADARMSAMs": 35.4, "developmentMADARNileEgCairo": 25.7, "developmentQAraCGulfQa": 15.7, "developmentBibleMGRMa": 24.5, "developmentBibleMGRTn": 25.9, "developmentBibleMSAMs1": 31.3, "developmentBibleMSAMs2": 26.1, "bibleTestBibleMGRMa": 26.6, "bibleTestBibleMGRTn": 26.4, "bibleTestBibleMSAMs1": 30.8, "bibleTestBibleMSAMs2": 27.3}},
      {"model": "OpenNMT Transformer", "score": 26.63, "setting": "MSA to ALLD+MSAs", "metrics": {"dev": 24.14, "ted": 38.2, "avg": 29.66, "testMediaMGRMa": 9.6, "testMADARMGRTnSfax": 13.3, "testMDCMGRTn": 13.7, "testMADARMGRTnTunis": 15.3, "testMADARMGRDzAlgiers": 21.3, "testMADARMGRMaRabat": 22.7, "testMADARMGRLyTripoli": 25.6, "testMADARMGRMaFes": 29, "testMADARMGRLyBenghazi": 31.6, "testMaghrebiAverage": 20.2, "testMDCLEVPs": 15.2, "testMediaLEVLb": 16.8, "testMDCLEVJo": 17.1, "testMDCLEVSy": 18.8, "testAPTLEVLv": 21.5, "testMADARLEVLbBeirut": 23.5, "testMADARLEVSyDamascus": 32.5, "testMADARLEVPsJerusalem": 33.6, "testMADARLEVSyAleppo": 33.7, "testMADARLEVJoSalt": 34.4, "testMADARLEVJoAmman": 34.4, "testLevantineAverage": 34.4, "testQAraCGulfQa": 15.6, "testMediaGulfOm": 19.2, "testMADARGulfQaDoha": 28.7, "testMADARGulfIqBasra": 28, "testMADARGulfIqBaghdad": 28.6, "testMADARGulfSaJeddah": 29.4, "testMADARGulfIqMosul": 30.9, "testMADARGulfYeSanaA": 31, "testMADARGulfOmMuscat": 38.4, "testMADARGulfSaRiyadh": 39.7, "testGulfAverage": 29, "testAPTNileEg": 21.8, "testMADARNileEgAswan": 29.9, "testMADARNileEgCairo": 32.7, "testMADARNileEgAlexandria": 38.2, "testMADARNileSdKhartoum": 38.5, "testNileAverage": 32.2, "testMDCMSAMs": 18.6, "testMediaMSAMs1": 29.7, "testMediaMSAMs2": 35, "testMADARMSAMs": 41.2, "testMSAAverage": 31.1, "developmentMDCLEVSy": 17.8, "developmentAPTNileEg": 21.1, "developmentAPTLEV": 21.9, "developmentMADARGulfQaDoha": 29.2, "developmentMADARLEVLbBeirut": 28.8, "developmentMADARMGRMaRabat": 16.4, "developmentMADARMGRTnTunis": 16.4, "developmentMADARMSAMs": 43.3, "developmentMADARNileEgCairo": 30.8, "developmentQAraCGulfQa": 15.7, "developmentBibleMGRMa": 25.7, "developmentBibleMGRTn": 26.5, "developmentBibleMSAMs1": 31.8, "developmentBibleMSAMs2": 27, "bibleTestBibleMGRMa": 27.8, "bibleTestBibleMGRTn": 27.7, "bibleTestBibleMSAMs1": 31.8, "bibleTestBibleMSAMs2": 28.4}},
      {"model": "OpenNMT Transformer", "score": 26.95, "setting": "MSA to BT to ALLD+MSAs", "metrics": {"dev": 24.39, "ted": 38.64, "avg": 29.99, "testMediaMGRMa": 9.1, "testMADARMGRTnSfax": 13.8, "testMDCMGRTn": 13.9, "testMADARMGRTnTunis": 16, "testMADARMGRDzAlgiers": 21.2, "testMADARMGRMaRabat": 23.1, "testMADARMGRLyTripoli": 25.9, "testMADARMGRMaFes": 29.9, "testMADARMGRLyBenghazi": 32, "testMaghrebiAverage": 20.5, "testMDCLEVPs": 15, "testMediaLEVLb": 16.4, "testMDCLEVJo": 16.9, "testMDCLEVSy": 19.9, "testAPTLEVLv": 21.9, "testMADARLEVLbBeirut": 23.7, "testMADARLEVSyDamascus": 33.1, "testMADARLEVPsJerusalem": 33.5, "testMADARLEVSyAleppo": 34.3, "testMADARLEVJoSalt": 34.9, "testMADARLEVJoAmman": 35.1, "testLevantineAverage": 35.1, "testQAraCGulfQa": 16, "testMediaGulfOm": 19.6, "testMADARGulfQaDoha": 29.3, "testMADARGulfIqBasra": 29, "testMADARGulfIqBaghdad": 29.1, "testMADARGulfSaJeddah": 29.1, "testMADARGulfIqMosul": 31.3, "testMADARGulfYeSanaA": 31.4, "testMADARGulfOmMuscat": 38.9, "testMADARGulfSaRiyadh": 40.2, "testGulfAverage": 29.4, "testAPTNileEg": 22.2, "testMADARNileEgAswan": 30.4, "testMADARNileEgCairo": 32.9, "testMADARNileEgAlexandria": 38.3, "testMADARNileSdKhartoum": 39, "testNileAverage": 32.6, "testMDCMSAMs": 19, "testMediaMSAMs1": 29.2, "testMediaMSAMs2": 35.6, "testMADARMSAMs": 41.1, "testMSAAverage": 31.2, "developmentMDCLEVSy": 18.2, "developmentAPTNileEg": 21, "developmentAPTLEV": 22.5, "developmentMADARGulfQaDoha": 29.8, "developmentMADARLEVLbBeirut": 29.3, "developmentMADARMGRMaRabat": 16.6, "developmentMADARMGRTnTunis": 16.6, "developmentMADARMSAMs": 42.9, "developmentMADARNileEgCairo": 31.1, "developmentQAraCGulfQa": 15.9, "developmentBibleMGRMa": 27.1, "developmentBibleMGRTn": 27.5, "developmentBibleMSAMs1": 33.5, "developmentBibleMSAMs2": 29, "bibleTestBibleMGRMa": 28.8, "bibleTestBibleMGRTn": 29.2, "bibleTestBibleMSAMs1": 33.2, "bibleTestBibleMSAMs2": 29.2}},
    ];
    return checked(rows, 4);
  },
};
export default board;
