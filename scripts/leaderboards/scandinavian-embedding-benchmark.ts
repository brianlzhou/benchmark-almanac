import { mtebSuite } from '../lib/boards/mteb-scores.ts';

const tasks = [
  'AngryTweetsClassification',
  'BornholmBitextMining',
  'DKHateClassification',
  'DalajClassification',
  'DanFeverRetrieval',
  'DanishPoliticalCommentsClassification',
  'LccSentimentClassification',
  'MassiveIntentClassification',
  'MassiveScenarioClassification',
  'NoRecClassification',
  'NorQuadRetrieval',
  'NordicLangClassification',
  'NorwegianCourtsBitextMining',
  'NorwegianParliamentClassification',
  'SNLHierarchicalClusteringP2P',
  'SNLHierarchicalClusteringS2S',
  'SNLRetrieval',
  'ScalaClassification',
  'SweFaqRetrieval',
  'SweRecClassification',
  'SwedishSentimentClassification',
  'TV2Nordretrieval',
  'VGHierarchicalClusteringP2P',
  'VGHierarchicalClusteringS2S',
];

export default mtebSuite('scandinavian-embedding-benchmark', 'MTEB(Scandinavian, v1.1)', null, tasks, 128);
