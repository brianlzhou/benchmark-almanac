import { openPreprints, reviewedDois } from './abstract-reviews.ts';

export type PaperLocation = { source: 'arxiv' | 'acl' | 'crossref' | 'openreview'; key: string; ref: string; url: string } | { skip: string };

function locate(url: string): PaperLocation {
  const arxiv =
    url.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5}|[a-z-]+(?:\.[a-z]{2})?\/\d{7})/i)?.[1] ??
    url.match(/huggingface\.co\/papers\/(\d{4}\.\d{4,5})/)?.[1] ??
    url.match(/10\.48550\/arxiv\.(\d{4}\.\d{4,5})/i)?.[1];
  if (arxiv) return { source: 'arxiv', key: arxiv, ref: `arXiv:${arxiv}`, url: `https://arxiv.org/abs/${arxiv}` };
  const acl = url.match(/aclanthology\.org\/([\w.-]+?)(?:\.pdf)?\/?$/)?.[1];
  if (acl) {
    // new ids start with the year (2024.emnlp-main.499), old ones carry two digits after the letter (D17-1088)
    const yy = acl.match(/^(\d{4})\./)?.[1] ?? acl.match(/^[A-Z](\d\d)-/)?.[1];
    const year = !yy ? 0 : yy.length === 4 ? Number(yy) : Number(yy) + (Number(yy) > 50 ? 1900 : 2000);
    if (year < 2016) return { skip: 'license does not allow reuse' };
    return { source: 'acl', key: acl, ref: `ACL ${acl}`, url: `https://aclanthology.org/${acl}/` };
  }
  const forum = url.match(/openreview\.net\/(?:forum|pdf)\?id=([\w-]+)/)?.[1];
  if (forum) return { source: 'openreview', key: forum, ref: `OpenReview ${forum}`, url: `https://openreview.net/forum?id=${forum}` };
  const doi =
    url.match(/doi\.org\/(10\.\d{4,9}\/[^\s?#]+)/)?.[1] ??
    url.match(/dl\.acm\.org\/doi\/(?:abs\/|full\/|pdf\/)?(10\.\d{4,9}\/[^\s?#]+)/)?.[1] ??
    url.match(/(?:bio|med)rxiv\.org\/content\/(10\.\d{4,9}\/[\d.]*\d)(?:v\d+)?/)?.[1];
  if (doi) return { source: 'crossref', key: doi, ref: `doi:${doi}`, url: `https://doi.org/${doi}` };
  return { skip: 'host terms do not allow reuse or are unclear' };
}

// Keep the catalog's proceedings URL. The reviewed preprint applies only while that exact paper is linked.
export function paperLocation(id: string, paper: string): { manuscript: string; at: PaperLocation } {
  const doi = reviewedDois[id];
  if (doi && doi[0] === paper) {
    const manuscript = 'https://doi.org/' + doi[1];
    return { manuscript, at: locate(manuscript) };
  }
  const at = locate(paper);
  const preprint = openPreprints[id];
  if (preprint && preprint[0] === ('ref' in at ? at.ref : paper)) {
    const manuscript = 'https://arxiv.org/abs/' + preprint[1];
    return { manuscript, at: locate(manuscript) };
  }
  return { manuscript: paper, at };
}
