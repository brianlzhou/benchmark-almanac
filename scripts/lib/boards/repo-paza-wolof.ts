// PazaBench is a second evaluator of the ALFFA 2,000-utterance Wolof test.
// The default tables pool different Wolof corpora and model families. Ask
// for one language, one dataset and individual models, then join by full ID.
import type { BoardSource, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson, fetchText } from '../util.ts';

const call = 'https://microsoft-paza-bench.hf.space/gradio_api/call/';
const chart = call + 'update_correlation_with_telemetry';
export const pazaWolofSource: BoardSource = {
  name: 'Microsoft PazaBench',
  url: 'https://huggingface.co/spaces/microsoft/paza-bench',
  feed: call + 'update_metric_dataframes_with_telemetry',
  terms: 'Microsoft Research Africa publishes PazaBench content under CC BY-SA 4.0. The public Space exposes the filtered tables and chart.',
};

// These are the dashboard's two read-only filters. No inference or submission.
async function filtered<T>(endpoint: string, data: unknown[]): Promise<T> {
  const event = await fetchJson<{ event_id: string }>(endpoint, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data }),
  });
  if (typeof event.event_id !== 'string' || !/^[\da-f-]{32,36}$/i.test(event.event_id)) throw new Error('Missing PazaBench event');
  await new Promise(resolve => setTimeout(resolve, 1000));
  const stream = await fetchText(endpoint + '/' + event.event_id);
  const result = stream.match(/^event: complete\r?\ndata: ([^\r\n]+)/m);
  if (!result) throw new Error('Incomplete PazaBench result');
  return JSON.parse(result[1]) as T;
}

type Frame = { headers: string[]; data: unknown[][] };
function wolof(frame: Frame) {
  const { headers, data } = frame;
  const row = data[0];
  if (data.length !== 1 || row.length !== headers.length || headers[1] !== 'Language' || row[1] !== 'Wolof')
    throw new Error('Unexpected PazaBench language or dimensions');
  const cells = new Map<string, number>();
  for (let i = 2; i < headers.length; i++) {
    const value = row[i], id = headers[i];
    if (typeof id !== 'string' || !id.trim() || cells.has(id) || typeof value !== 'number' || !Number.isFinite(value) || value < 0)
      throw new Error('Invalid PazaBench table column');
    cells.set(id, value);
  }
  return cells;
}

// The chart publishes individual WER and CER fractions to four decimal places.
// Its Plotly coordinates use little-endian doubles. Do not read chart pixels.
type Vector = { dtype: string; bdata: string };
type Trace = { name: string; mode: string; customdata: [string, string, string, number][]; x: Vector; y: Vector };
type Axis = { title: { text: string } };
type Plot = { layout: { xaxis: Axis; yaxis: Axis }; data: Trace[] };
function vector(v: Vector, size: number): number[] {
  if (v.dtype !== 'f8' || !/^[A-Za-z0-9+/]+={0,2}$/.test(v.bdata)) throw new Error('PazaBench coordinate type changed');
  const bytes = Buffer.from(v.bdata, 'base64');
  if (bytes.byteLength !== size * 8) throw new Error('PazaBench coordinate count changed');
  return Array.from({ length: size }, (_, i) => bytes.readDoubleLE(8 * i));
}
function rate(v: number): number {
  if (!Number.isFinite(v) || v < 0 || Number(v.toFixed(4)) !== v) throw new Error('PazaBench rate precision changed');
  return Math.round(v * 10000) / 100;
}
export async function pazaWolofRows(): Promise<LeaderboardRow[]> {
  const frames = await filtered<Frame[]>(pazaWolofSource.feed,
    [[], ['Wolof'], ['ALFFA (Amharic, Swahili, Wolof)'], 'Individual models', [], 'All']);
  if (frames.length !== 3) throw new Error('PazaBench metric columns changed');
  const [cer, wer, rtfx] = frames.map(wolof);
  if (wer.size < 70 || cer.size !== wer.size || rtfx.size !== wer.size) throw new Error('Incomplete PazaBench model tables');
  const plots = await filtered<{ type: string; plot: string }[]>(chart, [['Wolof'], 0]);
  if (plots.length !== 1 || plots[0].type !== 'plotly') throw new Error('PazaBench chart missing');
  const plot = JSON.parse(plots[0].plot) as Plot;
  if (plot.layout.xaxis.title.text !== 'WER (fraction)' || plot.layout.yaxis.title.text !== 'CER (fraction)')
    throw new Error('PazaBench axis units changed');
  const points = new Map<string, { wer: number; cer: number; samples: number }>();
  // The plot removes only high-WER outliers after the language filter.
  // The highest visible Wolof rate is a lower bound on the chart cutoff.
  // Never use a fixed WER ceiling or silently lose a plotted model.
  let maxVisible = 0;
  for (const trace of plot.data) {
    if (trace.name === 'Trend' && trace.mode === 'lines') continue;
    if (trace.mode !== 'markers' || !trace.customdata?.length) throw new Error('PazaBench points missing');
    const x = vector(trace.x, trace.customdata.length), y = vector(trace.y, trace.customdata.length);
    for (const [i, [language, model, corpus, samples]] of trace.customdata.entries()) {
      if (language !== 'Wolof') throw new Error('PazaBench language changed');
      if (!Number.isFinite(x[i]) || x[i] < 0) throw new Error('Invalid PazaBench coordinate');
      maxVisible = Math.max(maxVisible, x[i]);
      if (corpus !== 'ALFFA') continue;
      if (samples !== 2000 || points.has(model) || !wer.has(model)) throw new Error('Unexpected ALFFA test population');
      points.set(model, { wer: x[i], cer: y[i], samples });
    }
  }
  if (points.size < 65) throw new Error('Incomplete PazaBench chart');
  return [...wer].map(([model, w]) => {
    const c = cer.get(model), speed = rtfx.get(model), point = points.get(model);
    if (c == null || !speed) throw new Error('Missing PazaBench measure for ' + model);
    if (point && (Math.abs(point.wer - w) > 0.005001 || Math.abs(point.cer - c) > 0.005001))
      throw new Error('PazaBench chart and table disagree for ' + model);
    if (!point && w - 0.005 <= maxVisible) throw new Error('Missing PazaBench point for ' + model);
    // Insertion errors can take a valid error rate above 100%. The highest
    // rates occur only in the filtered tables. Retain their printed precision.
    return { model, source: 'paza', score: rate(point?.wer ?? w),
      metrics: { cer: rate(point?.cer ?? c), rtfx: speed, ...(point ? { samples: point.samples } : {}) } };
  });
}
