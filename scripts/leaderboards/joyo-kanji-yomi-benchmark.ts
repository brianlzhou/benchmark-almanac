import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'joyo-kanji-yomi-benchmark',
  paper: '2606.25369',
  terms:
    'Results from Tables 2, 5 and 6 of arXiv:2606.25369. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the mean Kana-CER on target kanji across five seeds. Insertions can raise it above 100%. The clipped variant caps each sample at 100% before averaging. Dispersion is the standard deviation. The separate cross-prompt study averages four seeds per Japanese prompt. Its spread is across nine prompts.',
  stats: {
    clippedKanjiKanaCER: { name: 'Clipped kanji Kana-CER', unit: '%', better: 'lower' },
    sentenceKanaCER: { name: 'Sentence Kana-CER', unit: '%', better: 'lower' },
    characterErrorRate: { name: 'Character error rate', unit: '%', better: 'lower' },
    kanjiKanaCERSD: { name: 'Kanji Kana-CER SD', unit: '%' },
    clippedKanjiKanaCERSD: { name: 'Clipped kanji Kana-CER SD', unit: '%' },
    sentenceKanaCERSD: { name: 'Sentence Kana-CER SD', unit: '%' },
    characterErrorRateSD: { name: 'Character error rate SD', unit: '%' },
    crossStyleCER: {
      name: 'Cross-style study · Mean CER',
      unit: '%',
      better: 'lower',
      note: 'Table 5 averages CER across nine Japanese prompts. Each prompt uses four seeds.',
    },
    crossStyleSD: {
      name: 'Cross-style study · CER standard deviation',
      unit: '%',
      better: 'lower',
      note: 'The spread describes nine prompt means in Table 5.',
    },
    nonJapaneseCER: {
      name: 'Cross-prompt study · Non-Japanese prompt CER',
      unit: '%',
      better: 'lower',
      note: 'Table 6 uses the same Japanese-prompt reference as Table 5.',
    },
    crossLingualChange: {
      name: 'Cross-prompt study · Relative CER degradation',
      unit: '%',
      better: 'lower',
      note: 'Table 6 gives the relative change from Japanese prompts.',
    },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '39a8fdde49307bf61fd2',
      rows: [2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      figureDigest: 'a85c89a02b216fe260a6',
      names: { '3': 'Qwen3-TTS (variant unspecified)' },
      trialCount: 5,
      metrics: {
        clippedKanjiKanaCER: 2,
        sentenceKanaCER: 3,
        characterErrorRate: 4,
        kanjiKanaCERSD: [1, 1, 'std'],
        clippedKanjiKanaCERSD: [2, 1, 'std'],
        sentenceKanaCERSD: [3, 1, 'std'],
        characterErrorRateSD: [4, 1, 'std'],
      },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: '68845cb79a34f266f55e',
          figureDigest: 'e13e34e7b3bf42c5b723',
          rows: [4, 1, 3, 2, 5, 6],
          model: 0,
          metrics: { crossStyleCER: 1, crossStyleSD: 2 },
        },
        {
          anchor: 'S5.T6',
          digest: '6e98300a1a2297343543',
          figureDigest: 'eed323029eab80567638',
          rows: [4, 1, 3, 2, 5, 6],
          model: 0,
          metrics: { nonJapaneseCER: 2, crossLingualChange: 3 },
        },
      ],
    },
  ],
});
