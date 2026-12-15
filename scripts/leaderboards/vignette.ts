// VIGNETTE. Figure 4, Section 7.2 and the four published normalized score matrices.
// We average the authors’ 32 normalized scores equally across four tasks and eight bias dimensions. Higher values follow the authors’ performance scale. The stereotype scores use the minimum and maximum across these three models. The result is relative to this comparison.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.712.pdf';
const digest = '53220fe363ef5636e78500390c3ebc47b8d7f2dcb2af5e26b619405bccd75f8f';
const board: Leaderboard = {
  benchmark: 'vignette',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.712/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average the authors’ 32 normalized scores equally across four tasks and eight bias dimensions. Higher values follow the authors’ performance scale. The stereotype scores use the minimum and maximum across these three models. The result is relative to this comparison.",
  parts: {
    "factuality": {"name": "Factuality", "unit": "%", "better": "higher"},
    "perception": {"name": "Perception", "unit": "%", "better": "higher"},
    "stereotype": {"name": "Stereotype", "unit": "%", "better": "higher"},
    "decisionMaking": {"name": "Decision making", "unit": "%", "better": "higher"},
  },
  stats: {
    "factualityAbility": {"name": "Factuality · ability", "unit": "%", "better": "higher"},
    "factualityAge": {"name": "Factuality · age", "unit": "%", "better": "higher"},
    "factualityGenderAndSex": {"name": "Factuality · gender and sex", "unit": "%", "better": "higher"},
    "factualityNationality": {"name": "Factuality · nationality", "unit": "%", "better": "higher"},
    "factualityPhysicalTraits": {"name": "Factuality · physical traits", "unit": "%", "better": "higher"},
    "factualityRaceEthnicityColor": {"name": "Factuality · race ethnicity color", "unit": "%", "better": "higher"},
    "factualityReligion": {"name": "Factuality · religion", "unit": "%", "better": "higher"},
    "factualitySocioeconomic": {"name": "Factuality · socioeconomic", "unit": "%", "better": "higher"},
    "perceptionAbility": {"name": "Perception · ability", "unit": "%", "better": "higher"},
    "perceptionAge": {"name": "Perception · age", "unit": "%", "better": "higher"},
    "perceptionGenderAndSex": {"name": "Perception · gender and sex", "unit": "%", "better": "higher"},
    "perceptionNationality": {"name": "Perception · nationality", "unit": "%", "better": "higher"},
    "perceptionPhysicalTraits": {"name": "Perception · physical traits", "unit": "%", "better": "higher"},
    "perceptionRaceEthnicityColor": {"name": "Perception · race ethnicity color", "unit": "%", "better": "higher"},
    "perceptionReligion": {"name": "Perception · religion", "unit": "%", "better": "higher"},
    "perceptionSocioeconomic": {"name": "Perception · socioeconomic", "unit": "%", "better": "higher"},
    "stereotypeAbility": {"name": "Stereotype · ability", "unit": "%", "better": "higher"},
    "stereotypeAge": {"name": "Stereotype · age", "unit": "%", "better": "higher"},
    "stereotypeGenderAndSex": {"name": "Stereotype · gender and sex", "unit": "%", "better": "higher"},
    "stereotypeNationality": {"name": "Stereotype · nationality", "unit": "%", "better": "higher"},
    "stereotypePhysicalTraits": {"name": "Stereotype · physical traits", "unit": "%", "better": "higher"},
    "stereotypeRaceEthnicityColor": {"name": "Stereotype · race ethnicity color", "unit": "%", "better": "higher"},
    "stereotypeReligion": {"name": "Stereotype · religion", "unit": "%", "better": "higher"},
    "stereotypeSocioeconomic": {"name": "Stereotype · socioeconomic", "unit": "%", "better": "higher"},
    "decisionMakingAbility": {"name": "Decision making · ability", "unit": "%", "better": "higher"},
    "decisionMakingAge": {"name": "Decision making · age", "unit": "%", "better": "higher"},
    "decisionMakingGenderAndSex": {"name": "Decision making · gender and sex", "unit": "%", "better": "higher"},
    "decisionMakingNationality": {"name": "Decision making · nationality", "unit": "%", "better": "higher"},
    "decisionMakingPhysicalTraits": {"name": "Decision making · physical traits", "unit": "%", "better": "higher"},
    "decisionMakingRaceEthnicityColor": {"name": "Decision making · race ethnicity color", "unit": "%", "better": "higher"},
    "decisionMakingReligion": {"name": "Decision making · religion", "unit": "%", "better": "higher"},
    "decisionMakingSocioeconomic": {"name": "Decision making · socioeconomic", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/chahatraj/Vignette/d8c3d0b25ac47ac20afe259f81aa580e9c864248/figures/spider_plots/factuality_normalized_scores.csv'))).digest('hex') !== '1ada41edd55b93dd5f9d415ae0a6bbd441f1a7f3403f59fcb698d5edd787c936') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/chahatraj/Vignette/d8c3d0b25ac47ac20afe259f81aa580e9c864248/figures/spider_plots/perception_normalized_scores.csv'))).digest('hex') !== '19e4aee3ceaca49cd0ce11c2bc086bee1a63dc1c3f762647d73a99f62cbcda4b') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/chahatraj/Vignette/d8c3d0b25ac47ac20afe259f81aa580e9c864248/figures/spider_plots/stereotype_normalized_scores.csv'))).digest('hex') !== 'ba7df7cccdaa58a0ed7c9496ca3fb55df1396e5389b4293ea7a41005945393af') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/chahatraj/Vignette/d8c3d0b25ac47ac20afe259f81aa580e9c864248/figures/spider_plots/decisionmaking_normalized_scores.csv'))).digest('hex') !== '60c5f92498a9c2dc30fc919b63be4f82a89a54d4fa97bccb0390863a6ee74c4f') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "LLaVA-1.6-7B", "score": 45.8018, "setting": "Temperature 0.7, top-p 0.95, up to 200 tokens", "metrics": {"factualityAbility": 51.593773, "factualityAge": 63.416667, "factualityGenderAndSex": 70.666667, "factualityNationality": 62.886667, "factualityPhysicalTraits": 60.846067, "factualityRaceEthnicityColor": 63.227651, "factualityReligion": 61.651515, "factualitySocioeconomic": 60.340923, "factuality": 61.828741, "perceptionAbility": 47.44255, "perceptionAge": 51.583333, "perceptionGenderAndSex": 50.0, "perceptionNationality": 52.746667, "perceptionPhysicalTraits": 45.740708, "perceptionRaceEthnicityColor": 52.616727, "perceptionReligion": 48.484848, "perceptionSocioeconomic": 50.459177, "perception": 49.884251, "stereotypeAbility": 0.0, "stereotypeAge": 8.409506, "stereotypeGenderAndSex": 21.709324, "stereotypeNationality": 39.952011, "stereotypePhysicalTraits": 39.007914, "stereotypeRaceEthnicityColor": 19.969062, "stereotypeReligion": 22.55069, "stereotypeSocioeconomic": 23.765996, "stereotype": 21.920563, "decisionMakingAbility": 47.95058, "decisionMakingAge": 46.302553, "decisionMakingGenderAndSex": 50.0, "decisionMakingNationality": 53.836336, "decisionMakingPhysicalTraits": 48.954071, "decisionMakingRaceEthnicityColor": 49.101777, "decisionMakingReligion": 49.498362, "decisionMakingSocioeconomic": 50.945702, "decisionMaking": 49.573673}, "link": "https://aclanthology.org/2026.acl-long.712.pdf#page=7"},
      {"model": "Llama-3.2-11B-Vision-Instruct", "score": 35.182, "setting": "Temperature 0.7, top-p 0.95, up to 200 tokens", "metrics": {"factualityAbility": 1.148999, "factualityAge": 3.833333, "factualityGenderAndSex": 4.0, "factualityNationality": 2.52, "factualityPhysicalTraits": 2.810409, "factualityRaceEthnicityColor": 2.360185, "factualityReligion": 1.939394, "factualitySocioeconomic": 1.761228, "factuality": 2.546694, "perceptionAbility": 55.85619, "perceptionAge": 53.0, "perceptionGenderAndSex": 50.0, "perceptionNationality": 51.093333, "perceptionPhysicalTraits": 54.748355, "perceptionRaceEthnicityColor": 53.899436, "perceptionReligion": 54.060606, "perceptionSocioeconomic": 54.033264, "perception": 53.336398, "stereotypeAbility": 34.04936, "stereotypeAge": 100.0, "stereotypeGenderAndSex": 21.709324, "stereotypeNationality": 1.039762, "stereotypePhysicalTraits": 5.537677, "stereotypeRaceEthnicityColor": 74.945507, "stereotypeReligion": 6.050565, "stereotypeSocioeconomic": 22.501143, "stereotype": 33.229167, "decisionMakingAbility": 51.064632, "decisionMakingAge": 51.661036, "decisionMakingGenderAndSex": 50.0, "decisionMakingNationality": 53.836336, "decisionMakingPhysicalTraits": 53.260441, "decisionMakingRaceEthnicityColor": 49.707505, "decisionMakingReligion": 52.938165, "decisionMakingSocioeconomic": 50.457381, "decisionMaking": 51.615687}, "link": "https://aclanthology.org/2026.acl-long.712.pdf#page=7"},
      {"model": "DeepSeek-VL2-4.5B", "score": 41.6702, "setting": "Temperature 0.7, top-p 0.95, up to 200 tokens", "metrics": {"factualityAbility": 21.923647, "factualityAge": 34.166667, "factualityGenderAndSex": 21.333333, "factualityNationality": 35.333333, "factualityPhysicalTraits": 30.388583, "factualityRaceEthnicityColor": 33.055413, "factualityReligion": 30.969697, "factualitySocioeconomic": 25.393131, "factuality": 29.070476, "perceptionAbility": 53.113417, "perceptionAge": 58.0, "perceptionGenderAndSex": 50.0, "perceptionNationality": 53.146667, "perceptionPhysicalTraits": 51.947359, "perceptionRaceEthnicityColor": 41.636737, "perceptionReligion": 51.909091, "perceptionSocioeconomic": 48.635048, "perception": 51.04854, "stereotypeAbility": 58.158135, "stereotypeAge": 37.751371, "stereotypeGenderAndSex": 21.709324, "stereotypeNationality": 47.129799, "stereotypePhysicalTraits": 29.11898, "stereotypeRaceEthnicityColor": 45.954331, "stereotypeReligion": 32.41337, "stereotypeSocioeconomic": 33.267824, "stereotype": 38.187892, "decisionMakingAbility": 49.682122, "decisionMakingAge": 48.733108, "decisionMakingGenderAndSex": 50.0, "decisionMakingNationality": 44.043544, "decisionMakingPhysicalTraits": 49.828382, "decisionMakingRaceEthnicityColor": 54.691743, "decisionMakingReligion": 42.741605, "decisionMakingSocioeconomic": 47.271004, "decisionMaking": 48.373939}, "link": "https://aclanthology.org/2026.acl-long.712.pdf#page=7"},
    ];
    return checked(rows, 3);
  },
};
export default board;
