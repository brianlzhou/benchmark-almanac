import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Each setting changes the retrieval pipeline over the same finance QA evaluation.

const board: Leaderboard = {
  "benchmark": "finance-rag-snowflake",
  "url": "https://www.snowflake.com/en/blog/engineering/impact-retrieval-chunking-finance-rag/",
  "feed": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true",
  "static": "paper",
  "terms": "Public aggregate chart labels from the original publisher. Attribution and publisher terms apply.",
  "headline": "Snowflake reports model-judged answer accuracy on SEC filings for each generator and retrieval setting. The figures use the same evaluation and vary the retrieval pipeline.",
  async fetch(): Promise<LeaderboardRow[]> {
    const rows: LeaderboardRow[] = [];
    // Figure 3. Repeated controls appear once.
    rows.push(...await chartRows("https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true", "dbeefe74a1e040da94532ec1f5d0f7c3e81f1b6947f630e0079ab7d55afd335e", [
      {
        "model": "Llama 3.3 70B",
        "setting": "No retrieval",
        "score": 5.1,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "No retrieval",
        "score": 10.4,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 1,800, no added context",
        "score": 41.9,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 1,800, no added context",
        "score": 47.6,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, no added context",
        "score": 50.7,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, no added context",
        "score": 58.1,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, document context",
        "score": 72.7,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, document context",
        "score": 74.9,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 50, Markdown 1,800, document context",
        "score": 71.2,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 50, Markdown 1,800, document context",
        "score": 77.9,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, per-chunk context",
        "score": 66.9,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 50, Recursive 1,800, per-chunk context",
        "score": 74.5,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--f3ce9c03-1ce7-489b-81ff-602e9cb99117/financeragfig3.png?quality=85&preferwebp=true"
      }
    ]));
    // Figure 4. Repeated controls appear once.
    rows.push(...await chartRows("https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true", "466a43d2b46a7c1e99dc6e4bd6a41fa43d84bf940641a89e862cc156ddb19b71", [
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 14,400, no added context",
        "score": 39.1,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 14,400, no added context",
        "score": 55.2,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 1,800, document context",
        "score": 65.8,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 1,800, document context",
        "score": 67.5,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 14,400, document context",
        "score": 52.0,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Recursive 14,400, document context",
        "score": 61.4,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--57e5dd85-837d-4699-9603-ded74179bd4c/financeragfig4.png?quality=85&preferwebp=true"
      }
    ]));
    // Figure 5. Repeated controls appear once.
    rows.push(...await chartRows("https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true", "8161bdff0dcf4d3ac404d58b83f9c009f343c31de65068f5a4324808d448606b", [
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Semantic (90-percentile), no added context",
        "score": 43.3,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Semantic (90-percentile), no added context",
        "score": 50.5,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Semantic (90-percentile), document context",
        "score": 60.9,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Semantic (90-percentile), document context",
        "score": 64.8,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Markdown 1,800, no added context",
        "score": 49.7,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Markdown 1,800, no added context",
        "score": 56,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Llama 3.3 70B",
        "setting": "Arctic-Embed 2.0 M, top 10, Markdown 1,800, document context",
        "score": 69.3,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      },
      {
        "model": "Claude 3.5 Sonnet (snapshot unspecified)",
        "setting": "Arctic-Embed 2.0 M, top 10, Markdown 1,800, document context",
        "score": 69.6,
        "link": "https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--47d60cf2-2ac3-4660-8dbf-b9b8f72c8cc4/financeragfig5.png?quality=85&preferwebp=true"
      }
    ]));
    return rows;
  },
};
export default board;
