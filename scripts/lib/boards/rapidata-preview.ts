// Both the previous and sortable layouts have a desktop preview followed by
// a shorter mobile table. Compare only the desktop preview with the active fit.
export function rapidataPreview(page: string, dimensions: boolean) {
  const suffix = dimensions ? 'Dimensions ' : '';
  const original = 'Organization Score 95% CI Interval Responses ' + suffix;
  const sortable = /# Rank Logo Model Organization Score ↓ 95% CI ↑ Interval (?:500 1000(?: 1500)?|750 1000 1250) Responses ↓ /g;
  const headers = [...page.matchAll(sortable)];
  const logo = headers.length > 0;
  if (page.split('Organization Score ').length !== 2 || headers.length > 1) throw Error('Rapidata: ambiguous table preview');
  const parts = page.split(logo ? headers[0][0] + suffix : original);
  if (parts.length !== 2) throw Error('Rapidata: missing table preview');
  const preview = /^(.+?) Show all (\d+) models(?: |$)/.exec(parts[1]);
  if (!preview) throw Error('Rapidata: missing preview count');
  return { logo, text: preview[1], count: Number(preview[2]) };
}
