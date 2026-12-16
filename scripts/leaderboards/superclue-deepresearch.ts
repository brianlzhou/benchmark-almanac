// SuperCLUE-DeepResearch ranks entries by 总分 on its 总榜 sheet.
// The importer reads the results workbook published by SuperCLUE.
import { loadWorkbook, workbookBoard } from './agentclue.ts';

// Google and Perplexity both use "Deep Research(Pro)". Joining their detail
// sheets on product alone overwrites each result with the last value read.
export function qualifyPublishers(book: Awaited<ReturnType<typeof loadWorkbook>>) {
  const sheets = ['总榜', '深度检索', '研究分析', '实践应用', '规划咨询'];
  const expected = new Map<string, string>();
  for (const sheet of sheets) {
    const table = book.sheets.get(sheet);
    const start = table?.findIndex(row => row.includes('产品名称')) ?? -1;
    if (!table || start < 0) throw new Error('DeepResearch: missing product column on ' + sheet);
    const model = table[start].indexOf('产品名称');
    const org = table[start].indexOf('机构');
    if (org < 0) throw new Error('DeepResearch: missing publisher column on ' + sheet);
    const seen = new Set<string>();
    for (const row of table.slice(start + 1)) {
      const product = row[model]?.trim();
      if (!product) continue;
      const maker = row[org]?.trim();
      if (!maker || /^(?:[-—/]+|N\/A|暂无)$/i.test(maker)) throw new Error('DeepResearch: missing publisher on ' + sheet);
      if (product === 'Deep Research(Plus)' && maker !== 'OpenAI') throw new Error('DeepResearch: unknown Plus publisher');
      const label = product === 'Deep Research(Pro)' ? product + ' [' + maker + ']' : product;
      row[model] = label;
      if (seen.has(label)) throw new Error('DeepResearch: duplicate product on ' + sheet);
      seen.add(label);
      if (sheet === '总榜') expected.set(label, maker);
      else if (expected.get(label) !== maker) throw new Error('DeepResearch: unknown product or publisher on ' + sheet);
    }
  }
  return book;
}

export const config = {
  benchmark: "superclue-deepresearch",
  url: "https://www.superclueai.com/agent/DeepResearch",
  feed: "https://www.superclueai.com/data/agent_list/DeepResearch/2025%E5%B9%B46%E6%9C%88.xlsx",
  roundFolder: "DeepResearch",
  sheet: "总榜",
  model: "产品名称",
  score: "总分",
  minimum: 9,
  parts: ["深度检索", "研究分析", "实践应用", "规划咨询"],
  settings: ["使用方式"],
  details: [{"sheet": "深度检索", "model": "产品名称", "parts": ["深度检索能力"]}, {"sheet": "研究分析", "model": "产品名称", "parts": ["研究分析能力"]}, {"sheet": "实践应用", "model": "产品名称", "parts": ["实践应用能力"]}, {"sheet": "规划咨询", "model": "产品名称", "parts": ["规划咨询能力"]}],
};

export default workbookBoard(config, async (feed, folder) => qualifyPublishers(await loadWorkbook(feed, folder)));
