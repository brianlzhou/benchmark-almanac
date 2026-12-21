// Match release keys as whole words. Keep decimals intact so v1.1 never hides
// a separate v1 label. Titles and keys can differ in case, punctuation or a v.
const words = (s: string) => s.toLowerCase()
  .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
  .replace(/[^\p{L}\p{N}.+]+/gu, ' ')
  .trim()
  .replace(/\bv?(\d+(?:\.\d+)*)\b/g, (_, n: string) => n.replace(/(?:\.0)+$/, ''));

export function versionLabel(name: string, version?: string) {
  if (!version) return '';
  const key = words(version);
  if (key && ` ${words(name)} `.includes(` ${key} `)) return '';
  const label = /^\d+(?:\.\d+)*$/.test(version) ? `v${version}` : version;
  return label.replace(/([a-z])-(?=[a-z])/g, '$1 ');
}
