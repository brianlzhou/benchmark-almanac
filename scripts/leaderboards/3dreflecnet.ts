// 3DReflecNet. Supplement Tables 6 and 3, pp. 5 and 3, with main Table 5, p. 7.
// Section 5 and the supplement distinguish real captures and synthetic objects. Table 6 covers the real-world set.
// Read the five synthetic Chamfer distances from main Table 5. The image matching table shares the same lines.
// The supplemental material gives four additional measurements by material. Each group starts with 2DGS.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://openaccess.thecvf.com/content/CVPR2026/supplemental/Liang_3DReflecNet_A_Large-Scale_CVPR_2026_supplemental.pdf";
const main = "https://openaccess.thecvf.com/content/CVPR2026/papers/Liang_3DReflecNet_A_Large-Scale_Dataset_for_3D_Reconstruction_of_Reflective_Transparent_CVPR_2026_paper.pdf";
const id = "3dreflecnet";

export function parsePaper(text: string, mainText: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[], source = pages) {
    const lines = (source[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const article = mainText.split('\f');
  const article7 = table(7, ["Table 5. Benchmark Surface Reconstruction Performance", "3DReflecNet dataset across material categories, measured by", "Chamfer Distance ↓.", "Method Diffuse Transparent Metallic", "Textured Low-Texture"], article);
  const p5 = table(5, ["Table 6. Surface Reconstruction performance on the real-world", "dataset. Metric: Chamfer Distance (↓). Lower is better.", "Method Real-World Dataset"]);
  const p3 = table(3, ["Table 3. Detailed quantitative comparison of surface reconstruction methods", "‘NGP’ refers to Instant-NGP", "Diffuse Transparent Metallic Glossy-Textured Glossy-Low-Texture", "Metric 2DGS NGP Neus2 PGSR 2DGS NGP Neus2 PGSR 2DGS NGP Neus2 PGSR 2DGS NGP Neus2 PGSR 2DGS NGP Neus2 PGSR"]);
  const materials = ['diffuse', 'transparent', 'metallic', 'glossyTextured', 'glossyLowTexture'];
  const order = ['2DGS', 'Instant-NGP', 'Neus2', 'PGSR'];
  const scores = new Map<string, number[]>();
  for (const line of article7) {
    const m = line.match(/(?:^| )(Instant-NGP|Neus2|2DGS|PGSR) \[\d+\] ((?:\d+\.\d+ ){4}\d+\.\d+)$/);
    if (m) scores.set(m[1], m[2].split(' ').map(Number));
  }
  const detail = new Map<string, number[]>();
  for (const line of p3) {
    const m = line.match(/^(Hausdorff|PSNR|SSIM|LPIPS) ([↓↑]) ((?:\d+\.\d+ ){19}\d+\.\d+)$/);
    if (!m) continue;
    if (m[2] !== (['PSNR', 'SSIM'].includes(m[1]) ? '↑' : '↓')) throw new Error('Unexpected metric direction');
    detail.set(m[1], m[3].split(' ').map(Number));
  }
  if (scores.size !== 4 || detail.size !== 4) throw new Error('Missing synthetic 3DReflecNet results');
  const rows: LeaderboardRow[] = [];
  for (const line of p5) {
    const m = line.match(/^(Instant-NGP|Neus2|2DGS|PGSR) \[\d+\] (\d+\.\d+)(?: |$)/);
    if (!m) continue;
    const model = m[1], synthetic = scores.get(model);
    if (!synthetic) throw new Error('Unmatched 3DReflecNet method');
    const metrics: Record<string, number> = {};
    materials.forEach((key, i) => {
      metrics[key] = synthetic[i];
      for (const [name, values] of detail) metrics[key + name] = values[4 * i + order.indexOf(model)];
    });
    rows.push({ model, score: Number(m[2]), metrics });
  }
  if (rows.length !== 4) throw new Error(`${id}: expected 4 model rows`);
  return checked(rows, 4);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=5',
  feed: pdf,
  terms: "Public results from the authors' paper, Supplement Tables 6 and 3, pp. 5 and 3, with main Table 5, p. 7. See the source for terms and attribution. https://openaccess.thecvf.com/content/CVPR2026/html/Liang_3DReflecNet_A_Large-Scale_Dataset_for_3D_Reconstruction_of_Reflective_Transparent_CVPR_2026_paper.html",
  headline: "Chamfer distance on the real-world 3DReflecNet reconstruction set. Lower is better. The authors report the synthetic results separately by material.",
  parts: {
    diffuse: { name: "Diffuse Chamfer distance", unit: "score", better: "lower", group: "Synthetic Chamfer distance" },
    diffuseHausdorff: { name: "Diffuse Hausdorff", unit: "score", better: "lower", group: "Synthetic Hausdorff" },
    diffusePSNR: { name: "Diffuse PSNR", unit: "score", better: "higher", group: "Synthetic PSNR" },
    diffuseSSIM: { name: "Diffuse SSIM", unit: "score", better: "higher", group: "Synthetic SSIM" },
    diffuseLPIPS: { name: "Diffuse LPIPS", unit: "score", better: "lower", group: "Synthetic LPIPS" },
    transparent: { name: "Transparent Chamfer distance", unit: "score", better: "lower", group: "Synthetic Chamfer distance" },
    transparentHausdorff: { name: "Transparent Hausdorff", unit: "score", better: "lower", group: "Synthetic Hausdorff" },
    transparentPSNR: { name: "Transparent PSNR", unit: "score", better: "higher", group: "Synthetic PSNR" },
    transparentSSIM: { name: "Transparent SSIM", unit: "score", better: "higher", group: "Synthetic SSIM" },
    transparentLPIPS: { name: "Transparent LPIPS", unit: "score", better: "lower", group: "Synthetic LPIPS" },
    metallic: { name: "Metallic Chamfer distance", unit: "score", better: "lower", group: "Synthetic Chamfer distance" },
    metallicHausdorff: { name: "Metallic Hausdorff", unit: "score", better: "lower", group: "Synthetic Hausdorff" },
    metallicPSNR: { name: "Metallic PSNR", unit: "score", better: "higher", group: "Synthetic PSNR" },
    metallicSSIM: { name: "Metallic SSIM", unit: "score", better: "higher", group: "Synthetic SSIM" },
    metallicLPIPS: { name: "Metallic LPIPS", unit: "score", better: "lower", group: "Synthetic LPIPS" },
    glossyTextured: { name: "Glossy-textured Chamfer distance", unit: "score", better: "lower", group: "Synthetic Chamfer distance" },
    glossyTexturedHausdorff: { name: "Glossy-textured Hausdorff", unit: "score", better: "lower", group: "Synthetic Hausdorff" },
    glossyTexturedPSNR: { name: "Glossy-textured PSNR", unit: "score", better: "higher", group: "Synthetic PSNR" },
    glossyTexturedSSIM: { name: "Glossy-textured SSIM", unit: "score", better: "higher", group: "Synthetic SSIM" },
    glossyTexturedLPIPS: { name: "Glossy-textured LPIPS", unit: "score", better: "lower", group: "Synthetic LPIPS" },
    glossyLowTexture: { name: "Glossy low-texture Chamfer distance", unit: "score", better: "lower", group: "Synthetic Chamfer distance" },
    glossyLowTextureHausdorff: { name: "Glossy low-texture Hausdorff", unit: "score", better: "lower", group: "Synthetic Hausdorff" },
    glossyLowTexturePSNR: { name: "Glossy low-texture PSNR", unit: "score", better: "higher", group: "Synthetic PSNR" },
    glossyLowTextureSSIM: { name: "Glossy low-texture SSIM", unit: "score", better: "higher", group: "Synthetic SSIM" },
    glossyLowTextureLPIPS: { name: "Glossy low-texture LPIPS", unit: "score", better: "lower", group: "Synthetic LPIPS" },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf), await pdfText(main));
  },
} satisfies Leaderboard;
