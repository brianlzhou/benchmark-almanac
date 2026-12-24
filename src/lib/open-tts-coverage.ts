// In the historical selector a language requires every applicable test. The
// publisher averages the available languages but ranks only complete entries.
// https://huggingface.co/spaces/hf-audio/open_tts_leaderboard/blob/cb06a6d1a9a188d6baf46082a6b626c1f3aa6034/leaderboard_data.py#L1009-L1080
// https://huggingface.co/spaces/hf-audio/open_tts_leaderboard/blob/cb06a6d1a9a188d6baf46082a6b626c1f3aa6034/leaderboard_views.py#L330-L403
// The publisher omitted incomplete rows from the initial 1.0 table.
// https://huggingface.co/spaces/hf-audio/open_tts_leaderboard/blob/a9383cc2d788563b7462591de9e637851b0ddb11/leaderboard_data.py#L453-L515
const LANGUAGE_SPECS: readonly [flag: string, name: string, metric: 'WER' | 'CER', key: string][] = [
  ['🇬🇧', 'English', 'WER', 'englishWer'],
  ['🇨🇳', 'Chinese', 'CER', 'chineseCer'],
  ['🇫🇷', 'French', 'WER', 'frenchWer'],
  ['🇪🇸', 'Spanish', 'WER', 'spanishWer'],
  ['🇩🇪', 'German', 'WER', 'germanWer'],
  ['🇮🇹', 'Italian', 'WER', 'italianWer'],
  ['🇯🇵', 'Japanese', 'CER', 'japaneseCer'],
  ['🇰🇷', 'Korean', 'CER', 'koreanCer'],
  ['🇷🇺', 'Russian', 'WER', 'russianWer'],
  ['🇭🇰', 'Cantonese', 'CER', 'cantoneseCer'],
  ['🇵🇹', 'Portuguese', 'WER', 'portugueseWer'],
  ['🇳🇱', 'Dutch', 'WER', 'dutchWer'],
  ['🇵🇱', 'Polish', 'WER', 'polishWer'],
  ['🇨🇿', 'Czech', 'WER', 'czechWer'],
  ['🇷🇴', 'Romanian', 'WER', 'romanianWer'],
  ['🇬🇷', 'Greek', 'WER', 'greekWer'],
  ['🇫🇮', 'Finnish', 'WER', 'finnishWer'],
  ['🇹🇷', 'Turkish', 'WER', 'turkishWer'],
  ['🇸🇦', 'Arabic', 'WER', 'arabicWer'],
  ['🇮🇳', 'Hindi', 'WER', 'hindiWer'],
  ['🇮🇩', 'Indonesian', 'WER', 'indonesianWer'],
  ['🇹🇭', 'Thai', 'CER', 'thaiCer'],
  ['🇻🇳', 'Vietnamese', 'WER', 'vietnameseWer'],
  ['🇮🇷', 'Persian', 'CER', 'persianCer'],
  ['🇺🇦', 'Ukrainian', 'WER', 'ukrainianWer'],
  ['🇸🇪', 'Swedish', 'WER', 'swedishWer'],
  ['🇩🇰', 'Danish', 'WER', 'danishWer'],
  ['🇳🇴', 'Norwegian', 'WER', 'norwegianWer'],
  ['🇵🇭', 'Filipino', 'WER', 'filipinoWer'],
  ['🇲🇾', 'Malay', 'WER', 'malayWer'],
  ['🇭🇺', 'Hungarian', 'WER', 'hungarianWer'],
  ['🇮🇱', 'Hebrew', 'WER', 'hebrewWer'],
  ['🇧🇬', 'Bulgarian', 'WER', 'bulgarianWer'],
  ['🇭🇷', 'Croatian', 'WER', 'croatianWer'],
  ['🇸🇰', 'Slovak', 'WER', 'slovakWer'],
  ['🇦🇩', 'Catalan', 'WER', 'catalanWer'],
];

// Only these eight IDs store partial means alongside official headline scores.
// The first seven use display labels as keys. Edition 1.7 uses camel case.
const editions = new Map([9, 9, 9, 23, 23, 23, 24, 36].map((total, minor) => [
  'open-tts-leaderboard-1-' + minor,
  {
    // The 1.7 reader uses the November 24 patch under the 1.7.0 protocol.
    // https://huggingface.co/spaces/hf-audio/open_tts_leaderboard/blob/cb06a6d1a9a188d6baf46082a6b626c1f3aa6034/leaderboard_data.py#L206-L325
    version: minor === 7 ? '1.7.3' : '1.' + minor + '.0',
    languages: LANGUAGE_SPECS.slice(0, total).map(([flag, name, metric, key]) => ({
      selection: flag + ' ' + name, header: flag + ' ' + metric, name: name + ' ' + metric,
      key: minor === 7 ? key : name + ' ' + metric,
    })),
  },
] as const));

export function openTtsLanguages(benchmark: string) {
  return editions.get(benchmark)?.languages;
}

export function openTtsSource(benchmark: string) {
  const version = editions.get(benchmark)?.version;
  if (version) return 'https://huggingface.co/spaces/hf-audio/open_tts_leaderboard?version=' + version;
}

export function openTtsCoverage(benchmark: string, metrics?: Record<string, number> | null) {
  const languages = openTtsLanguages(benchmark);
  if (!languages) return;
  const total = languages.length;
  const tested = languages.filter(({ key }) => Number.isFinite(metrics?.[key])).length;
  const consistent = tested > 0 && metrics?.languagesScored === tested;
  return { total, tested, consistent, complete: consistent && tested === total };
}
