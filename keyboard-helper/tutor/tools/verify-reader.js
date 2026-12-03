// verify tools/analyze.js (baseline params) reproduces reader.js v2 (the piano reader) on the choir frames
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(dir,'reader.v2.js'),'utf8');
const win={};vm.runInNewContext(src,{window:win,document:{}});
const {analyze}=require('./analyze.js');
let keyOk=0,labOk=0,labN=0,n=0;
for(const f of fs.readdirSync(path.join(dir,'frames')).filter(f=>f.endsWith('.json'))){
  const d=JSON.parse(fs.readFileSync(path.join(dir,'frames',f)));
  const fr=[];const last=Math.max(...Object.keys(d.frames).map(Number));
  for(let k=0;k<=last;k++){const c=d.frames[k];const v=new Float64Array(36);if(c)for(let p=0;p<12;p++)v[3*p]=c[p];
    fr.push(c?{full:v}:null);fr.push(c?{full:v}:null);}
  const r=win.__khAnalyzeFrames(fr,{});
  const a=analyze(d.frames,{preset:'baseline',key:r.key});            // same key -> compare labels
  const b=analyze(d.frames,{preset:'baseline'});
  n++;if(b.key===r.key)keyOk++;
  const m=new Map(r.timeline.map(x=>[x.t,x.plain]));
  for(const w of a.chordsPerWindow){labN++;if(m.get(w.t)===w.chord)labOk++;}
  if(b.key!==r.key)console.log(' key differs',f,r.key,b.key,b.keyMargin.toFixed(4));
}
console.log('songs',n,'key identical',keyOk,'/',n,' window labels identical',labOk,'/',labN);
