// GitHub recommends serial REST requests and a shared pause after a limit.
// https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api
import { setTimeout as sleep } from 'node:timers/promises';

const seconds = (s: string | null) => s !== null && /^\d+$/.test(s) ? Number(s) : undefined;

// A permissions error and a rate limit can both be 403. Never retry an ordinary refusal.
async function pauseFor(res: Response, now: number): Promise<number> {
  const denied = res.status === 403 || res.status === 429;
  const retry = denied ? seconds(res.headers.get('retry-after')) : undefined;
  const exhausted = res.headers.get('x-ratelimit-remaining') === '0';
  const reset = exhausted ? seconds(res.headers.get('x-ratelimit-reset')) : undefined;
  if (retry !== undefined || reset !== undefined)
    return Math.max(1000, (retry ?? 0) * 1000, (reset ?? 0) * 1000 - now);
  if (!denied) return 0;
  if (exhausted || res.status === 429) return 60_000;
  const body = await res.json().catch(() => null) as { message?: string } | null;
  return /secondary rate limit|API rate limit exceeded/i.test(body?.message ?? '') ? 60_000 : 0;
}

export function githubQueue(
  clock = Date.now,
  wait = (ms: number, signal: AbortSignal) => sleep(ms, undefined, { signal }),
) {
  let pending = Promise.resolve();
  let resumeAt = 0;
  let consecutive = 0;
  return (send: () => Promise<Response>, signal: AbortSignal, note?: (message: string) => void) => {
    const result = pending.then(async () => {
      signal.throwIfAborted();
      if (resumeAt > clock()) {
        note?.(`GitHub rate limit until ${new Date(resumeAt).toISOString()}`);
        while (resumeAt > clock()) await wait(Math.min(resumeAt - clock(), 2_147_483_647), signal);
      }
      signal.throwIfAborted();
      const res = await send();
      let pause = await pauseFor(res, clock());
      if (res.ok) consecutive = 0;
      if (pause) {
        const limited = res.status === 403 || res.status === 429;
        if (limited) consecutive++;
        if (consecutive > 1) pause = Math.max(pause, 60_000 * 2 ** Math.min(consecutive - 1, 5));
        resumeAt = clock() + pause;
        if (limited) {
          await res.body?.cancel().catch(() => {});
          throw new Error(`GitHub HTTP ${res.status} rate limit, wait ${Math.ceil(pause / 1000)} s`);
        }
      }
      return res;
    });
    // An aborted or failed reader must release the queue for other readers.
    pending = result.then(() => {}, () => {});
    return result;
  };
}

export const githubRequest = githubQueue();
