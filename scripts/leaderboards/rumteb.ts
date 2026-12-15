import { mtebSuite } from '../lib/boards/mteb-scores.ts';

const tasks = [
  'CEDRClassification',
  'GeoreviewClassification',
  'GeoreviewClusteringP2P',
  'HeadlineClassification',
  'InappropriatenessClassification',
  'KinopoiskClassification',
  'MIRACLReranking',
  'MIRACLRetrievalHardNegatives.v2',
  'MassiveIntentClassification',
  'MassiveScenarioClassification',
  'RUParaPhraserSTS',
  'RiaNewsRetrievalHardNegatives.v2',
  'RuBQReranking',
  'RuBQRetrieval',
  'RuReviewsClassification',
  'RuSTSBenchmarkSTS',
  'RuSciBenchGRNTIClassification',
  'RuSciBenchGRNTIClusteringP2P',
  'RuSciBenchOECDClassification',
  'RuSciBenchOECDClusteringP2P',
  'STS22',
  'SensitiveTopicsClassification',
  'TERRa',
];

export default mtebSuite('rumteb', 'MTEB(rus, v1.1)', 'MTEB-rus-v1.1', tasks, 100);
