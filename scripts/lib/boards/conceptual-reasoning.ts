// The four Conceptual Reasoning tables share a CSV. release_date identifies the
// API edition. It is not the day a response was generated. Epoch's LMCA and
// DTBench exports give the version IDs for the otherwise ambiguous labels.
const editions = new Map<string, [company: string, release: string, label: string]>([
  ['GPT-3.5 Turbo', ['OpenAI', '2023-11-06', 'gpt-3.5-turbo-1106']],
  ['GPT-4', ['OpenAI', '2023-06-13', 'gpt-4-0613']],
  ['GPT-4 Turbo', ['OpenAI', '2024-04-09', 'gpt-4-turbo-2024-04-09']],
  ['GPT-4o', ['OpenAI', '2024-05-13', 'gpt-4o-2024-05-13']],
  ['GPT-4o mini', ['OpenAI', '2024-07-18', 'gpt-4o-mini-2024-07-18']],
  ['DeepSeek Chat', ['DeepSeek', '2024-12-26', 'DeepSeek-V3']],
  ['Gemini 2.5 Flash', ['Google DeepMind', '2025-06-17', 'Gemini 2.5 Flash']],
  ['Gemini 2.5 Pro', ['Google DeepMind', '2025-06-17', 'Gemini 2.5 Pro']],
  // The December API version does not identify Instruct or Reasoning.
  ['Ministral 3B', ['Mistral', '2025-12-02', 'ministral-3b-2512']],
]);
const undated = /^(?:GPT[ -]?4o(?:[ -]?mini)?|GPT[ -]?4(?:[ -]?Turbo)?|GPT-3[.-]5(?:[ -]Turbo)?|ChatGPT|Gemini[ -]1[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]0[ -]Flash|Claude[ -]?3[.-]5[ -]Sonnet|DeepSeek[ -](?:R1|V3))$/i;

export function criSubject(row: Record<string, string>, useBase = true) {
  const name = (useBase && row.base_model || row.model).trim();
  const reportedRelease = row.release_date?.trim() || undefined;
  if (reportedRelease && (!/^\d{4}-\d\d-\d\d$/.test(reportedRelease) || !Number.isFinite(Date.parse(reportedRelease)) ||
      new Date(reportedRelease).toISOString().slice(0, 10) !== reportedRelease)) throw new Error('Invalid CRI release date for ' + name);
  const edition = editions.get(name);
  let model = name;
  if (edition && row.company === edition[0] && reportedRelease === edition[1]) model = edition[2];
  else if (edition || (!reportedRelease && undated.test(name))) model = name + ' (snapshot unspecified)';
  return { model, reportedRelease };
}
