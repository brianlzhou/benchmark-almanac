/** Early Miðeind rows shortened the display name even when the card and provider
 * named a checkpoint. The rolling deepseek-flash route does not pin a version. */
export function mideindModel(m: { display_name: string; model_url: string; model: string }): string {
  const label = m.display_name.match(/^DeepSeek[ -]V4\.1[ -]Flash(?:[ -](?:(\d{4})|\((\d{4})\)))?$/i);
  if (!label) return m.display_name;
  const shown = label[1] ?? label[2];
  const version = m.model_url?.match(/^https:\/\/huggingface\.co\/deepseek-ai\/DeepSeek-V4\.1-Flash-(1017|1214)\/?$/)?.[1];
  const route = m.model?.match(/^together_ai\/deepseek-ai\/DeepSeek-V4\.1-Flash-(\d{4})(?:-spot)?$/)?.[1];
  const rolling = m.model === 'deepseek/deepseek-flash' && shown === version;
  if (!version || (shown && shown !== version) || (!rolling && route !== version)) {
    throw new Error('Missing or conflicting Miðeind DeepSeek checkpoint');
  }
  return 'DeepSeek-V4.1-Flash-' + version;
}
