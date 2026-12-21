import { fullDate } from './format.ts';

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

type Edition = { name: string; version?: string; released?: string };

/** Only reformat an exact release date, never an identifier that resembles one. */
export function editionName({ name, version, released }: Edition) {
  const suffix = ' (' + released + ')';
  if (released?.length === 10 && version?.endsWith(released) && name.endsWith(suffix)) {
    return name.slice(0, -suffix.length) + ' (' + fullDate(released) + ')';
  }
  return name;
}

/** Split the edition and date once. A release key can repeat across several
 * tests (e.g. LAB-Bench and its three subtasks), even on the same date. */
export function menuEdition(entry: Edition, family: Edition[]) {
  const key = entry.version?.trim();
  const date = entry.released;
  if (!key || new Set(family.map((v) => v.version)).size < family.length) {
    return { label: entry.name, date };
  }
  const dated = key.match(/^(.+?) (\d{4}-\d\d-\d\d)$/);
  if (dated && dated[2] === date) return { label: dated[1], date };
  if (date && key.endsWith(' (' + date + ')')) {
    return { label: key.slice(0, -date.length - 3).replace(/([a-z])-(?=[a-z])/g, '$1 '), date };
  }
  if (date && key === date + ' setting') return { label: 'Setting', date };
  if (/^\d{4}$/.test(key) && date?.startsWith(key)) return { label: key, date: undefined };
  if (/^\d{4}-\d\d(-\d\d)?$/.test(key) && date?.startsWith(key)) {
    return { label: '', date };
  }
  // Recover spelling and capitalization from the title when the version is a slug.
  const text = key.replace(/([a-z])-(?=[a-z])/g, '$1 ')
    .replace(/^(v\d+(?:\.\d+)*)-([a-z])/, (_, version: string, initial: string) => version + ' ' + initial.toUpperCase());
  const at = entry.name.toLowerCase().indexOf(text.toLowerCase());
  const label = at >= 0 ? entry.name.slice(at, at + text.length) : text;
  return { label, date };
}
