const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/app.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(__dirname+'/../preview/app.js','utf8').replace(/\n}\s*$/,"\nwindow.T={set(o,g){off=o;gone=g},get moved(){return moved},load,acts,isAxis,base,partOf,get B(){return B},go,draw,get rig(){return rig}};}")}));
await p.goto('file://'+require('path').resolve(__dirname,'../preview/index.html'));
const r=await p.evaluate(()=>{const out={},miss={};let n=0;document.querySelector('#start').hidden=true;
const feats=id=>PARTS[id].feat,subs=id=>[...Array(1<<feats(id).length)].map((_,m)=>feats(id).filter((_,i)=>m>>i&1).flatMap(f=>f[2]));
const cases=[];for(const L of['vkbl','vkbo'])for(const x of subs(L))for(const y of subs('vkbr'))for(const g of[[],[L],['vkbr']])cases.push([L==='vkbo'?'evoo':'evo',{[L]:x,vkbr:y},g]);

for(const[g,o,gone]of cases)for(const l in LAYOUTS)for(const ex of [[],['tart']]){n++;T.set(o,gone);T.load(g,l,ex);
 for(const pl in PLACES){const A=T.acts(pl),B=T.B[pl],seen={};
  for(const a in B){const s=B[a],e=t=>out[`${g}/${l}/${pl}/${a}=${s}: ${t}`]??=JSON.stringify([o,gone]);if(!A[a]){e('no such action');continue}
   if(T.partOf(T.base(s))<0){e('no such control');continue}if(seen[s])e('dup '+seen[s]);seen[s]=a;if((A[a][4]==='a')!==T.isAxis(T.base(s)))e('kind')}
  for(const a in A)if(!A[a][6]&&!B[a]){const k=`${g} ${gone} ${pl} ${a}`;miss[k]=(miss[k]||0)+1}}
 if(n%199===0)for(const pl in PLACES)T.go(pl)}
return {n,out,miss}});console.log(r.n,'combos');console.log('PROBLEMS',JSON.stringify(r.out,null,0).slice(0,3000));console.log('NO BUTTON',JSON.stringify(r.miss));await b.close()})()
