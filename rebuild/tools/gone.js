const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/app.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(__dirname+'/../preview/app.js','utf8').replace(/\n}\s*$/,"\nwindow.T={set(o,g){off=o;gone=g},get moved(){return moved},load,acts,isAxis,base,partOf,get B(){return B},go,draw,get rig(){return rig}};}")}));
await p.goto('file://'+require('path').resolve(__dirname,'../preview/index.html'));
const r=await p.evaluate(mains=>{const out={},miss={};let n=0;document.querySelector('#start').hidden=true;const X=Object.keys(EXTRAS);
const Q=[['wart',['wstick'],[]],['wart',['wthr'],[]],['evoo',['vkbo'],['wthr']],['evo',['vkbl'],['wthr']],['evo',['vkbr'],['wthr']],['t16',[],['wthr']],['t16',[],[]]];for(const[g,go,ex0]of Q)for(const l in LAYOUTS)for(const ex of[ex0,[...ex0,'tart'],[...ex0,'pedals']]){n++;T.set({},go);T.load(g,l,ex);const m=0;
 for(const pl in PLACES){const A=T.acts(pl),B=T.B[pl],seen={};
  for(const a in B){const s=B[a],e=t=>out[`${g}/${l}/${pl}/${a}=${s}: ${t}`]??=ex.join('+')||'none';if(!A[a]){e('no such action');continue}
   if(T.partOf(T.base(s))<0){e('no such control');continue} if(seen[s])e('dup '+seen[s]);seen[s]=a;if((A[a][4]==='a')!==T.isAxis(T.base(s)))e('kind')}
  for(const a in A)if(!A[a][6]&&!B[a])miss[`${g} ${pl} ${a}`]=(miss[`${g} ${pl} ${a}`]||0)+1}
 if(m%37===0)for(const pl in PLACES)T.go(pl)}
return {n,out,miss}},process.argv.slice(2));console.log(r.n,'combos');console.log('PROBLEMS',JSON.stringify(r.out,null,0).slice(0,3000));console.log('NO BUTTON',JSON.stringify(r.miss));await b.close()})()
