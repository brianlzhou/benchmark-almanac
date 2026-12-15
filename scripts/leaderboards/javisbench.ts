import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'javisbench',
  paper: '2503.23377',
  terms: 'Results from Table 1 of arXiv:2503.23377. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 1 reports JavisScore on the full audio-video benchmark. It measures spatiotemporal synchronization. The paper also reports audio and video quality, text consistency and cross-modal consistency. Systems use three generation routes.',
  stats: {
    fVD: { name: 'FVD', unit: 'score', better: 'lower' },
    kVD: { name: 'KVD', unit: 'score', better: 'lower' },
    fAD: { name: 'FAD', unit: 'score', better: 'lower' },
    tVIB: { name: 'TV-IB', unit: 'score', better: 'higher' },
    tAIB: { name: 'TA-IB', unit: 'score', better: 'higher' },
    cLIP: { name: 'CLIP', unit: 'score', better: 'higher' },
    cLAP: { name: 'CLAP', unit: 'score', better: 'higher' },
    aVIB: { name: 'AV-IB', unit: 'score', better: 'higher' },
    cAVP: { name: 'CAVP', unit: 'score', better: 'higher' },
    aVHScore: { name: 'AVHScore', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'b978707ff9a2ae4d28a3',
      rows: [3, 4, 6, 7, 8, 10, 11, 12],
      model: 0,
      score: 11,
      figureDigest: 'd4713ee85e4bd60e8422',
      names: { '8': 'FoleyCrafter', '12': 'JavisDiT' },
      settings: {
        '3': 'Text to audio to video',
        '4': 'Text to audio to video',
        '6': 'Text to video to audio',
        '7': 'Text to video to audio',
        '8': 'Text to video to audio',
        '10': 'Joint audio and video',
        '11': 'Joint audio and video',
        '12': 'Joint audio and video',
      },
      metrics: { fVD: 1, kVD: 2, fAD: 3, tVIB: 4, tAIB: 5, cLIP: 6, cLAP: 7, aVIB: 8, cAVP: 9, aVHScore: 10 },
    },
  ],
});
