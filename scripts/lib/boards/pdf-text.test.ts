import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import test from 'node:test';
import { pdfText } from './pdf-text.ts';

test('PDF extraction bounds the converter and propagates a timeout to the board', async (t) => {
  const timeout = Object.assign(new Error('pdftotext timed out'), { code: 'ETIMEDOUT' });
  const converter = t.mock.method(childProcess, 'execFileSync', () => { throw timeout; });
  syncBuiltinESMExports();
  try {
    await assert.rejects(pdfText('data:application/pdf,%25PDF-1.7'), (error) => error === timeout);
    assert.equal(converter.mock.callCount(), 1);
    const [program, args, options] = converter.mock.calls[0].arguments;
    assert.equal(program, 'pdftotext');
    assert.deepEqual(args, ['-layout', '-', '-']);
    assert.ok(options?.input);
    assert.equal(options.input.toString(), '%PDF-1.7');
    assert.equal(options.timeout, 60_000);
    assert.equal(options.killSignal, 'SIGKILL');
  } finally {
    converter.mock.restore();
    syncBuiltinESMExports();
  }
});
