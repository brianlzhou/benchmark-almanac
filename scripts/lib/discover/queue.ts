// Check the saved input before readers can merge duplicate keys or discard malformed dates as expired.
// Recheck the final queues together before the first write. A successful reader can legitimately find nothing.
type Kind = 'benchmarks' | 'models' | 'audits';
type Row = Record<string, unknown>;
const record = (x: unknown): x is Row => typeof x === 'object' && x !== null && Object.getPrototypeOf(x) === Object.prototype;
const text = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const day = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const strings = (x: unknown): x is string[] => Array.isArray(x) && Array.from(x).every(s => typeof s === 'string');
const sources = (x: unknown, model = false) => Array.isArray(x) && (!model || x.length > 0) &&
  Array.from(x).every(s => record(s) && text(s.source) && text(s.url) && (!model || text(s.kind)));

// NaN would otherwise disappear in the score threshold filter before output validation.
export function finiteScore(kind: Kind, score: number) {
  if (!Number.isFinite(score)) throw new Error('Invalid ' + kind + ' discovery queue: computed score');
  return score;
}

export function checkQueue(kind: Kind, queue: unknown, today: string, saved = false) {
  function check(ok: unknown, where: string): asserts ok {
    if (!ok) throw new Error('Invalid ' + kind + ' discovery queue: ' + where);
  }
  check(record(queue) && Array.isArray(queue.items), 'expected an items array');
  const updated = queue.updated;
  check(day(today) && day(updated) && (saved ? updated <= today : updated === today), 'updated');
  const keys = new Set<string>();
  function key(value: unknown, at: string) {
    check(text(value) && !keys.has(value.trim()), at + ' missing or duplicate key');
    keys.add(value.trim());
  }
  const dates = (row: Row, at: string) => {
    check(day(row.first) && day(row.last) && row.first <= row.last && row.last <= updated, at + ' observation dates');
  };
  if (kind !== 'audits') {
    check(record(queue.seen) && Object.values(queue.seen).every(strings), 'reader history');
    if (kind === 'models') {
      const pending = new Set<string>();
      for (const entry of (queue.seen['boards:pending'] ?? []) as string[]) {
        const [date, id, extra] = entry.split(':');
        check(day(date) && date <= updated && text(id) && extra === undefined && !pending.has(id), 'boards:pending');
        pending.add(id);
      }
    }
  }
  if (kind !== 'benchmarks') {
    check(Array.isArray(queue.dismissed), 'dismissed');
    for (const [i, d] of queue.dismissed.entries()) {
      const at = 'dismissed[' + i + ']';
      check(record(d) && text(kind === 'models' ? d.name : d.title) && text(d.reason) && day(d.date) && d.date <= today, at);
      key(d.key, at);
    }
    // A newly dismissed item may still be on disk until the next run filters it out.
    if (saved) keys.clear();
  }
  for (const [i, item] of queue.items.entries()) {
    const at = 'items[' + i + ']';
    check(record(item), at);
    key(item.key, at);
    dates(item, at);
    check(Number.isFinite(item.score), at + ' score');
    check(text(item.url) && text(kind === 'audits' ? item.title : item.name), at + ' identity');
    if (kind === 'benchmarks') {
      check(text(item.title) && strings(item.feeds) && sources(item.curated) && sources(item.registries), at + ' sources');
      check(Number.isFinite(item.stageA) && typeof item.general === 'boolean' && typeof item.niche === 'boolean' &&
        (item.decision === 'catalog' || item.decision === 'watch'), at + ' classification');
    } else if (kind === 'models') {
      check(sources(item.sources, true) && (item.created === undefined || day(item.created)), at + ' sources or creation date');
      for (const s of item.sources as Row[]) {
        check(s.published === undefined || (s.kind === 'lab-post' && day(s.published)), at + ' lab publication date');
      }
    } else {
      check(text(item.source) && strings(item.benchmarks) && strings(item.problems) &&
        (item.date === undefined || day(item.date)), at + ' audit evidence');
    }
  }
  if (kind === 'benchmarks' && queue.papers !== undefined) {
    check(Array.isArray(queue.papers), 'papers');
    keys.clear();
    for (const [i, p] of queue.papers.entries()) {
      const at = 'papers[' + i + ']';
      check(record(p) && text(p.benchmark) && text(p.title) && text(p.source) && text(p.url), at);
      key(p.arxiv, at);
      dates(p, at);
    }
  }
}

export function checkDiscoveryWrite(today: string, selected: boolean, successful: number, ...queues: [Kind, unknown][]) {
  if (!selected && !(successful > 0)) throw new Error('No successful discovery reader. Keeping the previous queues.');
  for (const [kind, queue] of queues) checkQueue(kind, queue, today);
}
