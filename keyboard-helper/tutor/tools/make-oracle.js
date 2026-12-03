const L=require('./lib-eval.js'),fs=require('fs'),path=require('path');
const {NAMES}=require('./analyze.js');
const o=L.computeOracle();fs.writeFileSync(path.join(__dirname,'oracle.json'),JSON.stringify(o,null,1));
const show=process.argv[2]==='all';
let n=0;for(const s of L.slugs()){const x=o[s];if(!x)n++;
 if(!show&&L.TEST.includes(s))continue;
 const t=L.tutorNumbers(L.loadGT(s));
 console.log(s.padEnd(32),x?`oracle ${NAMES[x.tonic].padEnd(3)} score ${x.score} margin ${x.margin} 2nd ${NAMES[x.second]}`:'NO USABLE GT','| vocab',[...t.vocab].join(','),'| loop',t.loop&&t.loop.join(' '));}
console.log('unusable',n);
