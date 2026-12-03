// data quality check of choir frames
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','frames');
const out={};
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const d=JSON.parse(fs.readFileSync(path.join(dir,f)));
  const ks=Object.keys(d.frames).map(Number).sort((a,b)=>a-b);
  const E=ks.map(k=>d.frames[k].reduce((a,b)=>a+b,0));
  const med=E.slice().sort((a,b)=>a-b)[E.length>>1];
  const flat=ks.map(k=>{const c=d.frames[k];const s=c.reduce((a,b)=>a+b,0)||1;let h=0;for(const x of c){const p=x/s;if(p>0)h-=p*Math.log(p)}return h/Math.log(12)});
  const low=[],hi=[],bad=[];
  ks.forEach((k,i)=>{if(E[i]<0.25*med)low.push(k);if(E[i]>3*med)hi.push(k);if(d.frames[k].some(x=>!isFinite(x)||x<0))bad.push(k)});
  const mf=flat.reduce((a,b)=>a+b)/flat.length;
  console.log(f.replace('.json','').padEnd(34),'n',ks.length,'med',med.toFixed(3),'low',low.length,low.length?low[0]+'-'+low[low.length-1]:'','hi',hi.length,'bad',bad.length,'meanFlat',mf.toFixed(3));
}
