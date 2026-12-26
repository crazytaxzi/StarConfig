{
const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
let gear='pad',extras=[],rig=null,place='fly',part=0,sel=null,pick=null,want=null,B={},past=[],hov=null,tune={},timer;
// A left stick with its springs in centres when you let go, so pushing it is a shove, not a speed you set and leave.
const PUSH=['Fly forward and back','Push or pull to move. Let go and it stops pushing.','speed throttle forward accelerate reverse strafe','Forward','a'];
let holds=false,unsure=new Set;
let off={},gone=[],moved=[],found=[]; // off: controls this device doesn't have. gone: gear that isn't plugged in. moved: jobs that had to go elsewhere
const base=s=>s?.split('+')[0],held=s=>s?.endsWith('+hold');
const G=()=>rig,has1=c=>rig.parts.some(q=>c in q.ctl),acts=p=>Object.fromEntries(Object.entries(ACTIONS[p]).filter(([,x])=>!x[5]||x[5](has1)).map(([a,x])=>[a,p==='fly'&&a==='throttle'&&!holds&&(has1('Lpush')||has1('Opush'))?PUSH:x])),A=()=>acts(place),partOf=c=>G().parts.findIndex(p=>c in p.ctl);
const deep=x=>!!x[6],how={}; // the long tail: listed and searchable, with no button until you give it one
const cname=c=>{const p=G().parts[partOf(base(c))];const n=p?.ctl[base(c)][0]||'';return held(c)?(isAxis(base(c))?n+' with '+rig.mod[0]:'Hold '+n):n};
const isAxis=c=>G().parts[partOf(c)].ctl[c][1]==='a';
const at=(pl,slot)=>Object.keys(B[pl]).find(a=>B[pl][a]===slot);
const linkOf=(pl,a)=>LINKS.find(l=>l[pl]===a);
const ismod=()=>rig.mod;
// give an action a control; whoever had it takes the old one
const move=(p,a,slot)=>{const o=at(p,slot),old=B[p][a];if(o===a)return;B[p][a]=slot;if(o)old?B[p][o]=old:delete B[p][o]};
const load=(g,l,ex=[])=>{gear=g;extras=ex;const M=MAINS[g];rig={n:(gone.length&&g!=='wart'?'One VKB Gladiator':gone.length?PARTS[M.parts.find(p=>!gone.includes(p))].full:M.n)+(ex.length?` + ${ex.length} more`:''),mod:M.mod,parts:[...M.parts,...ex].map(p=>PARTS[p])};
  B=structuredClone(BASE[g]);const o=LAYOUTS[l].o[M.lay]||{},has=s=>partOf(base(s))>=0;
  for(const p in o)for(const a in o[p])if(has(o[p][a]))move(p,a,o[p][a]);
  const taken={};for(const x of ex){const E=EXTRAS[x];for(const p in E.b)for(const a in E.b[p]){const now=B[p][a];
    if(taken[p+a]||E.from&&now&&rig.parts[partOf(base(now))].id!==E.from)continue;taken[p+a]=1;move(p,a,E.b[p][a])}}
  for(const p in FROM){const[src,m]=FROM[p];B[p]={};for(const a in m)if(B[src][m[a]])B[p][a]=B[src][m[a]]}
  B.float.roll=rig.parts.some(x=>x.id==='kb')?'qe':B.fly.roll;
  fit();past=[];part=0;sel=pick=want=null};
// Drop every control the gear doesn't have, and find the nearest thing it does have for each job that sat there.
const trim=p=>{const x=off[p.id];return x?.length?{...p,ctl:Object.fromEntries(Object.entries(p.ctl).filter(([c])=>!x.includes(c)))}:p};
function fit(){
  const all=rig.parts,own=c=>all.find(p=>c in p.ctl);moved=[];
  rig.parts=all.filter(p=>!gone.includes(p.id)).map(trim);
  const has=c=>rig.parts.some(p=>c in p.ctl);
  for(const p in B){const A=acts(p),lost=[];
    for(const a in B[p]){if(!A[a])delete B[p][a];else if(!has(base(B[p][a]))){lost.push([a,B[p][a]]);delete B[p][a]}}
    for(const[a,was]of lost){const axis=A[a][4]==='a',home=own(base(was)),key=a==='lift'?'updn':p==='float'&&a==='roll'?'qe':FROM[p]?BASE.kb[FROM[p][0]][FROM[p][1][a]]:BASE.kb[p][a];
      const open=q=>Object.keys(q.ctl).filter(c=>(q.ctl[c][1]==='a')===axis&&!at(p,c)&&!KEYSET[c]&&c!=='mmove');
      const near=rig.parts.filter(q=>!q.keys&&q.id!=='mouse').sort((x,y)=>(y.id===home.id)-(x.id===home.id));
      // a wheel or lever stays where you leave it: right for power and top speed, wrong for anything that must spring back
      const stay=c=>/thr$|lever$|slider$/.test(c),level=['throttle','limit','power'].includes(a),c0=near.flatMap(open);
      let to=axis?(level&&c0.find(stay)||c0.find(c=>!stay(c))):c0[0];
      if(!to&&key&&has(base(key))&&!at(p,key))to=key;
      if(!to&&!axis)to=near.flatMap(q=>Object.keys(q.ctl).filter(c=>q.ctl[c][1]!=='a'&&!at(p,c+'+hold')).map(c=>c+'+hold'))[0];
      if(to)B[p][a]=to;
      if(off[home.id]?.includes(base(was)))moved.push([p,a,home.ctl[base(was)][0],to])}}
}
const best=()=>{const n=rig.parts.map((_,i)=>Object.values(B[place]).filter(s=>partOf(base(s))===i).length);if(n[part]<4)part=n.indexOf(Math.max(...n))};
const keep=()=>past.push(JSON.stringify(B));
const toast=(t,b,f)=>{const T=$('#toast');T.textContent=t;if(b){const x=el('button','',b);x.onclick=()=>{T.classList.remove('show');f()};T.append(x)}T.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>T.classList.remove('show'),7000)};

// ---- giving a button a job
function assign(a,slot){
  const old=at(place,slot);
  if(old===a){sel=base(slot);pick=want=null;return draw()}
  if(!old)return put(a,slot);
  const was=B[place][a],n=x=>A()[x][0],D=$('#dlg'),c=cname(slot);
  const o=[];
  if(was)o.push(['Swap them',`${n(old)} moves to ${cname(was)}.`,()=>{keep();B[place][old]=was;B[place][a]=slot;done(a,slot,[])}]);
  const alt=slot+'+hold';
  const axis=isAxis(base(slot));
  if(!held(slot)&&(!axis||ismod())&&!at(place,alt))o.push([`Keep both on ${c}`,axis?`Hold ${rig.mod?.[0]} for ${n(a)}.`:`Quick press for ${n(old)}, hold for ${n(a)}.`,()=>put(a,alt)]);
  o.push([`Replace ${n(old)}`,`${n(old)} will have no button until you pick one.`,()=>{keep();delete B[place][old];B[place][a]=slot;done(a,slot,[])}]);
  D.innerHTML=`<h2>${c} already does ${n(old)}</h2><p>What should happen?</p><div class="acts"></div>`;
  o.forEach((x,i)=>{const b=el('button','btn'+(i?'':' hot'),`${x[0]}<small>${x[1]}</small>`);b.onclick=()=>{D.close();x[2]()};D.lastChild.append(b)});
  const k=el('button','btn','Cancel');k.onclick=()=>D.close();D.lastChild.append(k);D.showModal();
}
function put(a,slot){
  const from=B[place][a],pt=s=>partOf(base(s));keep();B[place][a]=slot;
  // same job elsewhere follows along, but only onto a free button
  const l=linkOf(place,a),also=[];
  if(l)for(const p in l)if(p!==place&&B[p][l[p]]!==slot&&!at(p,slot)&&(!B[p][l[p]]||from&&pt(from)===pt(B[p][l[p]]))){B[p][l[p]]=slot;also.push(p)}
  done(a,slot,also);
}
function done(a,slot,also){
  sel=base(slot);part=partOf(sel);pick=want=null;draw();
  const t=`${cname(slot)} is now ${A()[a][0]}`;
  if(also.length){const snap=JSON.parse(past.at(-1));toast(`${t}. Also set for ${also.map(p=>PLACES[p].n.toLowerCase()).join(' and ')}.`,`Only ${PLACES[place].n.toLowerCase()}`,()=>{for(const p of also)B[p]=snap[p];draw()})}
  else toast(t+'.','Undo',undo);
}
function undo(){if(!past.length)return;B=JSON.parse(past.pop());pick=want=null;draw()}
function press(c){ // a button was clicked, or really pressed
  if(want){if(A()[want][4]!=='b'&&(A()[want][4]==='a')!==isAxis(c))return toast(A()[want][4]==='a'?`${A()[want][0]} needs a stick or lever, not a button.`:`${A()[want][0]} needs a button, not a stick.`);return assign(want,c)}
  sel=c;part=partOf(c);pick=null;draw();
}

// ---- drawing
function hover(c){hov=c;document.querySelectorAll('[data-c]').forEach(e=>e.classList.toggle('hov',e.dataset.c===c))}
const gamepad=P=>P.id==='pad'||P.id==='ps';
const wire=(e,c)=>{e.dataset.c=c;e.onmouseenter=()=>hover(c);e.onmouseleave=()=>hover(null);if(c===sel)e.classList.add('sel')};
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`,WAY={push:svg('M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4'),side:svg('M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4'),twist:svg('M4 13a8 8 0 1 1 3 5.5M4 20v-7h7')};
const MOVE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>';
// a control the device doesn't have is blanked out, so the picture matches the real thing
const sprite=(id,c,f)=>{const g=GEO[id],b=g.c[c],o=el('div');if(g.tiles)o.dataset.t=1;o.style.cssText=`left:${b[0]*f}px;top:${b[1]*f}px;width:${b[2]*f}px;height:${b[3]*f}px;background-image:url(img/${id}_on.webp);background-size:${g.aw*f}px ${g.ah*f}px;background-position:${-b[7]*f}px ${-b[8]*f}px`;return o};
const blanks=(D,id,f)=>{for(const c of off[id]||[])if(GEO[id].c[c]){const o=sprite(id,c,f);o.className='blank';D.append(o)}};
function stage(){
  const P=G().parts[part],g=GEO[P.id],S=$('#stage').getBoundingClientRect(),small=innerWidth<=900;
  const R=$('#room').getBoundingClientRect(),side=small?16:P.keys?20:gamepad(P)?Math.max(160,S.width*.155):g.w/g.h>1.25?194:Math.max(150,S.width*.12);
  const w=Math.min((S.width-side*2)*((PHOTOS||/^(tracker|box|deck|mmo)$/.test(P.id)?{mouse:.86,tracker:.4,tart:.66,box:.8,deck:.86,mmo:.6,x56t:.7}[P.id]:0)||1),(R.height-(P.keys?20:gamepad(P)?110:0))*g.w/g.h),h=w*g.h/g.w,D=$('#dev');
  D.style.cssText=`width:${w}px;height:${h}px`;D.innerHTML='';
  if(!g.tiles){const im=el('img');im.src=`img/${P.id}.webp`;im.alt=P.n;D.append(im)}
  blanks(D,P.id,w/g.w);
  const pos={};
  const area=c=>g.c[c]?g.c[c][2]*g.c[c][3]:0;
  for(const c of Object.keys(P.ctl).sort((a,b)=>area(b)-area(a))){
    const b=g.c[c],far=!b&&g.far?.[c],v=P.ctl[c][2]||far,f=w/g.w;if(!b&&!v)continue;
    const box=b?b.map(n=>n*f):[v[0]/100*w,v[1]/100*h,0,0,v[0]/100*w-(far?14:24),v[0]/100*w+(far?14:24),v[1]/100*h];pos[c]=box;
    const what=at(place,c);
    const H=el('button','hit'+(v?' v':''),far?'':v?WAY[P.ctl[c][3]]||MOVE:null);if(far){H.classList.add('far');if(!what&&!at(place,c+'+hold')&&c!==sel)H.classList.add('idle');H.title='Round the far side'}H.setAttribute('aria-label',`${P.ctl[c][0]}: ${what?A()[what][0]:'nothing yet'}`);H.onclick=()=>press(c);
    if(v){H.style.cssText=`left:${v[0]}%;top:${v[1]}%`;if(KEYSET[c])H.style.display='none'}
    else{
      const[bx,by,bw,bh]=box,o=el('div','on'),place4=`left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px`;
      if(g.tiles)o.dataset.t=1;o.style.cssText=`${place4};background-image:url(img/${P.id}_on.webp);background-size:${g.aw*f}px ${g.ah*f}px;background-position:${-box[7]}px ${-box[8]}px`;
      wire(o,c);D.append(o);
      const m=P.keys?0:5;H.style.cssText=`left:${bx-m}px;top:${by-m}px;width:${bw+m*2}px;height:${bh+m*2}px`;
      if(P.keys){
        const set=Object.keys(KEYSET).find(k=>c in KEYSET[k]&&at(place,k)),lab=set?KEYSET[set][c]:what?A()[what][P.tiles?0:3]:'';
        const K=el('div','key '+(P.tiles?'tile ':'')+P.id+(c==='gthumb'?' pale':''),`<i>${P.tiles?P.ctl[c][0]:P.id==='kb'||P.id==='tart'&&/^g/.test(c)&&!lab?'':P.id==='tart'&&!/^g/.test(c)?'':P.id!=='kb'?c.replace(/^[a-z](?=\d)/,'').replace('gthumb','Thumb').replace('gstick',''):KEYNAMES[c]?.replace(/Left |Right /,'')||c.toUpperCase()}</i>${lab?`<b>${lab}</b>`:''}`);K.style.cssText=place4;wire(K,c);D.append(K);
        if(set)H.onclick=()=>press(set);else if(want&&A()[want][4]==='a'){const k=Object.keys(KEYSET).find(k=>c in KEYSET[k]);if(k)H.onclick=()=>press(k)}}
    }
    wire(H,c);D.append(H);
  }
  if(KEYSET[sel])for(const e of D.querySelectorAll('[data-c]'))if(e.dataset.c in KEYSET[sel])e.classList.add('sel');
  // labels
  const calls=$('#calls'),W=$('#wires');calls.innerHTML='';W.innerHTML='';
  if(!P.keys){
    const dx=(R.width-w)/2,dy=(R.top-S.top)+(R.height-h)/2,cols={l:[],r:[],t:[]},lx={l:Math.max(150,dx-6),r:Math.min(S.width-170,dx+w+6)};
    if(!gamepad(P)&&P.id!=='mouse'){const o=P.id==='x56t'?-.05:g.w/g.h>1.25?-.01:.02;lx.l=Math.max(170,dx+w*o);lx.r=Math.min(S.width-190,dx+w*(1-o))}
    for(const c in pos){const t=at(place,c),q=at(place,c+'+hold');if(!t&&!q&&c!==sel)continue;
      const s=P.top?.includes(c)?'t':P.left?.includes(c)||P.ctl[c][2]&&pos[c][0]<w*(g.w/g.h>1.25?.25:.5)?'l':'r';
      cols[s].push({c,t,q,x:pos[c][s==='l'?4:s==='r'?5:4]+(s==='t'?pos[c][2]/2:0)+dx,y:(s==='t'?pos[c][1]:pos[c][6])+dy})}
    const cross=(a,b,e)=>{const d=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),p=[e,a.ty],q=[a.x,a.y],r=[e,b.ty],t=[b.x,b.y];return d(p,q,r)*d(p,q,t)<0&&d(r,t,p)*d(r,t,q)<0};
    for(const s of['l','r']){const L=cols[s].sort((a,b)=>a.y-b.y),n=L.length,top=30,bot=S.height-96,gap=Math.min(54,(bot-top)/Math.max(n-1,1)),e=lx[s]+(s==='l'?22:-22);
      // sit beside the button where there is room, and spread out where there isn't
      const grp=[];for(const o of L){let q={o:[o],y:o.y};for(let p;(p=grp.at(-1))&&q.y-gap*(q.o.length-1)/2-(p.y+gap*(p.o.length-1)/2)<gap;){grp.pop();const all=[...p.o,...q.o];q={o:all,y:all.reduce((t,x)=>t+x.y,0)/all.length}}
        const half=gap*(q.o.length-1)/2;q.y=Math.max(top+half,Math.min(q.y,bot-half));grp.push(q)}
      for(const q of grp)q.o.forEach((o,i)=>o.ty=q.y+(i-(q.o.length-1)/2)*gap);
      for(let i=1;i<n;i++)L[i].ty=Math.max(L[i].ty,L[i-1].ty+gap);
      for(let i=n-1,m=bot;i>=0;i--){L[i].ty=Math.min(L[i].ty,m);m=L[i].ty-gap}
      for(let k=0,hit=1;hit&&k<60;k++){hit=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(cross(L[i],L[j],e)){[L[i].ty,L[j].ty]=[L[j].ty,L[i].ty];hit=1}}
      L.forEach(o=>o.d=`M${lx[s]+(s==='l'?-2:2)} ${o.ty}H${e}L${o.x} ${o.y}`)}
    cols.t.forEach((o,i)=>{o.ty=dy-12;const m=dx+w/2;o.css=i?`left:${m+14}px`:`right:${S.width-m+14}px`;o.side=i?'r':'l';o.d=`M${o.x} ${o.ty+26}V${o.y}`});
    for(const s in cols)for(const o of cols[s]){
      const b=el('button','call '+(o.side||s),`${o.t?A()[o.t][0]:o.q?'':'Nothing yet'}${o.q?`<small>${isAxis(o.c)?'With '+rig.mod[1]:'Hold'}: ${isAxis(o.c)?A()[o.q][3]:A()[o.q][0]}</small>`:''}`);
      b.style.cssText=(o.css||(s==='l'?`right:${S.width-lx.l+10}px`:`left:${lx.r+10}px`))+`;top:${o.ty}px`;b.onclick=()=>press(o.c);wire(b,o.c);calls.append(b);
      const k=document.createElementNS('http://www.w3.org/2000/svg','g');k.innerHTML=`<path d="${o.d}"/><circle cx="${o.x}" cy="${o.y}" r="3"/>`;wire(k,o.c);W.append(k)}
    // keep the picked line on top
    const s=W.querySelector('.sel');if(s)W.append(s);
  }
  $('#hint').innerHTML=want?`<span>${A()[want][4]==='a'?'Move the stick':'Press the button'} you want for ${A()[want][0]}</span>`:'';
  $('#stage').classList.toggle('listen',!!want);
  const N=$('#parts');N.innerHTML='';if(G().parts.length>1)G().parts.forEach((p,i)=>{const b=el('button','',p.n);b.setAttribute('aria-pressed',i===part);b.onclick=()=>{part=i;if(!want)sel=null;draw()};N.append(b)});
}
const GROUPS={fly:[['Flying',['steer','throttle','strafe','lift','roll','limit','boost','brake']],['Fighting',['fire','fire2','missile','decoy','target','next']],['Getting around',['ready','gear','atc','quantum','scan','map']],['Ship power',['pshield','pgun','pengine']],['Everything else',['use','exit','view','lights','talk','free']]],
 foot:[['Moving',['look','move','jump','crouch','sprint']],['Fighting',['fire','aim','reload','gun1','gun2','nade']],['Everything else',['use','heal','bag','lights','map','view','talk']]],
 drive:[['Driving',['look','go','boost','brake']],['Everything else',['fire','horn','use','exit','lights','view','map','talk','free']]],
 turret:[['Turret',['aim','fire','fire2','target','next','steady','center','other','back']],['Everything else',['exit','view','use','lights','map','talk']]],
 salvage:[['Salvage',['steer','fire','crack','eat','wide','thin']],['Everything else',['thrust','strafe','lift','brake','use','lights','map','talk']]],
 float:[['Floating',['look','move','up','down','roll','brake','boost']],['Everything else',['fire','use','lights','map','view','talk']]],
 mine:[['Mining',['steer','power','fire','collect','gadget','scan']],['Everything else',['thrust','strafe','lift','brake','use','lights','map','talk']]]};
const open=new Set;
function list(host,only,click){
  const box=el('div','list'),q=host.querySelector('#q');host.append(box);
  const fill=()=>{const s=q.value.trim().toLowerCase();box.innerHTML='';
    const ok=a=>(only==null||A()[a][4]==='b'||(A()[a][4]==='a')===only)&&(!s||s.split(/\s+/).every(w=>(A()[a].slice(0,3).join(' ')).toLowerCase().includes(w)));
    const free=Object.keys(A()).filter(a=>!deep(A()[a])&&!B[place][a]&&ok(a));
    let any=0;
    for(const[n,L]of[['No button yet',free],...GROUPS[place].map(([n,L])=>[n,L.filter(a=>a in A()&&!free.includes(a)&&ok(a))])]){
      if(!L.length)continue;any=1;box.append(el('h3','',n));
      for(const a of L){const x=A()[a],r=el('button','row',`<span><b>${x[0]}</b>${s||only!=null?`<small>${x[1]}</small>`:''}</span><em class="${B[place][a]?'':'no'}">${B[place][a]?cname(B[place][a]):'Pick one'}</em>`);
        r.onclick=()=>click(a);const c=base(B[place][a]);r.onmouseenter=()=>hover(c);r.onmouseleave=()=>hover(null);box.append(r)}}
    // the long tail: folded away until you open it or search
    const more=(DEEP[place]||[]).map(([n,L])=>[n,L.filter(ok)]).filter(x=>x[1].length),count=more.reduce((t,x)=>t+x[1].length,0);
    if(count){any=1;if(!s)box.append(el('h3','',`${count} more you can add`));
      for(const[n,L]of more){const d=el('details','more',`<summary>${n}<i>${L.length}</i></summary>`);d.open=!!s||open.has(place+n);d.ontoggle=()=>{if(!s)open[d.open?'add':'delete'](place+n)};
        for(const a of L){const x=A()[a],b=B[place][a],r=el('button','row',`<span><b>${x[0]}</b><small>${x[1]}</small></span><em class="${b?'':'add'}">${b?cname(b):'Add'}</em>`);r.onclick=()=>click(a);d.append(r)}
        box.append(d)}}
    if(!any)box.append(el('p','sub','Nothing matches. Try a simpler word, like "land" or "shoot".')).style;
  };q.oninput=fill;fill();
}
function panel(){
  const P=$('#panel');P.innerHTML='';
  if(want){const x=A()[want],h=el('header','',`<h2>${x[0]}</h2><p class="sub">${x[1]}</p><p class="sub" style="margin-top:18px;color:#fff">${x[4]==='a'?'Move the stick or lever':'Press the button'} you want to use, or click it in the picture.</p>${B[place][want]?`<p class="sub">Now on ${cname(B[place][want])}.</p>`:''}`);P.append(h);
    const V=x[6]?.v||[],vk=place+want,b=el('div','body');
    if(V.length){b.append(el('h3','vh','What should it do?'));const u=el('div','vars');V.forEach((t,i)=>{const q=el('button','',t);q.setAttribute('aria-pressed',(how[vk]||0)===i);q.onclick=()=>{how[vk]=i;draw()};u.append(q)});b.append(u)}
    const k=el('button','btn','Cancel');k.onclick=()=>{want=null;draw()};b.append(k);
    if(B[place][want]){const r=el('button','btn','Remove its button');r.style.marginLeft='8px';r.onclick=()=>{keep();delete B[place][want];const n=x[0];want=null;draw();toast(`${n} has no button now.`,'Undo',undo)};b.append(r)}
    return P.append(b)}
  if(pick){const h=el('header','',`<button class="back">Back</button><h2>What should ${cname(pick)} do?</h2><input id="q" type="search" placeholder="Search, like land or shoot" aria-label="Search actions">`);h.firstChild.onclick=()=>{pick=null;draw()};P.append(h);return list(P,isAxis(base(pick)),a=>{const s=pick;assign(a,s)})}
  if(sel){
    const ax=isAxis(sel),h=el('header','',`<button class="back">All actions</button><h2>${cname(sel)}</h2>`);h.firstChild.onclick=()=>{sel=null;draw()};P.append(h);
    const b=el('div','body');P.append(b);
    for(const[lab,s]of ax?[['Moving it',sel],...ismod()?[[`Moving it with ${rig.mod[0]} held`,sel+'+hold']]:[]]:[['Quick press',sel],['Hold it down',sel+'+hold']]){
      const a=at(place,s),x=a&&A()[a],d=el('div','slot',`<span>${lab}</span><b>${x?x[0]:'Nothing yet'}</b>${x?`<p>${x[1]}</p>`:''}<div></div>`),c=el('button','btn'+(x?'':lab==='Quick press'?' hot':''),x?'Change':'Choose');
      c.onclick=()=>{pick=s;draw();if(innerWidth>900)$('#q').focus()};d.lastChild.append(c);
      if(x){const r=el('button','btn','Clear');r.onclick=()=>{keep();delete B[place][a];draw();toast(`${x[0]} has no button now.`,'Undo',undo)};d.lastChild.append(r)}
      b.append(d)}
    if(ax){const t=tune[gear+sel]??={s:50,w:8,f:false},d=el('div','tune',`<label>How fast it reacts<input id="t1" type="range" min="0" max="100" value="${t.s}"></label><p><span>Gentle</span><span>Fast</span></p><label>Ignore small shakes<input id="t2" type="range" min="0" max="30" value="${t.w}"></label><p><span>Off</span><span>A lot</span></p><label class="chk"><input id="t3" type="checkbox" ${t.f?'checked':''}>Flip up and down</label>`);
      b.append(d);d.oninput=()=>{t.s=+$('#t1').value;t.w=+$('#t2').value;t.f=$('#t3').checked}}
    const e=el('div','else','<h3>This button in other places</h3>');
    for(const p in PLACES)if(p!==place){const a=at(p,sel),r=el('button','',`<i style="background:${PLACES[p].c}"></i><span>${PLACES[p].n}</span><b>${a?ACTIONS[p][a][0]:'Nothing yet'}</b>`);r.onclick=()=>go(p,true);e.append(r)}
    b.append(e);return}
  P.append(el('header','',`<h2>What do you want to do?</h2><p class="sub">Click an action, or click any button in the picture.</p><input id="q" type="search" placeholder="Search, like land or shoot" aria-label="Search actions">`));
  list(P,null,a=>{want=a;const c=base(B[place][a]);if(c)part=partOf(c);sel=c||null;draw()});
}
function go(p,keepSel){place=p;pick=want=null;if(!keepSel){sel=null;best()}draw()}
function draw(){
  document.body.style.setProperty('--c',PLACES[place].c);document.body.style.setProperty('--d',PLACES[place].d);
  const N=$('#places');N.innerHTML='';for(const p in PLACES){const b=el('button','pl',PLACES[p].n);b.setAttribute('aria-pressed',p===place);b.onclick=()=>go(p);N.append(b)}
  $('#gearbtn').textContent=G().n;$('#undo').disabled=!past.length;stage();panel();
}

// ---- first run
const pics=l=>l.map(p=>!PHOTOS||PARTS[p]?.tiles?`<span class="nopic">${PHOTOS?'No photo yet':'Photo not included'}</span>`:`<img src="img/${p}_c.webp" alt="">`).join('');
const fits=(x,g)=>EXTRAS[x].only?EXTRAS[x].only.includes(g):!EXTRAS[x].from||MAINS[g].parts.includes(EXTRAS[x].from);
// ---- what's plugged in
let byHand=0,sample='pc';
// kb+mouse always travel together. 'odd' is a stick Starbind has never met: Windows only gives us counts.
const SAMPLES={pc:['Your PC',['vkbo','vkbr','tart','kbm']],one:['One Gladiator',['vkbr','kbm']],wart:['Warthog',['wstick','wthr','kbm']],t16:['T.16000M',['t16','kbm']],odd:['Unknown stick',['odd','kbm']],x56:['X56',['x56s','x56t','kbm']],pad:['Xbox gamepad',['pad']]};
const list2=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
function facts(id){
  if(id==='kbm')return'All keys, and 5 mouse buttons';if(id==='tart')return'20 keys, a thumb pad and a wheel';
  const c=Object.keys(trim(PARTS[id]).ctl),h=new Set(c.filter(x=>/[udlr]$/.test(x)&&'udlr'.split('').every(d=>c.includes(x.slice(0,-1)+d))).map(x=>x.slice(0,-1)));
  if(id==='pad'||id==='ps')return'2 sticks, a D-pad, 2 triggers and 8 buttons';
  if(id==='x56t')return'2 levers, a mini stick, 2 hats, 2 dials and 10 switches and buttons';
  if(id==='wthr')return'2 levers, a mini stick, 2 hats and 16 switches and buttons';
  const hats=h.size,btn=c.filter(x=>PARTS[id].ctl[x][1]!=='a'&&!(/[udlr]$/.test(x)&&h.has(x.slice(0,-1)))).length,tw=c.some(x=>/twist$/.test(x)),mini=c.some(x=>/(a1|nub|slew)$/.test(x));
  return list2([tw?'Tilts and twists':'Tilts, no twist',...mini?['mini stick']:[],`${hats} hat${hats===1?'':'s'}`,`${btn} buttons`])}
const PIC={kbm:'kb'},part4=d=>PIC[d]||d;
let odd={name:'USB Joystick',axes:4,hats:1,buttons:10};
const NAME={kbm:'Keyboard and mouse',pad:'Xbox gamepad',ps:'PlayStation gamepad'};
function use(ids){found=ids;off={};if(ids.includes('odd'))meet(odd)}
function setup(){byHand=0;gone=[];
  const has=x=>found.includes(x),L=has('vkbo')?'vkbo':'vkbl',ex=has('tart')?['tart']:[];
  if(has('vkbl')||has('vkbo')||has('vkbr')){for(const x of[L,'vkbr'])if(!has(x))gone.push(x);return start(2,L==='vkbo'?'evoo':'evo',[...ex,...has('wthr')?['wthr']:[]])}
  if(has('t16'))return start(2,'t16',[...ex,...has('wthr')?['wthr']:[]]);
  if(has('wstick')||has('wthr')){gone=['wstick','wthr'].filter(x=>!has(x));return start(2,'wart',ex)}
  if(has('x56s')||has('x56t')){gone=['x56s','x56t'].filter(x=>!has(x));return start(2,'x56',ex)}
  if(has('odd'))return start(2,'odd',[...ex,...has('wthr')?['wthr']:[]]);
  if(has('pad')||has('ps'))return start(2,has('ps')?'ps':'pad',[]);
  start(2,'kb',ex)}
function scan(){
  const S=$('#start');S.hidden=false;S.scrollTop=0;if(!found.length)use(SAMPLES.pc[1]);
  S.innerHTML=`<div class="hd"><h1>Here's what's plugged in</h1><p>Your buttons get set up to match. Click anything that doesn't look right.</p></div><div class="gear n${found.length}"></div><div class="foot"><button class="mine">Something's missing</button><div class="try"><span>Try the preview as</span></div><button class="go">Looks right</button></div>`;
  for(const d of found){const id=part4(d),k=d==='odd',b=el('button','',`<span class="im ${d}"><span class="art"></span></span><b>${k?odd.name:NAME[d]||PARTS[d].full}</b><small>${k?'New to Starbind. '+facts('odd'):facts(d)}</small>${k||unsure.has(d)?'<em>Check this one</em>':''}`);
    b.onclick=()=>check(d);S.querySelector('.gear').append(b);b.querySelector('.art').outerHTML=pics([id]);if(d==='kbm'&&PHOTOS){const m=el('img','ms');m.src='img/mouse_c.webp';m.alt='';b.querySelector('.im').append(m)}}
  for(const k in SAMPLES){const b=el('button','',SAMPLES[k][0]);b.setAttribute('aria-pressed',k===sample);b.onclick=()=>{sample=k;if(k==='odd')odd={name:'USB Joystick',axes:4,hats:1,buttons:10};use(SAMPLES[k][1]);scan()};S.querySelector('.try').append(b)}
  S.querySelector('.mine').onclick=()=>start(0);S.querySelector('.go').onclick=setup;
}
// the picture of one device, fitted to its box, with missing controls blanked
function art(box,id,hot){const g=GEO[id],R=box.parentElement.getBoundingClientRect(),f=Math.min(R.width/g.w,R.height/g.h);
  box.style.cssText=`width:${g.w*f}px;height:${g.h*f}px`;box.innerHTML=g.tiles?Object.keys(g.c).map(c=>`<i class="tl" style="left:${g.c[c][0]*f}px;top:${g.c[c][1]*f}px;width:${g.c[c][2]*f}px;height:${g.c[c][3]*f}px">${PARTS[id].ctl[c][0]}</i>`).join(''):`<img src="img/${id}.webp" alt="">`;blanks(box,id,f);
  for(const c of hot||[])if(g.c[c]&&!off[id]?.includes(c)){const o=sprite(id,c,f);o.className='on sel';box.append(o)}
  for(const c of hot||[]){const fr=!g.c[c]&&g.far?.[c],v=PARTS[id].ctl[c][2]||fr;if(v&&!off[id]?.includes(c)){const o=el('span','hit v sel'+(fr?' far':''),fr?'':WAY[PARTS[id].ctl[c][3]]||MOVE);o.style.cssText=`left:${v[0]}%;top:${v[1]}%`;box.append(o)}}}
function check(d){
  const S=$('#start'),id=part4(d),P=PARTS[id],k=d==='odd';S.scrollTop=0;unsure.delete(d);
  const why={vkbr:'Windows says this stick has 128 buttons. Starbind knows the real one, so you only see controls you can touch.',tart:'Windows also lists this as a joystick. Starbind ignores that and uses its keys.',odd:`Starbind hasn't met this one. Windows reports ${odd.axes} moving parts, ${odd.hats} hat${odd.hats===1?'':'s'} and ${odd.buttons} buttons, so you get one tile for each.`,kbm:'Nothing to set up here.',t16:'This stick has a switch that swaps its base buttons for left-handed use. Keep it on right-handed so this picture matches.',wstick:'This stick does not twist, so rolling is on the stick while you hold the pinky lever. Foot pedals take that over if you have them.',wthr:'Starbind moves both levers together, like one throttle.',pad:'Nothing to set up here.',ps:'Nothing to set up here.'};why.vkbl=why.vkbo="Windows gives the Omni and the straight stick the same name, so tell us which one you have. It only takes a second.";
  S.innerHTML=`<div class="chk2"><div class="im"><span class="art"></span></div><div><h1>${k?odd.name:NAME[d]||P.full}</h1><p class="why">${why[d]}</p>${d==='vkbl'||d==='vkbo'?'<h2>How does the grip sit?</h2><div class="two"><button data-s="vkbl">Straight up</button><button data-s="vkbo">Tipped sideways (Omni)</button></div><h2>What does it do when you let go?</h2><div class="two"><button data-h="">Springs back to the middle</button><button data-h="1">Stays where I leave it</button></div>':''}${P.feat?'<h2>Does yours have these?</h2><ul></ul>':''}<button class="go">Done</button></div></div>`;
  const A=S.querySelector('.art'),show=h=>art(A,id,h);show();
  S.querySelectorAll('[data-h]').forEach(b=>{const on=()=>S.querySelectorAll('[data-h]').forEach(x=>x.setAttribute('aria-pressed',!!x.dataset.h===holds));on();b.onclick=()=>{holds=!!b.dataset.h;on()}});
  S.querySelectorAll('[data-s]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.s===d);b.onclick=()=>{const n=b.dataset.s;if(n===d)return;off[n]=(off[d]||[]).map(c=>(n==='vkbo'?'O':'L')+c.slice(1));delete off[d];found=found.map(x=>x===d?n:x);check(n)}});
  for(const[n,t,cs]of P.feat||[]){const has=()=>!cs.some(c=>off[id]?.includes(c)),li=el('li'),b=el('button','',`<span><b>${n}</b><small>${t}</small></span><i></i>`);b.setAttribute('role','switch');
    const set=()=>b.setAttribute('aria-checked',has());set();b.onclick=()=>{off[id]=has()?[...off[id]||[],...cs]:off[id].filter(c=>!cs.includes(c));set();show(cs)};
    b.onmouseenter=b.onfocus=()=>show(cs);b.onmouseleave=()=>show();li.append(b);S.querySelector('ul').append(li)}
  S.querySelector('.go').onclick=scan;
}
// say what had to move because this device doesn't have it
function tell(){const m=moved.filter(x=>x[0]==='fly');if(!m.length)return;const[,a,,to]=m[0],n=ACTIONS.fly[a][0];
  const c=to&&cname(to).replace(/^[A-Z](?=[a-z])/,x=>x.toLowerCase());
  toast(`Matched to your gear. ${to?`${n} now uses the ${c}`:`${n} has no control yet`}${m.length>1?`, and ${m.length-1} more moved`:''}.`)}
function start(step,g=gear,ex=extras){
  const S=$('#start');S.hidden=false;S.scrollTop=0;
  const say=(h,p)=>`<div class="hd"><h1>${h}</h1><p>${p}</p></div>`;
  if(!step){S.innerHTML=say('What do you play with?','Pick your main controls. You can add pedals and other gear next.')+'<div class="pick"></div><div class="foot"><button class="mine">Back to what we found</button></div>';S.querySelector('.mine').onclick=scan;
    for(const k in MAINS){if(MAINS[k].known)continue;const lab=MAINS[k].by||MAINS[k].n;const b=el('button','',`<span class="im ${k}">${pics(MAINS[k].pic)}</span><b>${lab}</b>`);b.onclick=()=>{off={};gone=[];byHand=1;start(1,k,k===gear?extras:[])};S.querySelector('.pick').append(b)}}
  else if(step===1){ex=ex.filter(x=>fits(x,g));
    S.innerHTML=say('Anything else on your desk?','Pick everything you use, or skip this.')+'<div class="pick ex"></div><div class="foot"><button class="mine">Back</button><button class="go"></button></div>';
    const go=S.querySelector('.go'),lab=()=>go.textContent=ex.length?'Continue':'Nothing else, continue';lab();
    for(const x in EXTRAS){if(!fits(x,g)||EXTRAS[x].known)continue;
      const b=el('button','',`<span class="im">${pics([x])}</span><b>${EXTRAS[x].n}</b><small>${EXTRAS[x].d}</small>`);b.setAttribute('aria-pressed',ex.includes(x));
      b.onclick=()=>{ex=ex.includes(x)?ex.filter(y=>y!==x):[...ex,x];b.setAttribute('aria-pressed',ex.includes(x));lab()};S.querySelector('.pick').append(b)}
    S.querySelector('.mine').onclick=()=>start(0);go.onclick=()=>start(2,g,Object.keys(EXTRAS).filter(x=>ex.includes(x)))}
  else{S.innerHTML=say('How do you want to start?','Your buttons are set up for you. Change anything you like after.')+`<div class="lay"><div class="im ${g}${MAINS[g].pic.filter(x=>!gone.includes(x)).length<2?" one":""}">${pics(MAINS[g].pic.filter(x=>!gone.includes(x)))}</div><div><ul></ul><button class="mine">Back</button></div></div>`;
    for(const l in LAYOUTS){const li=el('li'),b=el('button','',`<b>${LAYOUTS[l].n}</b><span>${LAYOUTS[l].d}</span>`);b.onclick=()=>{load(g,l,ex);place='fly';best();S.hidden=true;draw();tell()};li.append(b);S.querySelector('ul').append(li)}
    S.querySelector('.mine').onclick=()=>byHand?start(1,g,ex):scan()}
  S.querySelector('.pick button,.lay li button')?.focus({preventScroll:true,focusVisible:false});
}
$('#logo').onclick=$('#gearbtn').onclick=()=>scan();$('#undo').onclick=undo;
$('#save').onclick=()=>{const miss=Object.keys(PLACES).flatMap(p=>Object.keys(acts(p)).filter(a=>!deep(ACTIONS[p][a])&&!B[p][a]).map(a=>[p,a])),D=$('#dlg');
  D.innerHTML=`<h2>Your controls are ready</h2><p>Your old controls are backed up, so you can always go back. Next time you play, pick the Starbind profile in the game's keybinding settings.</p>${miss.length?`<p>${miss.length} ${miss.length>1?'actions still have':'action still has'} no button: ${miss.slice(0,3).map(([p,a])=>ACTIONS[p][a][0]).join(', ')}${miss.length>3?' and more':''}. You can add them any time.</p>`:''}<p>This is a preview, so nothing was changed on your PC.</p><div class="acts"><button class="btn hot">Done</button></div>`;
  D.querySelector('.btn').onclick=()=>D.close();D.showModal()};
addEventListener('resize',()=>{if($('#start').hidden)stage()});

// ---- real buttons: a keyboard or a plugged-in gamepad works in the preview where the browser allows it
const CODE={Escape:'esc',Backquote:'`',Minus:'-',Equal:'=',Backspace:'back',CapsLock:'caps',Enter:'enter',ShiftLeft:'lshift',ShiftRight:'rshift',ControlLeft:'lctrl',ControlRight:'rctrl',AltLeft:'lalt',AltRight:'ralt',Space:'space',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/'};
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(want||pick)){want=pick=null;return draw()}
  if(!$('#start').hidden||$('#dlg').open||!rig.parts.some(p=>p.id==='kb')||e.repeat||e.target.matches('input')||e.key==='Tab'||e.metaKey)return;
  if(!want&&e.target.matches('button')&&(e.code==='Enter'||e.code==='Space'))return;
  const k=CODE[e.code]||e.code.replace(/^Key|^Digit/,'').toLowerCase();if(!(k in PARTS.kb.ctl))return;
  e.preventDefault();const c=Object.keys(KEYSET).find(x=>k in KEYSET[x]&&(at(place,x)||want&&A()[want][4]==='a'));press(c||k)});
const PADB=['a','b','x','y','lb','rb','lt','rt','view','menu','ls','rs','du','dd','dl','dr'];let down={};
function poll(){let p;try{p=[...navigator.getGamepads()].find(Boolean)}catch{return}
  if(p&&(gear==='pad'||gear==='ps')&&$('#start').hidden&&!$('#dlg').open){p.buttons.forEach((b,i)=>{if(b.pressed&&!down[i]&&PADB[i]&&i!==10&&i!==11)press(PADB[i]);down[i]=b.pressed});
    [[0,'ls'],[2,'rs']].forEach(([i,c])=>{const m=Math.hypot(p.axes[i],p.axes[i+1])>.7;if(m&&!down[c])press(c);down[c]=m})}
  requestAnimationFrame(poll)}
addEventListener('gamepadconnected',poll,{once:true});
// Real gear: browsers name a stick or gamepad once you press something on it, with its maker and model numbers.
const seen=new Set;
addEventListener('gamepadconnected',({gamepad:g})=>{const m=g.id.match(/([0-9a-f]{4}).*?([0-9a-f]{4})/i),v=m?.[1].toLowerCase(),id=m&&KNOWN[v+':'+m[2].toLowerCase()];
  if($('#start').hidden||id==='tart')return;
  const d=id||(v==='054c'?'ps':g.mapping==='standard'?'pad':'odd');if(d==='odd')odd={name:g.id.replace(/\s*\(.*$/,'').slice(0,40)||'USB Joystick',axes:g.axes.length,hats:1,buttons:g.buttons.length};
  seen.add(d);if(d==='vkbl')unsure.add(d);sample='';use([...seen,...d==='pad'||d==='ps'?[]:['kbm']]);scan();toast(`Found ${d==='odd'?odd.name:NAME[d]||PARTS[d].full}.`)});
load('evoo','easy',['tart']);draw();scan();addEventListener('resize',()=>{if(!$('#start').hidden&&$('.gear'))scan()});
}
