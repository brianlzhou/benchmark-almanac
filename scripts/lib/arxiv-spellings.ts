import { createHash } from 'node:crypto';

// Paper macros can change meaning between revisions. Match the Atom id and the entire cleaned abstract.
// ArabicMMLU and FOCI use ACL renderings with no arXiv revision, so their exact text identifies the edition.
const reviewed: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  '2308.03688v3:16c696fee103386dc28bb1cbe002c487edc095ab5d76af5d62676008fc5cf6dc': { '\\num': '29' },
  '2308.09126v1:9c206c233db983b2b3cdf22272ccee76a1669cdb5f9cc868c13b2f4c1137d1bd': { '\\name': 'EgoSchema' },
  '2309.10661v2:5fadb12aca79ac6e180702fd37632e7ecce7d9549ab53061ae1e3bc1bf491689': { '\\datasetname': 'NusaWrites' },
  '2402.12840:76e28872aaa9f1b764d47bb038675fce05c534c07b4c97a3691c0066d2689f66': { '\\datasetname': 'ArabicMMLU' },
  '2310.15075v1:ab54eb370ef2af1c1606a9d7e344a2faf7068d0c36a0e7a94be27a385d49db90': { '\\tableqakit': 'TableQAKit' },
  '2404.05955v1:e11b22e95213be9fa8cdaaacf57b64602c9c384d9570c5215cb8f67e82d9cfa3': { '\\bench': 'VisualWebBench' },
  '2405.02861v1:ff9f2efbb1155dd3a3a40fa07f6fa8c89cd9b5d905e882ba453964433bac28c9': { '\\ourbenchmark': 'LexBench' },
  '2406.01940v2:fc1938ac51c69cff29b693c2c0772696d4dd4f146eafe604651479bd349093db': { '\\name': 'FormL4' },
  '2406.14496:3bca4ded3b862f794395d270a49fe0be615211488cff1b2fa8dc8af541691f71': { 'FOCI\\xspace': 'FOCI' },
  '2407.09887v4:8b9c48c83c1f5831a9424dc0d5554450b87b4388392af417731240c56596d790': { '\\ReSocratic': 'ReSocratic' },
  '2409.07641v1:4ae6e6f98775b567b6eb0b328785ec9c0ff7f67f467aa9a27b092630d150dabe': { '\\DataName': 'SimulBench' },
  '2411.05049v3:90cb218344c58b02f1d4e273a1ac1e2c25a434a78abda2fd8e178786bb952baa': { '\\proverbeval': 'ProverbEval' },
  '2412.11990v1:e86fde0ce5a88ef4034999e0d1cafe067c15e9fb6dd191d8f3b73766b5fc58c9': { '\\ourmethod': 'Qwen2.5-Coder-Instruct-C' },
  '2501.18362v3:c9969ced3081702e788924e179bdd3337e9c010f781d263d04a79ad0e7793e54': { '\\benchmark': 'MedXpertQA' },
  '2502.19178v2:3d28a2c3eeb5da6ceeea57d503f32ad2a305662f6b9b336a68d00c09437ebb44': { '\\name': 'UQABench' },
  '2502.20490v5:d0e050214f30e24fa12218140644765ea7eafb054ebc3420753e7c2e04c166b5': { '\\|ε\\|': '‖ε‖' },
  '2504.00255v2:12625a9deca266f239b0259c3e599f7b34f6e7124b0378995d53c28e461df93b': { '\\ModelName': 'Sci-Reproducer' },
  '2505.20662v4:d13118f0b74c9f0559d08aa8e7ca589a80da8ed6b3fa6e25fd1f2a0d918fea20': { '\\ours': 'AutoReproduce', '\\ourbench': 'ReproduceBench' },
  // Version 2 omits the name RepoLaunch.
  '2505.23419v1:c97a3ff5ad4889d935d1b1365d7b68bff30bec9d8465a04c63ea27a6e11acae2': { '\\method': 'RepoLaunch' },
  '2506.02404v3:a1b76bacef614b56dff9b134fb397e042d3da9c548ee0e8c0863d3dd555f2516': { '\\((i)\\)': '(i)', '\\((ii)\\)': '(ii)', '\\((iii)\\)': '(iii)' },
  '2508.09210v2:9c45203ce34cf08edc031eb5d7bf8ac79a7b43a643a421f6154d12b0b7a8ceed': { '\\ding182': '❶', '\\ding183': '❷' },
  '2509.05215v3:6cbb092d3b6104fd2c9aa9180c94dd36db45754f3e0c12d242395474c696104f': { '\\benchmark': 'BEDTime' },
  '2511.13259v1:42fd88d18b5368314a5973ec94ecf1be9bf92a902c1d409415660dd5ea5d128e': { '\\textcolormagentahttps': 'https' },
  '2512.00997v2:69086082350d6383463c9d87662fc1812856d1c6d86dfc2dcb16b5cc47448f2b': { '\\benchmark': 'IndiMathBench' },
  '2512.17920v1:7d8524be0c1ba66474a73da9e83fb971e7c98d331fd776d59c6efd282e5a1f75': { '\\kappa=0.90': 'κ=0.90' },
  '2601.04745v2:ae9350bf262abeebaf89f332993cb2258adba63fe87b3afd83101f9143f44177': { '\\BenchName': 'KnowMe-Bench' },
  '2601.13770v1:07c51a61e62f567e7f43febc97fb85c7b5aecb93d79de22c237e8ed3eeb3f51e': { 'Q\\&A': 'Q&A' },
  '2602.01075v2:79aeed0ebdcc76feeea3ef1b40f7801a1aa64d282ab2758a22ab54cc6a3a7ddc': { '\\cb': 'ConvexBench' },
  '2602.13543v1:380b87055cdd9167a2ffcd121dc2ca848fe2c3c6ede34365007ef8c23177e7fb': { '\\bench': 'LiveNewsBench' },
  '2602.23649v1:79c33f1037b5948c762b5933c2d992cb3265f1c7281030693526111a9d20169c': { '\\method': 'AudioCapBench' },
  '2604.23781v2:8942bb111497519bb8cb65dae4b6156861b4fa0e03cd0469188c264676dfffdc': { '\\bench': 'ClawMark' },
  '2605.02834v2:44169a755e74575acdef0c94d352b33cef590c2aff9f0da000fedef02e4e1ac7': { 'kin\\1,2,3': 'k∈{1,2,3}' },
  '2605.14537v1:3094d0cceac27e38080ad380d938982bfd775b3ec19d337356145ec272f0e963': { '\\textscCattle Trade': 'Cattle Trade' },
  '2605.28218v1:07287015f16fb75dbb2a944b43d12c8a62b03a3618b06e0214047b3bb43918e9': { '\\bench': 'IFMTBench' },
  '2605.30000v2:7ffdcf886d67ea9691ebde5ca08bc85e7a8460043bc9e3f09fe0e29f30f17c23': { '\\dataname': 'Cookie-Bench', '\\framename': 'Cookie' },
  '2606.15152v1:6e8b7560186425cad7848601f9455a558eecb6c32aec6521ae2738b887023d57': { '\\textsc\\benchmarkname': 'AgentViSS' },
  '2607.24241v2:b7d0d51d9917cb8dfad11d96321ec085d8850bd8a8016d688a96e059bf173d2f': { '\\rho': 'ρ' },
  '2608.09374v1:94abb82737c25c605107f1f6fd449dd327c7febf6b087fe9be16f1d7e076fcb0': { '\\benchmark': 'CircuitReason-1k' },
  // VoiceCodeBench can reach this step with literal commands or with rho already decoded.
  '2608.28916v2:004da5e00c62c5cb89a7ae750f42332d5d3769ae593b2f5262bb2598a6deb278': { 'ρ=-0.28': 'ρ=−0.28', 'ρ=-0.22': 'ρ=−0.22' },
  '2608.28916v2:88fd0086d3fc8486c344b334a74cab31d1ce2c1c4d126e86f9ceaa017f6a8f79': { '$\\rho=-0.28$': 'ρ=−0.28', '$\\rho=-0.22$': 'ρ=−0.22' },
  '2609.20819v2:26690a7c688ffa9db5dbfb73652adbda2b84bd6be74b8aebfb0922aa2d460e65': { '360\\deg': '360°' },
  '2610.12341v1:23d34e54ac7f7a1780061484df99579f463fa4d9424aa3f87d1b056a86d2759c': { '\\valcompletedmodels': '7' },
  '2610.41704v1:a23dd8bddda553206e7036bdb47e7294c679088a8e7c96897f0779ad1a1c2e5d': { '\\Benchmark': 'GraphNIAH' },
  '2611.13001v1:ca9abebd6bac349056d8e9d2dc33f91e6ad698c9a3c06bd94f9e018b3f6b3979': { '\\ours': 'OTBench' },
  '2611.13213v2:f746c47404282180d002667db8bfc096b459032c1489cd7974a7290121fb06a1': { '\\bench': 'NEST', '\\totalvids': '1,208' },
  '2611.20447v1:30935ea6b4fb95c16daf6f650713bdd0fb792a24289b71a65e4b1e86dfaf52e8': { 'v in \\1,2,4,8,16,32,64,128': 'v∈{1,2,4,8,16,32,64,128},' },
  '2611.24408v1:9c4a8b444660e6eef38865bab0555353dde77c4521779b3559aa669d76e7f49a': { '\\nvideos': '54,600', '\\nmodels': 'fifteen' },
  '2612.05657v1:57cdda3eb65a103f9956468dee5faffd01d350ffb51d7c9fe97b5649a2b7e6bd': { '$harness$': 'harness' },
  '2612.19738v1:58e9c5ac7f610445e79d091c227ed5d06d2552b9972310adbd7e80919baf505e': { '\\textbf\\benchmark': 'CAESR-Bench' },
};

export function renderArxivAbstract(atomId: string, text: string): string {
  const paper = atomId.match(/^(\d{4}\.\d{4,5})(?:v[1-9]\d*)?$/)?.[1];
  if (!paper) return text;
  const hash = createHash('sha256').update(text).digest('hex');
  const rule = reviewed[atomId + ':' + hash] ?? reviewed[paper + ':' + hash];
  if (!rule) return text;
  for (const [token, spelling] of Object.entries(rule)) text = text.replaceAll(token, spelling);
  return text;
}
