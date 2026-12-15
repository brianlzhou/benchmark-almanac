// Public LFW verification accuracies published by model developers. Keep
// the training data and exact weight variant. Other tests (including CALFW
// and CPLFW) have separate pairs, so they aren't measures of this test.
import type { BoardSource, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

function repo(name:string, path:string, dir=''): BoardSource {
  return {name, url:'https://github.com/' + path + (dir ? '/tree/master/' + dir : ''),
    feed:'https://raw.githubusercontent.com/' + path + '/master/' + (dir ? dir + '/' : '') + 'README.md',
    terms:name + ' publishes LFW verification accuracy for its released models in the public README.'};
}
const main = repo('InsightFace','deepinsight/insightface','model_zoo');
const sources = {
  facenet:repo('FaceNet','davidsandberg/facenet'),
  evolve:repo('face.evoLVe','ZhaoJ9014/face.evoLVe.PyTorch'),
  pytorch:repo('TreB1eN','TreB1eN/InsightFace_Pytorch'),
  ada:repo('AdaFace','mk-minchul/AdaFace'),
  tface:repo('Tencent TFace','Tencent/TFace','recognition'),
  arc:repo('foamliu','foamliu/InsightFace-PyTorch'),
  dense:repo('dlib models','davisking/dlib-models'),
  tf:repo('Insight Face in TensorFlow','auroua/InsightFace_TF'),
};
function percent(raw:string) {
  if (!/^\d{2}\.\d{1,4}%?$/.test(raw)) throw new Error('Expected LFW percentage');
  return Number(raw.replace('%',''));
}
function frac(raw:string) {
  if (!/^0\.\d{4,6}$/.test(raw)) throw new Error('Expected fractional LFW accuracy');
  return Number(raw + 'e2');
}
function table(doc:string, header:string, size:number) {
  const all = markdownTables(doc).filter(t => t[0].join('|').startsWith(header) && t.length === size+1);
  if (all.length !== 1) throw new Error('Review LFW table ' + header);
  return all[0].slice(1);
}
const dlib = 'https://raw.githubusercontent.com/davisking/dlib/master/examples/dnn_face_recognition_ex.cpp';
const board: Leaderboard = {
  benchmark:'labeled-faces-in-the-wild',feed:main.feed,url:main.url,host:main.name,terms:main.terms,
  sources:{...sources,dlib:{name:'dlib',feed:dlib,
    url:'https://github.com/davisking/dlib/blob/master/examples/dnn_face_recognition_ex.cpp#L182-L190',
    terms:'The dlib developer reports both verification results in the public example source.'}},
  headline:'LFW pair verification accuracy reported by each project. The settings identify training sets, checkpoints and software variants. Training and preprocessing differ across projects.',
  stats:{
    spread:{name:'Reported ±',unit:'%',note:'FaceNet reports this spread in percentage points.'},
    packSize:{name:'Model pack size (MB)',unit:'count',note:'Published size including detection and alignment models.'},
    modelSize:{name:'Model size (MB)',unit:'count',note:'Published size of the recognition model.'},
    x86:{name:'x86 latency',unit:'ms',better:'lower',note:'TFace backbone on Intel Xeon Platinum 8255C at 2.50 GHz with OpenVINO.'},
    arm:{name:'ARM latency',unit:'ms',better:'lower',note:'TFace backbone on Kirin 980 with TNN.'},
    flops:{name:'FLOPs',unit:'millions'},
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const zoo = await fetchText(main.feed);
    const packs = table(zoo,'Name|Detection Model|Recognition Model|Alignment|Attributes|Model-Size',5);
    const mobile = table(zoo,'Dataset|MR-ALL|African|Caucasian|South Asian|East Asian|LFW',1)[0];
    for (const r of table(zoo,'Name|MR-ALL|African|Caucasian|South Asian|East Asian|LFW',2)) {
      const data = packs.find(p => p[0] === r[0]);
      if (!data || !/^\d+MB$/.test(data[5])) throw new Error('Review LFW model packs');
      const metrics:Record<string,number> = {packSize:parseInt(data[5])};
      if (r[0] === 'buffalo_s') {
        // The MobileFaceNet table repeats this model with the same training
        // data and test results. Keep the pack and recognition sizes together.
        if (data[2] !== 'MBF@' + mobile[0] || r.slice(6,10).join('|') !== mobile.slice(6,10).join('|') ||
            !zoo.includes('450M FLOPs') || !zoo.includes('13MB')) throw new Error('Review LFW MobileFaceNet results');
        metrics.flops = 450;
        metrics.modelSize = 13;
      }
      rows.push({model:r[0],setting:data.slice(1,4).join(', '),score:percent(r[6]),metrics});
    }
    for (const [backbone,dataset,method,v] of table(zoo,'Backbone|Dataset|Method|LFW|',4)) {
      rows.push({model:method + ' ' + backbone,setting:dataset,score:percent(v)});
    }
    if (!zoo.includes('IResNet-50 and different training datasets')) throw new Error('Review InsightFace backbone');
    for (const r of table(zoo,'Dataset|MR-ALL|African|Caucasian|South Asian|East Asian|LFW',18)) {
      if (!/^Average(?:_pfc)?$/.test(r[0])) rows.push({model:'InsightFace IResNet-50',setting:r[0],score:percent(r[6])});
    }
    const face = await fetchText(sources.facenet.feed);
    const acc = face.match(/accuracy on LFW for the model \[([\d-]+)\]\([^)]+\) is (0\.\d+)\+-(0\.\d+)/);
    if (!acc || !face.includes('softmax loss')) throw new Error('Review FaceNet model results');
    for (const [weight,v,data,arch] of table(face,'Model name|LFW accuracy|Training dataset|Architecture',2)) {
      const row: LeaderboardRow = {model:'FaceNet ' + arch,source:'facenet',setting:[weight,data,'softmax'].join(', '),score:frac(v)};
      if (weight === acc[1] && row.score === frac(acc[2])) row.metrics = {spread:frac(acc[3])};
      rows.push(row);
    }
    if (!rows.some(r => r.metrics?.spread)) throw new Error('Inconsistent FaceNet uncertainty');
    const evo = await fetchText(sources.evolve.feed);
    for (const part of evo.split('### Model Zoo')[1]?.split(/\n\* Model\s*\n/) ?? []) {
      if (!part.includes('CFP_FF') || !part.includes('LFW')) continue;
      const [arch,head,loss,data] = table(part,'Backbone|Head|Loss|Training Data|',1)[0];
      const score = table(part,'LFW|CFP_FF|CFP_FP|',1)[0][0];
      const batch = part.match(/BATCH_SIZE: (\d+).*Initial LR: ([\d.]+).*NUM_EPOCH: (\d+)/);
      if (!batch) throw new Error('Review face.evoLVe training settings');
      rows.push({model:'face.evoLVe ' + arch,source:'evolve',score:percent(score),
        setting:[head,loss,data,'batch ' + batch[1],'initial LR ' + batch[2],batch[3] + ' epochs'].join(', ')});
    }
    // The percent header in this README contains fractional values. Its
    // verifacation.py:100 and Learner.py:121 return mean correct / pairs.
    const pt = await fetchText(sources.pytorch.feed);
    for (const arch of ['IR-SE50','Mobilefacenet']) {
      const part = pt.split('[' + arch + ' @ BaiduNet')[1]?.split('BaiduNet')[0] ?? '';
      const data = markdownTables(part).find(t => t[0][0] === 'LFW(%)');
      if (!data || data.length !== 2) throw new Error('Review InsightFace PyTorch results');
      rows.push({model:'InsightFace PyTorch ' + arch,source:'pytorch',score:frac(data[1][0])});
    }
    for (const [arch,data,method,v] of table(await fetchText(sources.ada.feed),'Arch|Dataset|Method|LFW|',10)) {
      if (method !== 'AdaFace') throw new Error('Review AdaFace comparison rows');
      rows.push({model:method + ' ' + arch,source:'ada',setting:data,score:frac(v)});
    }
    const tface = await fetchText(sources.tface.feed);
    const timings = table(tface,'Backbone|Model Size(fp32)|X86 CPU|ARM',8);
    if (!tface.includes('Platinum 8255C CPU @ 2.50GHz') || !tface.includes('[Openvino]') ||
        !tface.includes('Kirin 980') || !tface.includes('[TNN]') || new Set(timings.map(r => r[0])).size !== 8) {
      throw new Error('Review TFace latency devices and backbones');
    }
    for (const [backbone,head,data,v] of table(tface,'Backbone|Head|Data|LFW|',9)) {
      const t = timings.find(row => row[0] === backbone);
      if (!t || !/^\d+(?:\.\d+)?MB$/.test(t[1]) || !/^\d+\.\d+ms$/.test(t[2]) || !/^(?:NA|\d+\.\d+ms)$/.test(t[3])) {
        throw new Error('Review TFace size and latency table');
      }
      rows.push({model:'TFace ' + backbone,source:'tface',setting:head + ', ' + data,score:percent(v),
        metrics:{modelSize:parseFloat(t[1]),x86:parseFloat(t[2]),...(t[3] === 'NA' ? {} : {arm:parseFloat(t[3])})}});
    }
    const arc = await fetchText(sources.arc.feed);
    const model = table(arc,'Models|MegaFace|LFW|Download',1)[0];
    if (!arc.includes('margin-m = 0.6') || !arc.includes('margin-s = 64.0') ||
        !arc.includes('batch size = 256') || !arc.includes('MS-Celeb-1M')) throw new Error('Review SE-LResNet setup');
    rows.push({model:model[0],score:percent(model[2]),source:'arc',setting:'MS-Celeb-1M, m=0.6, s=64, batch 256'});
    const tf = await fetchText(sources.tf.feed);
    for (const part of tf.split('##### model ').slice(1)) {
      const config = table(part,'model name|depth|normalization layer|batch size|total_steps',1)[0];
      const result = table(part,'dbname|accuracy',4).find(r => r[0] === 'lfw');
      if (!result) throw new Error('Review Insight Face TensorFlow accuracy');
      const size = config[5].match(/^([\d.]+)MB$/);
      rows.push({model:'Insight Face TF ' + config[0],source:'tf',score:frac(result[1]),
        setting:['Depth ' + config[1],config[2],'batch ' + config[3],config[4] + ' steps'].join(', '),
        ...(size ? {metrics:{modelSize:+size[1]}} : {})});
    }
    const doc = (await fetchText(dlib)).replace(/\/\/|\s+/g,' ').replace(/\s+/g,' ');
    const weights = doc.match(/pretrained (dlib_face_recognition_resnet_model_v1) model/);
    const jitter = doc.match(/to get (\d+\.\d+)% on the LFW benchmark you need to use the jitter_image/);
    const plain = doc.match(/without jittering, .{1,75}gets an accuracy of (\d+\.\d+)% on the LFW benchmark/);
    if (!weights || !jitter || !plain) throw new Error('Review dlib LFW test results');
    rows.push({model:weights[1],source:'dlib',setting:'With jittering',score:percent(jitter[1])},
      {model:weights[1],source:'dlib',setting:'Without jittering',score:percent(plain[1])});
    const dense = (await fetchText(sources.dense.feed)).split('## face_recognition_densenet_model_v1.dat.bz2')[1]?.split('##')[0];
    const result = dense?.match(/BAREL approach\. It achieves an accuracy of (\d+\.\d+)% on the LFW benchmark, using a similarity threshold of (0\.\d+) \(compared to a radius hyperparameter of (0\.\d+)\)/);
    if (!result) throw new Error('Review dlib DenseNet LFW settings');
    rows.push({model:'face_recognition_densenet_model_v1',source:'dense',score:percent(result[1]),
      setting:'BAREL, similarity threshold ' + result[2] + ', radius ' + result[3]});
    if (rows.length !== 55) throw new Error('Review LFW source coverage');
    return rows;
  },
};
export default board;
