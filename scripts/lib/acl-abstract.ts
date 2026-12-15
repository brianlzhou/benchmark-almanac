// ACL Anthology previously wrapped the abstract in a span. Current pages use
// paragraphs inside a nested div. Bound both searches to the abstract card.
function attr(tag: string, name: string): string | undefined {
  for (const m of tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    if (m[1].toLowerCase() === name) return m[2] ?? m[3] ?? m[4];
  }
}

// These papers have an explicit CC BY 4.0 grant or an ACL copyright notice
// on the first page of the PDF at https://aclanthology.org/<id>.pdf.
// The Anthology also hosts other publishers, with different licenses.
const checkedPapers = new Set([
  'Q16-1029', 'Q18-1042', 'Q19-1026', '2022.tacl-1.3', '2022.tacl-1.31',
  '2022.tacl-1.73', '2026.tacl-1.71', '2026.tacl-1.94',
  '2020.coling-main.62', '2020.coling-main.447', '2020.coling-main.513', '2020.coling-main.589',
  '2021.nlp4call-1.3', '2023.nlp4call-1.11', '2025.nlp4call-1.1',
  '2023.ccl-1.74', '2023.ccl-3.31', '2024.ccl-3.28', '2024.ccl-3.34', '2024.ccl-3.39',
  '2025.ccl-2.26', '2025.ccl-2.30', '2023.alt-1.1', '2024.clicit-1.124',
  '2021.naacl-main.200', '2021.findings-emnlp.215', '2022.semeval-1.111', '2024.wmt-1.24',
  '2025.ijcnlp-long.82', '2025.ijcnlp-long.120', '2025.ijcnlp-short.17',
  '2025.poleval-main.2', '2025.poleval-main.6', '2025.poleval-main.11',
  '2025.resourceful-1.13', '2025.nbreal-1.1',
]);

/** The caller also checks the year. ACL's post-2015 policy covers ACL materials only.
 * https://aclanthology.org/faq/copyright/ */
export function permitsAclReuse(id: string, html: string): boolean {
  if (checkedPapers.has(id)) return true;
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const publishers = Array.from(
    page.matchAll(/<dt\b[^>]*>\s*Publisher:?\s*<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/gi),
    (m) => m[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
  );
  return publishers.length === 1 && publishers[0] === 'Association for Computational Linguistics';
}

/** Return the title and abstract markup for the caller's common text cleaner. */
export function aclAbstract(html: string): { title: string; abstract: string } | undefined {
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  let title: string | undefined;
  for (const [tag] of page.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    if (attr(tag, 'name') === 'citation_title') {
      title = attr(tag, 'content')?.trim();
      break;
    }
  }
  if (!title) return;

  let start = 0;
  let depth = 0;
  for (const tag of page.matchAll(/<\/?div\b[^>]*>/gi)) {
    if (!depth) {
      if (!attr(tag[0], 'class')?.split(/\s+/).includes('acl-abstract')) continue;
      start = tag.index + tag[0].length;
      depth = 1;
    } else if (!tag[0].startsWith('</')) {
      depth++;
    } else if (--depth === 0) {
      const card = page.slice(start, tag.index).replace(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/gi, '');
      const paragraphs = Array.from(card.matchAll(/<p\b[^>]*>([\s\S]*?)(?:<\/p>|(?=<p\b|<\/div>|$))/gi), (m) => m[1]);
      const abstract = (paragraphs.length ? paragraphs.join(' ') : card.match(/<span\b[^>]*>([\s\S]*)<\/span>/i)?.[1])?.trim();
      if (abstract?.replace(/<[^>]+>/g, '').trim()) return { title, abstract };
      return;
    }
  }
}
