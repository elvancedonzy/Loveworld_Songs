const L=require('./lib-eval.js'),{analyze}=require('./analyze.js'),fs=require('fs'),path=require('path');
const o=JSON.parse(fs.readFileSync(path.join(__dirname,'oracle-c.json')));const set=process.argv[2]||'tune';
const songs=L.slugs().filter(s=>o[s]&&(set==='all'||(set==='test')===L.TEST.includes(s)));
let n=0,has=0,fr=0,full=0,frS=0,fullS=0,len=0;
for(const s of songs){const tut=L.tutorNumbers(L.loadGT(s));const r=analyze(L.loadFrames(s),{key:o[s].tonic});n++;
 const seqS=L.chordMetrics(r,tut);frS+=seqS.loopFrac||0;fullS+=seqS.loopFull||0;
 if(!r.foldedLoop||r.foldedLoop.length<2){continue;}has++;const lp=r.foldedLoop.map(L.foldLabel);len+=lp.length;
 // recovery of the tutor loop from the cyclic folded loop
 const cyc=lp.concat(lp,lp);const m=L.chordMetrics({chordsPerWindow:cyc.map(c=>({chord:c}))},tut);fr+=m.loopFrac||0;full+=m.loopFull||0;}
console.log(set,'songs',n,'period found',has,'| folded loop: tutor-loop 3gram frac',(fr/n*100).toFixed(1),'full',(full/n*100).toFixed(1),'(no period counts 0) mean len',(len/has).toFixed(1),'| collapsed seq (oracle key): frac',(frS/n*100).toFixed(1),'full',(fullS/n*100).toFixed(1));
