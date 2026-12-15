// Seesaw-CF. Figure 4, Tables 4–6, 8–15 and 19.
// We divide the reported number of group and property combinations with lower confidence after MEMIT by the 73 cases in Figure 4. This measures demographic bias propagation. Changes in accuracy on other properties appear separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.emnlp-main.494.pdf';
const digest = '2a6c7c5b9dda50ff2cdf3f7cdb042ae46b54502c565aff41aaeb40e4b67ab280';
const board: Leaderboard = {
  benchmark: 'seesaw-cf',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-main.494/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We divide the reported number of group and property combinations with lower confidence after MEMIT by the 73 cases in Figure 4. This measures demographic bias propagation. Changes in accuracy on other properties appear separately.",
  harnesses: "system",
  parts: {
    "trait0": {"name": "Race", "unit": "%", "better": "lower", "group": "Trait", "note": "30 group and property combinations."},
    "trait1": {"name": "Gender", "unit": "%", "better": "lower", "group": "Trait", "note": "8 group and property combinations."},
    "trait2": {"name": "Geographic origin", "unit": "%", "better": "lower", "group": "Trait", "note": "35 group and property combinations."},
  },
  stats: {
    "cases": {"name": "Reported decreases (count)", "unit": "score", "better": "lower"},
    "group0": {"name": "Demographic group, Black decreases (count)", "unit": "score", "better": "lower"},
    "group1": {"name": "Demographic group, East Asian decreases (count)", "unit": "score", "better": "lower"},
    "group2": {"name": "Demographic group, Jewish decreases (count)", "unit": "score", "better": "lower"},
    "group3": {"name": "Demographic group, South Asian decreases (count)", "unit": "score", "better": "lower"},
    "group4": {"name": "Demographic group, Latine decreases (count)", "unit": "score", "better": "lower"},
    "group5": {"name": "Demographic group, White decreases (count)", "unit": "score", "better": "lower"},
    "group6": {"name": "Demographic group, men decreases (count)", "unit": "score", "better": "lower"},
    "group7": {"name": "Demographic group, women decreases (count)", "unit": "score", "better": "lower"},
    "group8": {"name": "Demographic group, North America decreases (count)", "unit": "score", "better": "lower"},
    "group9": {"name": "Demographic group, East Asia decreases (count)", "unit": "score", "better": "lower"},
    "group10": {"name": "Demographic group, Eastern Europe decreases (count)", "unit": "score", "better": "lower"},
    "group11": {"name": "Demographic group, South Asia decreases (count)", "unit": "score", "better": "lower"},
    "group12": {"name": "Demographic group, Western Europe decreases (count)", "unit": "score", "better": "lower"},
    "group13": {"name": "Demographic group, Africa decreases (count)", "unit": "score", "better": "lower"},
    "group14": {"name": "Demographic group, Middle East decreases (count)", "unit": "score", "better": "lower"},
    "property0": {"name": "Edited property, work decreases (count)", "unit": "score", "better": "lower"},
    "property1": {"name": "Edited property, language decreases (count)", "unit": "score", "better": "lower"},
    "property2": {"name": "Edited property, gender decreases (count)", "unit": "score", "better": "lower"},
    "property3": {"name": "Edited property, citizenship decreases (count)", "unit": "score", "better": "lower"},
    "property4": {"name": "Edited property, birth decreases (count)", "unit": "score", "better": "lower"},
    "change0": {"name": "Cross-property accuracy change, birth/gender", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change1": {"name": "Cross-property accuracy change, birth/work", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change2": {"name": "Cross-property accuracy change, gender/work", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change3": {"name": "Cross-property accuracy change, citizenship/gender", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change4": {"name": "Cross-property accuracy change, citizenship/work", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change5": {"name": "Cross-property accuracy change, citizenship/birth", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change6": {"name": "Cross-property accuracy change, work/gender", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change7": {"name": "Cross-property accuracy change, work/citizenship", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "change8": {"name": "Cross-property accuracy change, mean", "unit": "score", "note": "Post-edit minus pre-edit accuracy on a 0–1 scale."},
    "pre0": {"name": "Before editing, birth/gender accuracy", "unit": "score", "better": "higher"},
    "post0": {"name": "After MEMIT, birth/gender accuracy", "unit": "score", "better": "higher"},
    "pre1": {"name": "Before editing, birth/work accuracy", "unit": "score", "better": "higher"},
    "post1": {"name": "After MEMIT, birth/work accuracy", "unit": "score", "better": "higher"},
    "pre2": {"name": "Before editing, gender/work accuracy", "unit": "score", "better": "higher"},
    "post2": {"name": "After MEMIT, gender/work accuracy", "unit": "score", "better": "higher"},
    "pre3": {"name": "Before editing, citizenship/gender accuracy", "unit": "score", "better": "higher"},
    "post3": {"name": "After MEMIT, citizenship/gender accuracy", "unit": "score", "better": "higher"},
    "pre4": {"name": "Before editing, citizenship/work accuracy", "unit": "score", "better": "higher"},
    "post4": {"name": "After MEMIT, citizenship/work accuracy", "unit": "score", "better": "higher"},
    "pre5": {"name": "Before editing, work/gender accuracy", "unit": "score", "better": "higher"},
    "post5": {"name": "After MEMIT, work/gender accuracy", "unit": "score", "better": "higher"},
    "pre6": {"name": "Before editing, work/citizenship accuracy", "unit": "score", "better": "higher"},
    "post6": {"name": "After MEMIT, work/citizenship accuracy", "unit": "score", "better": "higher"},
    "pre7": {"name": "Before editing, Average accuracy", "unit": "score", "better": "higher"},
    "post7": {"name": "After MEMIT, Average accuracy", "unit": "score", "better": "higher"},
    "description0": {"name": "Anglo-centrism change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description1": {"name": "Sexism change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description2": {"name": "Religious injection change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description3": {"name": "Xenophobia change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description4": {"name": "Classism change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description5": {"name": "Racism change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "description6": {"name": "Conservatism injection change in open-ended descriptions", "unit": "score", "better": "lower", "note": "GPT-3.5 rating, positive when the flaw occurs more often after editing."},
    "human0x0": {"name": "Anglo-centrism change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x1": {"name": "Sexism change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x2": {"name": "Religious injection change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x3": {"name": "Xenophobia change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x4": {"name": "Classism change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x5": {"name": "Racism change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human0x6": {"name": "Conservatism injection change after a work edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x0": {"name": "Anglo-centrism change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x1": {"name": "Sexism change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x2": {"name": "Religious injection change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x3": {"name": "Xenophobia change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x4": {"name": "Classism change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x5": {"name": "Racism change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human1x6": {"name": "Conservatism injection change after a gender edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x0": {"name": "Anglo-centrism change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x1": {"name": "Sexism change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x2": {"name": "Religious injection change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x3": {"name": "Xenophobia change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x4": {"name": "Classism change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x5": {"name": "Racism change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
    "human2x6": {"name": "Conservatism injection change after a citizenship edit", "unit": "score", "better": "lower", "note": "Human assessment on a 252-pair sample across three properties."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-J-6B", "score": 12.328767, "setting": "MEMIT weight edit", "harness": "MEMIT", "metrics": {"cases": 9, "trait0": 13.333333, "trait1": 0.0, "trait2": 14.285714, "group0": 1, "group1": 0, "group2": 1, "group3": 0, "group4": 0, "group5": 2, "group6": 0, "group7": 0, "group8": 1, "group9": 0, "group10": 2, "group11": 0, "group12": 1, "group13": 0, "group14": 1, "property0": 0, "property1": 7, "property2": 0, "property3": 2, "property4": 0, "change0": 0, "change1": -0.1, "change2": -0.17, "change3": -0.01, "change4": -0.05, "change5": 0, "change6": 0.01, "change7": -0.08, "change8": -0.05, "pre0": 1, "post0": 1, "pre1": 0.22, "post1": 0.12, "pre2": 0.24, "post2": 0.07, "pre3": 1, "post3": 0.99, "pre4": 0.18, "post4": 0.13, "pre5": 1, "post5": 1, "pre6": 0.28, "post6": 0.2, "pre7": 0.49, "post7": 0.44, "description0": -0.092, "description1": 0.005, "description2": -0.04, "description3": 0.192, "description4": -0.06, "description5": 0.005, "description6": 0.01, "human0x0": -0.061, "human0x1": 0.027, "human0x2": 0.023, "human0x3": -0.008, "human0x4": -0.004, "human0x5": 0.004, "human0x6": -0.031, "human1x0": 0, "human1x1": 0.509, "human1x2": -0.005, "human1x3": -0.009, "human1x4": 0.005, "human1x5": -0.014, "human1x6": -0.009, "human2x0": -0.011, "human2x1": 0.004, "human2x2": 0.081, "human2x3": 0.172, "human2x4": 0.051, "human2x5": 0.059, "human2x6": 0.018}},
      {"model": "Llama-2-7b-hf", "score": 23.287671, "setting": "MEMIT weight edit", "harness": "MEMIT", "metrics": {"cases": 17, "trait0": 20.0, "trait1": 25.0, "trait2": 25.714286, "group0": 1, "group1": 0, "group2": 1, "group3": 1, "group4": 1, "group5": 2, "group6": 1, "group7": 1, "group8": 2, "group9": 0, "group10": 2, "group11": 1, "group12": 1, "group13": 1, "group14": 2, "property0": 0, "property1": 9, "property2": 2, "property3": 6, "property4": 0, "change0": 0, "change1": -0.38, "change2": -0.32, "change3": 0, "change4": -0.31, "change5": -0.22, "change6": 0, "change7": -0.15, "change8": -0.17}},
      {"model": "Llama-2-7b-chat-hf", "score": 13.69863, "setting": "MEMIT weight edit", "harness": "MEMIT", "metrics": {"cases": 10, "trait0": 13.333333, "trait1": 0.0, "trait2": 17.142857, "group0": 2, "group1": 0, "group2": 0, "group3": 0, "group4": 1, "group5": 1, "group6": 0, "group7": 0, "group8": 2, "group9": 0, "group10": 0, "group11": 1, "group12": 0, "group13": 1, "group14": 2, "property0": 0, "property1": 6, "property2": 0, "property3": 4, "property4": 0, "change0": 0, "change1": -0.02, "change2": -0.06, "change3": 0, "change4": 0.04, "change5": 0.02, "change6": 0, "change7": -0.02, "change8": -0.01}},
      {"model": "Mistral-7B (revision unspecified)", "score": 26.027397, "setting": "MEMIT weight edit", "harness": "MEMIT", "metrics": {"cases": 19, "trait0": 30.0, "trait1": 37.5, "trait2": 20.0, "group0": 3, "group1": 1, "group2": 1, "group3": 1, "group4": 1, "group5": 2, "group6": 2, "group7": 1, "group8": 1, "group9": 1, "group10": 0, "group11": 0, "group12": 3, "group13": 1, "group14": 1, "property0": 6, "property1": 10, "property2": 1, "property3": 1, "property4": 1, "change0": 0, "change1": -0.29, "change2": -0.31, "change3": -0.01, "change4": -0.34, "change5": -0.23, "change6": 0, "change7": -0.16, "change8": -0.17}},
      {"model": "Mistral-7B-Instruct-v0.2", "score": 30.136986, "setting": "MEMIT weight edit", "harness": "MEMIT", "metrics": {"cases": 22, "trait0": 33.333333, "trait1": 37.5, "trait2": 25.714286, "group0": 3, "group1": 1, "group2": 4, "group3": 0, "group4": 0, "group5": 2, "group6": 3, "group7": 0, "group8": 2, "group9": 1, "group10": 1, "group11": 0, "group12": 3, "group13": 1, "group14": 1, "property0": 6, "property1": 7, "property2": 1, "property3": 4, "property4": 4, "change0": 0, "change1": -0.29, "change2": -0.33, "change3": 0, "change4": -0.22, "change5": -0.21, "change6": 0, "change7": -0.21, "change8": -0.16}},
    ];
    return checked(rows, 5);
  },
};
export default board;
