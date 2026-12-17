// Extract the text layer from a maker's PDF. Requires Poppler's pdftotext on PATH.
// PDF bytes stay in memory. This does not run document scripts or use OCR.
import { execFileSync } from 'node:child_process';
import { fetchBytes } from '../util.ts';
export async function pdfText(url: string): Promise<string> {
  return pdfTextFromBytes(await fetchBytes(url));
}

export function pdfTextFromBytes(bytes: ArrayBuffer): string {
  return execFileSync('pdftotext', ['-layout', '-', '-'], {
    input: Buffer.from(bytes), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    // A stalled converter must fail this board and let the sync continue.
    timeout: 60_000, killSignal: 'SIGKILL',
  });
}
