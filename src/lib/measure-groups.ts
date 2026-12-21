/** The importer names groups of parts (e.g. Suite, Task). They describe a measure,
 * not how to compare it or which two measures to plot by default. */
export interface BoardMeasure {
  shared?: boolean;
  key: string;
  name: string;
  unit: string;
  better?: 'higher' | 'lower';
  group: 'Headline' | 'Parts' | 'Other measures' | 'Not yet labeled';
  partGroup?: string;
  note?: string;
}

/** Keep category order and first appearance within it, even for interleaved columns. */
export function measureGroups(measures: BoardMeasure[]) {
  const groups = new Map<string, { title: string; items: BoardMeasure[] }>();
  for (const m of measures) {
    const title = m.partGroup || m.group;
    // A board can use the name of a category for an unrelated group of parts.
    const key = m.group + '/' + title;
    let section = groups.get(key);
    if (!section) {
      section = { title, items: [] };
      groups.set(key, section);
    }
    section.items.push(m);
  }
  return [...groups.values()];
}

export function measureLabel(m: BoardMeasure) {
  return m.partGroup ? m.partGroup + ' / ' + m.name : m.name;
}
