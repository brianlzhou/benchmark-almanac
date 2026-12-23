// Filters a table in place. Controls carry data-q (text), and any other data-<key> select matches the
// row attribute of the same name. The URL keeps the filters, so a filtered view can be shared.
//
// Only the first rows that match are laid out: a long table shows PAGE rows, and more come in as the reader
// scrolls to the end (or presses the button there). Laying out 2,800 rows on every keystroke took a third
// of a second; a page of rows takes a few milliseconds. Rows the server marked data-later stay hidden until
// this script runs (see .js [data-later] in global.css), so the first paint is light too.
//
// Rows can nest one level: a row with data-group="k" owns the rows with data-parent="k" that follow it,
// and a button with data-toggle="k" opens and closes them. The filters test only the parent rows. A child
// shows when its parent shows and is open, or when the search text matches the child itself.

import { wireSort } from './sort.ts';

const PAGE = 150;

/**
 * Column widths stay put while rows come and go. The table lays out once with its first page of rows, then
 * keeps those widths (fixed layout), so filtering, sorting or opening a row's versions never shifts a
 * column. A new window width, or the web fonts arriving, measures again.
 */
function freezeColumns(table: HTMLTableElement) {
  const ths = [...(table.tHead?.rows[0]?.cells ?? [])];
  if (!ths.length) return;
  // A cell marked nowrap cannot wrap, so its column must fit the widest one, which may sit in a row that is
  // not shown yet. A probe row holds a copy of each such column's longest cell while the widths are measured.
  // A page can render that row itself, after the header row (tr[data-probe]). Then the first paint already has
  // the final widths, and measuring them moves nothing.
  const own = table.querySelector('tr[data-probe]');
  const longest: (HTMLTableCellElement | undefined)[] = [];
  const len: number[] = [];
  for (const r of own ? [] : (table.tBodies[0]?.rows ?? [])) {
    for (let c = 0; c < r.cells.length && c < ths.length; c++) {
      const cell = r.cells[c];
      if (!cell.classList.contains('nowrap')) continue;
      const l = cell.textContent?.trim().length ?? 0;
      if (l > (len[c] ?? 0)) {
        len[c] = l;
        longest[c] = cell;
      }
    }
  }
  const probe = document.createElement('tr');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.visibility = 'hidden';
  ths.forEach((_, c) => probe.append(longest[c]?.cloneNode(true) ?? document.createElement('td')));
  const measure = () => {
    table.style.tableLayout = '';
    for (const th of ths) th.style.width = '';
    if (longest.length) table.tBodies[0].append(probe);
    const ws = ths.map((th) => th.getBoundingClientRect().width);
    probe.remove();
    ths.forEach((th, i) => {
      th.style.boxSizing = 'border-box';
      th.style.width = `${ws[i]}px`;
    });
    table.style.tableLayout = 'fixed';
  };
  measure();
  void document.fonts?.ready.then(measure);
  // The container may finish resizing after the window resize event. Freezing
  // columns against its old width clips the last column after rotation.
  const container = table.parentElement!;
  let width = container.clientWidth;
  new ResizeObserver(() => {
    if (container.clientWidth === width) return;
    width = container.clientWidth;
    // Wrapped rows can change the observed height. Measure after observer delivery.
    requestAnimationFrame(measure);
  }).observe(container);
}

export function wireFilter(name: string) {
  const box = document.querySelector<HTMLElement>(`[data-filter="${name}"]`);
  const table = box?.parentElement?.querySelector<HTMLTableElement>('[data-rows]');
  if (!box || !table) return;
  const all = [...table.tBodies[0].rows];
  let rows = all.filter((r) => !r.dataset.parent);
  const kids = all.filter((r) => r.dataset.parent);
  const groups = new Map(rows.filter((r) => r.dataset.group).map((r) => [r.dataset.group!, r]));
  const toggles = new Map([...table.querySelectorAll<HTMLButtonElement>('[data-toggle]')].map((b) => [b.dataset.toggle!, b]));
  // what a search matches: the row's visible text plus any hidden aliases
  const haystack = new Map(all.map((r) => [r, `${r.textContent ?? ''} ${r.dataset.text ?? ''}`.toLowerCase()]));
  const q = box.querySelector<HTMLInputElement>('[data-q]');
  // a view-only dropdown (Dropdown viewOnly) changes how rows show, not which rows show
  const selects = [...box.querySelectorAll<HTMLSelectElement>('select')].filter((s) => !s.closest('[data-view-only]'));
  // radio groups carry data-key, the row attribute they match
  const radios = [...box.querySelectorAll<HTMLInputElement>('input[type="radio"][data-key]')];
  const radioKeys = [...new Set(radios.map((r) => r.dataset.key!))];
  const radioValue = (k: string) => radios.find((r) => r.dataset.key === k && r.checked)?.value ?? '';
  const count = box.querySelector<HTMLElement>('[data-count]');
  const noun = count?.textContent?.replace(/^[\d,]+\s*/, '') ?? 'rows';
  const params = new URLSearchParams(location.search);
  let matched: HTMLTableRowElement[] = [];
  let limit = PAGE;
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'more-rows';
  more.hidden = true;
  (table.closest('.table-wrap') ?? table).after(more);

  const keyOf = (s: HTMLSelectElement) => Object.keys(s.dataset)[0];
  // what a select holds: one value, or for a multiple select (Dropdown multiple) every value picked
  const valuesOf = (s: HTMLSelectElement) => (s.multiple ? [...s.selectedOptions].map((o) => o.value).filter(Boolean) : s.value ? [s.value] : []);
  for (const s of selects) {
    const v = params.get(keyOf(s));
    if (v && s.multiple) for (const o of s.options) o.selected = !!o.value && v.split(',').includes(o.value);
    else if (v && [...s.options].some((o) => o.value === v)) s.value = v;
    s.dispatchEvent(new Event('sync'));
  }
  if (q && params.get('q')) q.value = params.get('q')!;
  for (const k of radioKeys) {
    const v = params.get(k);
    const hit = radios.find((r) => r.dataset.key === k && r.value === (v ?? ''));
    if (hit) hit.checked = true;
  }

  // keys whose filter also matches the version rows folded under a parent (the table's data-kid-keys): while one is
  // on, a version that matches it shows under its parent, so a verdict on an earlier version isn't hidden
  const kidKeys = new Set((table.dataset.kidKeys ?? '').split(' ').filter(Boolean));
  let matchingKids: Set<HTMLTableRowElement> | undefined;
  // Keep manually opened families open. A reader can also close a search
  // result until the query changes. Sorting preserves both choices.
  const expanded = new Set<string>();
  const collapsed = new Set<string>();
  let versionQuery = '';

  const setHidden = (r: HTMLElement, h: boolean) => {
    if (r.hidden !== h) r.hidden = h;
  };

  // show the first `limit` matches and the versions under them
  function reveal() {
    const text = (q?.value ?? '').trim().toLowerCase();
    const on = new Set(matched.slice(0, limit));
    for (const r of rows) setHidden(r, !on.has(r));
    const lastVisible = new Map<string, HTMLTableRowElement>();
    for (const k of kids) {
      const group = k.dataset.parent!;
      const p = groups.get(group);
      const matchedVersion = matchingKids?.has(k) ?? (!!text && haystack.get(k)!.includes(text));
      const visible = !!p && !p.hidden && (expanded.has(group) || (matchedVersion && !collapsed.has(group)));
      setHidden(k, !visible);
      if (visible) {
        lastVisible.get(group)?.classList.remove('last');
        lastVisible.set(group, k);
      }
    }
    // A search can hide the oldest row. End the tree at the last visible version.
    for (const k of lastVisible.values()) k.classList.add('last');
    for (const [key, toggle] of toggles) {
      const state = String(lastVisible.has(key));
      if (toggle.getAttribute('aria-expanded') !== state) toggle.setAttribute('aria-expanded', state);
    }
    const left = matched.length - Math.min(limit, matched.length);
    more.hidden = left <= 0;
    if (left > 0) more.textContent = `Show ${Math.min(PAGE, left).toLocaleString('en-US')} more of ${left.toLocaleString('en-US')}`;
  }

  function apply() {
    const text = (q?.value ?? '').trim().toLowerCase();
    const filters = selects.map((s) => ({ key: keyOf(s), values: valuesOf(s) })).filter((f) => f.values.length);
    const versionFilters = filters.filter((f) => kidKeys.has(f.key));
    const query = JSON.stringify([text, versionFilters]);
    if (versionQuery !== query) {
      collapsed.clear();
      versionQuery = query;
    }
    const familyFilters = filters.filter((f) => !kidKeys.has(f.key));
    // The same edition must match every active version filter. A family can have a reviewed
    // edition and a product comparison without any reviewed edition comparing products.
    const matchesVersion = (r: HTMLTableRowElement) =>
      versionFilters.every(({ key, values }) => {
        const have = (r.dataset[`${key}Own`] ?? r.dataset[key] ?? '').split(' ');
        return values.some((v) => have.includes(v));
      });
    const kidCount = new Map<HTMLTableRowElement, number>();
    matchingKids = versionFilters.length ? new Set() : undefined;
    if (matchingKids) {
      for (const k of kids) {
        const p = groups.get(k.dataset.parent!);
        if (!p || !matchesVersion(k)) continue;
        matchingKids.add(k);
        kidCount.set(p, (kidCount.get(p) ?? 0) + 1);
      }
    }
    let shown = 0;
    matched = [];
    for (const r of rows) {
      const ok =
        (!text || haystack.get(r)!.includes(text)) &&
        familyFilters.every(({ key, values }) => {
          const have = (r.dataset[key] ?? '').split(' ');
          return values.some((v) => have.includes(v));
        }) &&
        radioKeys.every((k) => {
          const v = radioValue(k);
          return !v || (r.dataset[k] ?? '').split(' ').includes(v);
        });
      if (ok) {
        const n = versionFilters.length ? Number(matchesVersion(r)) + (kidCount.get(r) ?? 0) : Number(r.dataset.n ?? 1);
        if (!n) continue;
        shown += n;
        matched.push(r);
      }
    }
    limit = PAGE;
    reveal();
    if (count) count.textContent = `${shown.toLocaleString("en-US")} ${shown === 1 ? noun.replace(/s$/, "") : noun}`;
    const p = new URLSearchParams();
    if (text) p.set('q', text);
    for (const s of selects) if (valuesOf(s).length) p.set(keyOf(s), valuesOf(s).join(','));
    for (const k of radioKeys) if (radioValue(k)) p.set(k, radioValue(k));
    // the sort order lives in the URL too (see sort.ts), and so do any params the table names in data-keep
    const cur = new URLSearchParams(location.search);
    for (const k of ['sort', 'dir', ...(table!.dataset.keep ?? '').split(' ').filter(Boolean)]) if (cur.has(k)) p.set(k, cur.get(k)!);
    const qs = p.toString();
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }
  for (const [group, b] of toggles)
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-expanded') === 'true') {
        expanded.delete(group);
        collapsed.add(group);
      } else {
        collapsed.delete(group);
        expanded.add(group);
      }
      reveal();
    });
  const next = () => {
    if (limit >= matched.length) return;
    limit += PAGE;
    reveal();
  };
  more.addEventListener('click', next);
  // reveal the next page a little before the reader reaches the end
  new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && next(), { rootMargin: '0px 0px 900px 0px' }).observe(more);
  q?.addEventListener('input', apply);
  for (const s of selects) s.addEventListener('change', apply);
  for (const r of radios) r.addEventListener('change', apply);
  apply();
  for (const r of all) r.removeAttribute('data-later');
  freezeColumns(table);
  // a sorted table filters in its new order
  if (table.hasAttribute('data-sort'))
    wireSort(table, () => {
      rows = [...table.tBodies[0].rows].filter((r) => !r.dataset.parent);
      apply();
    });
}
