// Section 6 of https://voicearena.com/terms asks for written permission.
// The site’s AI citation policy does not clearly cover this catalog’s scheduled imports.
export function pausedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/\.+$/, '');
  // Speko restricts scraping. The terms cover benchmark services.
  // https://speko.com/terms-of-service (checked 2026-12-26)
  if (h === 'speko.com' || h === 'www.speko.com') return true;
  // https://www.llm-jokes-arena.com/terms §3 prohibits automated traffic.
  if (h === 'llm-jokes-arena.com' || h.endsWith('.llm-jokes-arena.com')) return true;
  // Section 4(e) of https://www.hw-bench.com/terms requires prior written permission for automated reads.
  if (h === 'hw-bench.com' || h.endsWith('.hw-bench.com')) return true;
  // Section 5.2(vi) restricts automated downloads from Higgsfield, including the Arena feed.
  // https://higgsfield.ai/terms-of-use-agreement
  if (h === 'higgsfield.ai' || h.endsWith('.higgsfield.ai')) return true;
  // The website terms exclude automated collection. Independently hosted releases remain available.
  // https://daloopa.com/terms-of-use (Other Use Restrictions)
  if (h === 'daloopa.com' || h.endsWith('.daloopa.com')) return true;
  // https://www.dualentry.com/legal/website-terms-of-use (Use Restrictions)
  if (h === 'dualentry.com' || h.endsWith('.dualentry.com')) return true;
  // https://www.bretton.com/legal/terms (User Representations and Prohibited Activities)
  if (h === 'bretton.com' || h.endsWith('.bretton.com')) return true;
  // Raycaster's terms restrict automated access and extraction.
  // https://raycaster.ai/terms-and-conditions (checked 2026-12-17)
  if (h === 'raycaster.ai' || h.endsWith('.raycaster.ai')) return true;
  // Extend restricts extraction from its website. Its separately hosted datasets remain available.
  // https://www.extend.ai/website-terms-of-use §2.2(d) (September 14, 2026)
  if (h === 'extend.ai' || h === 'www.extend.ai') return true;
  // The Endex website excludes scraping. The policy does not cover the product.
  // https://endex.ai/agent-policy (Not Permitted, December 5, 2026)
  if (h === 'endex.ai' || h === 'www.endex.ai') return true;
  // VoxelBench asks for prior contact before automated bulk copying.
  // https://voxelbench.ai/terms (Fair voting and fair use, December 23, 2026)
  if (h === 'voxelbench.ai' || h.endsWith('.voxelbench.ai')) return true;
  // OCR Arena restricts automated collection (https://www.ocrarena.ai/terms §13).
  // Its robots.txt also excludes /api/, including the leaderboard feed.
  if (h === 'ocrarena.ai' || h.endsWith('.ocrarena.ai')) return true;
  // Mana restricts automated collection, including the public RP Bench page.
  // https://mana.land/main/legal/terms (Service Content, November 3, 2026)
  if (h === 'mana.land' || h.endsWith('.mana.land')) return true;
  // Cekura licenses benchmark results under CC BY 4.0. Its service terms
  // separately restrict automated collection (https://www.cekura.ai/terms-of-service, §§3, 7).
  if (h === 'cekura.ai' || h.endsWith('.cekura.ai')) return true;
  // The GenAI dashboards share a host that excludes all crawlers (robots.txt, 2026-12-16).
  if (h === 'miganalytics.nist.gov') return true;
  // Coval's aggregate host excludes all crawlers in /robots.txt (checked 2026-12-26).
  if (h === 'benchmarks-api-6wxgp27p2a-ue.a.run.app') return true;
  // RRC /robots.txt disallows / for our reader (checked 2026-12-15).
  if (h === 'rrc.cvc.uab.es') return true;
  // The TTS readers resolve this one Supabase project from the site’s assets.
  return h === 'voicearena.com' || h.endsWith('.voicearena.com') || h === 'jguiopqbizuxlsehhjlc.supabase.co';
}

// PMC directs automated readers to its data services. The article URL is still
// useful as a citation. https://pmc.ncbi.nlm.nih.gov/about/copyright/
function pmcArticle(url?: string): string | undefined {
  if (!url || !URL.canParse(url)) return;
  const { hostname, pathname } = new URL(url);
  if (hostname.replace(/\.+$/, '') !== 'pmc.ncbi.nlm.nih.gov') return;
  return /^\/articles\/PMC(\d+)\/?$/.exec(pathname)?.[1];
}

function articleService(id: string, feed?: string): boolean {
  return feed === 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC' + id + '/fullTextXML' ||
    feed === 'https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_json/PMC' + id + '/unicode' ||
    feed === 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=' + id + '&retmode=xml' ||
    feed === 'https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:' + id + '&metadataPrefix=pmc';
}

export function pausedURL(url?: string): boolean {
  if (!url || !URL.canParse(url)) return false;
  const { hostname, pathname } = new URL(url);
  // https://plotlightstudios.com/robots.txt excludes the PlotPoints API. Keep the public leaderboard.
  if (hostname.replace(/\.+$/, '') === 'plotlightstudios.com' && /^\/api\/plotpoints(?:\/|$)/.test(pathname)) return true;
  if (hostname.replace(/\.+$/, '') === 'pmc.ncbi.nlm.nih.gov' && /^\/articles(?:\/|$)/.test(pathname)) return true;
  // Both direct CursorBench readers record restrictions on automated extraction.
  // The chart also stands at /evals since Cursor renamed the test CodeBench (December 31, 2026).
  if (/^(?:www\.)?cursor\.com$/.test(hostname.replace(/\.+$/, '')) &&
      /^\/(?:cursorbench|evals|blog\/composer-2)(?:\/|$)/.test(pathname)) return true;
  // See section 3 of https://www.nvidia.com/en-us/about-nvidia/terms-of-service/ for extraction restrictions.
  if (hostname.replace(/\.+$/, '') === 'research.nvidia.com' && /^\/benchmarks\/sol-execbench(?:\/|$)/.test(pathname)) return true;
  // The AI FPL reader records a robots.txt exclusion for the WordPress API.
  if (hostname.replace(/\.+$/, '') === 'www.ai-fpl.com' && pathname.startsWith('/wp-json/')) return true;
  // The public dashboard allows readers. The app excludes /api in robots.txt (2026-12-17).
  if (hostname.replace(/\.+$/, '') === 'app.primeintellect.ai' && pathname.startsWith('/api')) return true;
  // RoboColosseum allows the website but excludes /api/ in robots.txt (checked 2026-12-15).
  if (hostname.replace(/\.+$/, '') === 'robocolosseum.ai' && pathname.startsWith('/api/')) return true;
  // https://compassionbench.com/robots.txt excludes the data API and sample captures.
  if (hostname.replace(/\.+$/, '') === 'compassionbench.com' &&
      (pathname.startsWith('/api/') || pathname.startsWith('/crueltybench/samples/'))) return true;
  // PhAIL publishes its model tables on the web but excludes /api/ in robots.txt.
  if (hostname.replace(/\.+$/, '') === 'phail.ai' && pathname.startsWith('/api/')) return true;
  // The overall index mixes licensed third-party results. Spring Prompt excludes
  // them from its open data. The separate /score and /data/score.json are open.
  // https://springprompt.com/score and https://springprompt.com/data (December 26, 2026).
  if (/^(?:www\.)?springprompt\.com$/.test(hostname.replace(/\.+$/, '')) && /^\/leaderboard\/*$/.test(pathname)) return true;
  return pausedHost(hostname);
}

// These readers also use PMC article pages outside the declared feed. Several
// forecasts share the same article and figure, so a URL pair cannot identify them.
const extraArticleReads = new Set([
  'n2c2-2022-assessment-plan-reasoning',
  'semeval-2015-clinical-text',
  'stepup-gym-attendance-forecasts',
  'uc-merced-land-use-classification',
]);

export function pausedBoard(board?: { benchmark?: string; url?: string; feed?: string }, id = board?.benchmark): boolean {
  if (id && extraArticleReads.has(id)) return true;
  const article = pmcArticle(board?.url);
  if (article && articleService(article, board?.feed)) return false;
  // This reader cites the Cekura board but only reads the independent GitHub release.
  if (board?.url === 'https://benchmarks.cekura.ai/red-team' &&
      board.feed === 'https://raw.githubusercontent.com/cekura-ai/cekura-bench/main/results/red-team/voice-2026-11-27/results.json') return false;
  // MapText 2024 cites the competition page. Its reader only downloads the Zenodo archive.
  if (board?.url === 'https://rrc.cvc.uab.es/?ch=28&com=evaluation' &&
      board.feed === 'https://zenodo.org/records/11549943/files/evaluations.tar.bz2?download=1') return false;
  return pausedURL(board?.url) || pausedURL(board?.feed);
}
