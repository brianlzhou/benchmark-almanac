// Every find we left out, for the search and "Show all" on /left-out/: [name, url, reason, date, kind] per find.
import type { APIRoute } from 'astro';
import { leftOut } from '../lib/left-out.ts';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(leftOut().map((r) => [r.name, r.url, r.reason, r.date, r.kind])), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
