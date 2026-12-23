type Edition = { id: string; family?: string; released?: string; successor?: string };

/** Oldest first. Keep the catalog order for ties unless a recorded successor
 * places one edition after another. A month alone cannot supply an exact day. */
export function groupEditions<T extends Edition>(benchmarks: readonly T[]): Map<string, T[]> {
  const families = new Map<string, T[]>();
  for (const b of benchmarks) {
    if (!b.family) continue;
    const group = families.get(b.family);
    if (group) group.push(b);
    else families.set(b.family, [b]);
  }
  for (const [name, group] of families) {
    group.sort((a, b) => (a.released ?? '').localeCompare(b.released ?? ''));
    for (let start = 0; start < group.length; ) {
      let end = start + 1;
      while (end < group.length && group[end].released === group[start].released) end++;
      if (end - start > 1) {
        // A pairwise sort cannot order a chain of three or more tied releases.
        const pending = group.slice(start, end);
        for (let i = start; i < end; i++) {
          const next = pending.findIndex((b) => !pending.some((p) => p.successor === b.id));
          if (next < 0) throw new Error('Circular succession in benchmark family ' + name);
          group[i] = pending.splice(next, 1)[0];
        }
      }
      start = end;
    }
  }
  return families;
}
