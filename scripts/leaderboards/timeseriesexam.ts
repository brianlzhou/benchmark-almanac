import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'timeseriesexam',
  paper: '2410.14752',
  terms: 'Results from Table 2 of arXiv:2410.14752. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports Gemini 1.5 Pro accuracy for four guidance settings on TimeSeriesExam. The study uses one-shot evaluation. It does not specify the input modality for this comparison.',
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'bc4572cfa8ebb0ead0c6',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 1,
      figureDigest: '6e3b388845e9c8418324',
      names: {
        '1': 'Gemini 1.5 Pro (snapshot unspecified)',
        '2': 'Gemini 1.5 Pro (snapshot unspecified)',
        '3': 'Gemini 1.5 Pro (snapshot unspecified)',
        '4': 'Gemini 1.5 Pro (snapshot unspecified)',
      },
      setting: 0,
    },
  ],
});
