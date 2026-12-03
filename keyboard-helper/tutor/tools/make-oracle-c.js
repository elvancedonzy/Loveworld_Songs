// combined oracle = z(number-match panel) + z(matched-filter loop fit), per tonic. Also stores the two members and whether they agree.
const fs=require('fs'),path=require('path'),L=require('./lib-eval.js'),{NAMES}=require('./analyze.js');
const o1=require('./oracle.json'),o2=require('./oracle2.json');
const zs=a=>{const m=a.reduce((x,y)=>x+y)/a.length;const s=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)||1;return a.map(x=>(x-m)/s)};
const out={};let agree=0,n=0;
for(const s of L.slugs()){if(!o1[s]||!o2[s]){out[s]=null;continue;}
 const a=zs(o1[s].all),b=zs(o2[s].all),c=a.map((x,i)=>x+b[i]);const o=c.map((v,i)=>[v,i]).sort((x,y)=>y[0]-x[0]);
 out[s]={tonic:o[0][1],score:+o[0][0].toFixed(3),margin:+(o[0][0]-o[1][0]).toFixed(3),second:o[1][1],o1:o1[s].tonic,o2:o2[s].tonic,agree:o1[s].tonic===o2[s].tonic,all:c.map(x=>+x.toFixed(3))};
 if(!L.TEST.includes(s)){n++;if(out[s].agree)agree++;}}
fs.writeFileSync(path.join(__dirname,'oracle-c.json'),JSON.stringify(out,null,1));
console.log('tune songs where the two oracle members agree:',agree,'/',n);
for(const s of L.slugs()){if(L.TEST.includes(s)||!out[s])continue;console.log(s.padEnd(32),NAMES[out[s].tonic].padEnd(3),'margin',out[s].margin,'o1',NAMES[out[s].o1],'o2',NAMES[out[s].o2],out[s].agree?'AGREE':'');}
