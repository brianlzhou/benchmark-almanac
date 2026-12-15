import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mdeval-2025',
  paper: '2501.15000',
  terms: 'Results from Table 6 of arXiv:2501.15000. The paper lists CC BY 4.0.',
  headline:
    'Tables 1 and 6 report mean Markdown awareness across ten subject areas. The evaluation uses English and Chinese prompts. Higher values indicate better formatting.',
  parts: {
    businessAndEconomics: { name: 'Business and economics', unit: 'score', better: 'higher' },
    socialSciencesAndHumanRights: { name: 'Social sciences and human rights', unit: 'score', better: 'higher' },
    environmentAndSustainability: { name: 'Environment and sustainability', unit: 'score', better: 'higher' },
    scienceAndTechnology: { name: 'Science and technology', unit: 'score', better: 'higher' },
    lawAndInternationalRelations: { name: 'Law and international relations', unit: 'score', better: 'higher' },
    historyGeographyAndCulture: { name: 'History, geography and culture', unit: 'score', better: 'higher' },
    educationAndLearning: { name: 'Education and learning', unit: 'score', better: 'higher' },
    healthWellnessAndFitness: { name: 'Health, wellness and fitness', unit: 'score', better: 'higher' },
    moralsAndEthics: { name: 'Morals and ethics', unit: 'score', better: 'higher' },
    psychologyAndBehavioralSciences: { name: 'Psychology and behavioral sciences', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'A2.T6',
      digest: '262ecf0c39cbaf19d71d',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 1,
      figureDigest: 'b51de73f352559de4ed9',
      names: {
        '2': 'GPT-4o (snapshot unspecified)',
        '3': 'GPT-4o-mini (snapshot unspecified)',
        '4': 'Gemini-1.5-pro (snapshot unspecified)',
        '5': 'GPT-4-turbo (snapshot unspecified)',
        '7': 'Claude-3.5-sonnet (snapshot unspecified)',
        '8': 'GPT-3.5-turbo (snapshot unspecified)',
      },
      metrics: {
        businessAndEconomics: 2,
        socialSciencesAndHumanRights: 3,
        environmentAndSustainability: 4,
        scienceAndTechnology: 5,
        lawAndInternationalRelations: 6,
        historyGeographyAndCulture: 7,
        educationAndLearning: 8,
        healthWellnessAndFitness: 9,
        moralsAndEthics: 10,
        psychologyAndBehavioralSciences: 11,
      },
    },
  ],
});
