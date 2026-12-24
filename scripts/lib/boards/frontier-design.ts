// The data file is minified JavaScript (since November 19, 2026), not JSON: bare keys, !0 and !1 for true and false,
// and numbers like .89. These two helpers turn one array or object literal into JSON, walking it so text inside strings stays.
function closeOf(s: string, open: number): number {
  let depth = 0;
  let q = '';
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '\\') i++;
      else if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '[' || c === '{') depth++;
    else if ((c === ']' || c === '}') && --depth === 0) return i;
  }
  throw new Error('Frontier Design Benchmark: unclosed data');
}
function literalToJson(s: string): string {
  let out = '';
  let q = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      out += c;
      if (c === '\\') out += s[++i];
      else if (c === q) q = '';
      continue;
    }
    if (c === '"') {
      q = c;
      out += c;
      continue;
    }
    const key = /^[A-Za-z_$][\w$]*(?=:)/.exec(s.slice(i));
    if (key && /[{,]$/.test(out)) {
      out += `"${key[0]}"`;
      i += key[0].length - 1;
    } else if (c === '!' && (s[i + 1] === '0' || s[i + 1] === '1')) {
      out += s[i + 1] === '0' ? 'true' : 'false';
      i++;
    } else if (c === '.' && /[:,[-]$/.test(out)) out += '0.';
    else out += c;
  }
  return out;
}

export function designData<T>(js: string, name: string, open: '[' | '{'): T {
  const label = name + ':' + open;
  const at = js.indexOf(label);
  if (at < 0 || js.indexOf(label, at + 1) !== -1) throw new Error('Frontier Design Benchmark: expected one ' + name);
  const i = at + label.length - 1;
  return JSON.parse(literalToJson(js.slice(i, closeOf(js, i) + 1))) as T;
}
