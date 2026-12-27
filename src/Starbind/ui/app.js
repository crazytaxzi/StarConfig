{
const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
let pickMod=null;const stickish=id=>!['kb','mouse','pad','ps','tart','deck','mmo'].includes(id);
let gear='pad',extras=[],rig=null,place='fly',part=0,sel=null,pick=null,want=null,B={},past=[],hov=null,tune={},timer;
// A left stick with its springs in centres when you let go, so pushing it is a shove, not a speed you set and leave.
const PUSH=['Fly forward and back','Push or pull to move. Let go and it stops pushing.','speed throttle forward accelerate reverse strafe','Forward','a'];
let holds=false,unsure=new Set,first={};
// The game itself, once Windows has found it: its actions, what is bound now, and where. Null in an ordinary browser.
let eng=null,info={},settings={learned:{},off:{},kinds:{}};
let off={},gone=[],moved=[],found=[]; // off: controls this device doesn't have. gone: gear that isn't plugged in. moved: jobs that had to go elsewhere
const base=s=>s&&splitSlot(s)[0],held=s=>s?.endsWith('+hold');
// Jobs you keep pressed, so their button can't also do something else on a long press.
const HOLDS=new Set(['fire','fire2','boost','sprint','use','talk','aim','brake','up','down','center','horn']);
const real=(p,a)=>!eng||!LINK[p][a]||LINK[p][a].split(/[+,]/).some(r=>eng.has(r.replace('~','').replace('*','short')));
const G=()=>rig,has1=c=>rig.parts.some(q=>c in q.ctl),partOf=c=>G().parts.findIndex(p=>c in p.ctl);
let known={};const acts=p=>known[p]??=Object.fromEntries(Object.entries(ACTIONS[p]).filter(([a,x])=>(!x[5]||x[5](has1))&&(x[6]?.ways?x[6].ways.some(w=>real(p,w)):real(p,a))).map(([a,x])=>[a,p==='fly'&&a==='throttle'&&!holds&&(has1('Lpush')||has1('Opush'))?PUSH:x])),A=()=>acts(place);
const deep=x=>!!x[6]; // the long tail: listed and searchable, folded away until you want it
const cname=c=>{const[b,m]=splitSlot(c),n=G().parts[partOf(b)]?.ctl[b][0]||'';return!m?n:m==='hold'?isAxis(b)?n+' with '+rig.mod[0]:'Hold '+n:`${G().parts[partOf(m)]?.ctl[m][0]||m} + ${n}`};
const isAxis=c=>G().parts[partOf(c)].ctl[c][1]==='a';
const at=(pl,slot)=>Object.keys(B[pl]).find(a=>B[pl][a]===slot);
const linkOf=(pl,a)=>LINKS.find(l=>l[pl]===a);
const ismod=()=>rig.mod;
// give an action a control; whoever had it takes the old one
const move=(p,a,slot)=>{const o=at(p,slot),old=B[p][a];if(o===a)return;B[p][a]=slot;if(o)old?B[p][o]=old:delete B[p][o]};
const load=(g,l,ex=[])=>{known={};gear=g;extras=ex;const M=MAINS[g];rig={n:(gone.length&&g!=='wart'?'One VKB Gladiator':gone.length?PARTS[M.parts.find(p=>!gone.includes(p))].full:M.n)+(ex.length?` + ${ex.length} more`:''),mod:M.mod,parts:[...M.parts,...ex].map(p=>PARTS[p])};
  const mine=l==='keep';B=mine?Object.fromEntries(Object.keys(PLACES).map(p=>[p,{}])):structuredClone(BASE[g]);const o=LAYOUTS[l]?.o[M.lay]||{},has=s=>partOf(base(s))>=0;
  for(const p in o)for(const a in o[p])if(has(o[p][a]))move(p,a,o[p][a]);
  const taken={};if(!mine)for(const x of ex){const E=EXTRAS[x];for(const p in E.b)for(const a in E.b[p]){const now=B[p][a];
    if(taken[p+a]||E.from&&now&&rig.parts[partOf(base(now))].id!==E.from)continue;taken[p+a]=1;move(p,a,E.b[p][a])}}
  if(!mine)for(const p in FROM){const[src,m]=FROM[p];B[p]={};for(const a in m)if(B[src][m[a]])B[p][a]=B[src][m[a]]}
  if(!mine)B.float.roll=rig.parts.some(x=>x.id==='kb')?'qe':B.fly.roll;
  fit();if(!mine)for(const p of ORDER)follow(p,Object.keys(B[p]),1);fromGame();for(const p of ORDER)follow(p,Object.keys(B[p]),1);first=structuredClone(B);past=[];part=0;sel=pick=want=null};
// Drop every control the gear doesn't have, and find the nearest thing it does have for each job that sat there.
const trim=p=>{const x=off[p.id];return x?.length?{...p,ctl:Object.fromEntries(Object.entries(p.ctl).filter(([c])=>!x.includes(c)))}:p};
// ---- the same thing in the game, reached from more than one place
const ORDER=['fly','foot','drive','turret','float','mine','salvage'],SHIP=['fly','mine','salvage'];
const same=(p,a,q,b)=>MOVES[p]?.[a]||MOVES[q]?.[b]?!!MOVES[p]?.[a]&&!!MOVES[q]?.[b]&&(MOVES[p][a].v||MOVES[p][a].y)===(MOVES[q][b].v||MOVES[q][b].y):LINK[p][a]?.split('+').some(r=>LINK[q][b]?.split('+').includes(r));
const kindOf=slot=>{const id=rig.parts[partOf(base(slot))]?.id;return id==='pad'||id==='ps'?'gp':id==='kb'||id==='mouse'||id==='tart'||id==='deck'||id==='mmo'?'kb':'js'};
let twins=null;const twin=(p,a)=>{twins??={};const k=p+'.'+a;if(twins[k])return twins[k];const out=[];for(const q of ORDER)if(q!==p)for(const b in ACTIONS[q])if(!ACTIONS[q][b][6]?.ways&&!ALIAS[q][b]&&(!deep(ACTIONS[q][b])||deep(ACTIONS[p][a]))&&same(p,a,q,b))out.push([q,b]);return twins[k]=out};
// The game keeps one button per action for each kind of controller. So where two places share an action, they share its button.
function follow(p,jobs,later){for(const a of jobs){const slot=B[p][a];if(!slot)continue;
  for(const[q,b]of twin(p,a)){if(later&&ORDER.indexOf(q)<ORDER.indexOf(p))continue;if(!acts(q)[b]||B[q][b]===slot)continue;
    if(!(SHIP.includes(p)&&SHIP.includes(q))&&(!B[q][b]||kindOf(B[q][b])!==kindOf(slot)))continue;
    const was=B[q][b],o=at(q,slot);B[q][b]=slot;if(o&&o!==b){if(was&&!twin(q,o).length)B[q][o]=was;else delete B[q][o]}}}}
// Fill in what the game already has, wherever that doesn't clash with a button that is taken.
function fromGame(){if(!eng)return;
  const controls=rig.parts.flatMap(P=>Object.keys(P.ctl).map(c=>({part:P.id,c,axis:P.ctl[c][1]==='a'}))),R=eng.reader(controls,rig.mod&&(gear==='pad'||gear==='ps')?'lb':null);
  for(const p of ORDER){const A=acts(p);for(const a in A){if(B[p][a]||A[a][6]?.ways||ALIAS[p][a])continue;const M=MOVES[p]?.[a],l=LINK[p][a];if(!M&&!l||l?.[0]==='~')continue;
    const s=M?R.moving(M):l.split('+').reduce((f,r)=>f||R.button(r),null);if(s&&!at(p,s)&&partOf(base(s))>=0&&!(held(s)&&HOLDS.has(at(p,base(s)))))B[p][a]=s}}}
// A button the game uses for this job that the pictures don't show, such as one on the number pad.
const elsewhere=(p,a)=>{const l=eng&&LINK[p][a];if(!l||l[0]==='~')return'';const r=l.split('+')[0].replace('*','short');for(const t of['js','gp','kb']){const tok=eng.live(r,t).tok;if(tok&&!wordsTaken(p).has(t+'|'+tok))return say(tok)}return''};
let words=null;const wordsTaken=p=>{words??={};return words[p]??=new Set(Object.values(B[p]).map(s=>{const[c,m]=splitSlot(s),id=rig.parts[partOf(c)]?.id,w=!m&&!isAxis(c)&&eng.word(id,c);return w?w.type+'|'+w.tok:''}))};
function fit(){
  const all=rig.parts,own=c=>all.find(p=>c in p.ctl);moved=[];
  rig.parts=all.filter(p=>!gone.includes(p.id)).map(trim);
  const has=c=>rig.parts.some(p=>c in p.ctl);
  for(const p in B){const A=acts(p),lost=[];
    for(const a in B[p]){if(!A[a])delete B[p][a];else if(!has(base(B[p][a]))){lost.push([a,B[p][a]]);delete B[p][a]}}
    for(const[a,was]of lost){const axis=A[a][4]==='a',home=own(base(was)),key=a==='lift'?'updn':p==='float'&&a==='roll'?'qe':FROM[p]?BASE.kb[FROM[p][0]][FROM[p][1][a]]:BASE.kb[p]?.[a];
      const open=q=>Object.keys(q.ctl).filter(c=>(q.ctl[c][1]==='a')===axis&&!at(p,c)&&!KEYSET[c]&&c!=='mmove'&&c!=='scroll'&&c!=='trg');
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
  const old=at(place,slot),mate=at(place,held(slot)?base(slot):base(slot)+'+hold');
  if(mate&&mate!==a&&!isAxis(base(slot))&&HOLDS.has(held(slot)?mate:a)&&!splitSlot(slot)[1].match(/^[^h]/)){const h=held(slot)?mate:a;return toast(`${A()[h][0]} is a button you keep pressed, so nothing else can share it.`)}
  if(old===a){sel=base(slot);pick=want=null;return draw()}
  if(!old)return put(a,slot);
  const was=B[place][a],n=x=>A()[x][0],D=$('#dlg'),c=cname(slot);
  const o=[];
  if(was)o.push(['Swap them',`${n(old)} moves to ${cname(was)}.`,()=>{keep();B[place][old]=was;B[place][a]=slot;follow(place,[old]);done(a,slot,[])}]);
  const alt=slot+'+hold';
  const axis=isAxis(base(slot));
  if(base(slot)===slot&&(axis?ismod():!HOLDS.has(old))&&!at(place,alt))o.push([`Keep both on ${c}`,axis?`Hold ${rig.mod?.[0]} for ${n(a)}.`:`Quick press for ${n(old)}, hold for ${n(a)}.`,()=>put(a,alt)]);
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
  follow(place,[a]);words=null;
  sel=base(slot);part=partOf(sel);pick=want=null;draw();
  const t=`${cname(slot)} is now ${A()[a][0]}`;
  if(also.length){const snap=JSON.parse(past.at(-1));toast(`${t}. Also set for ${also.map(p=>PLACES[p].n.toLowerCase()).join(' and ')}.`,`Only ${PLACES[place].n.toLowerCase()}`,()=>{for(const p of also)B[p]=snap[p];draw()})}
  else toast(t+'.','Undo',undo);
}
function undo(){if(!past.length)return;B=JSON.parse(past.pop());words=null;pick=want=null;draw()}
// a key's name in the game, from the browser's
const KEYOF=e=>{const k=CODE[e.code]||e.code.replace(/^Key|^Digit/,'').toLowerCase();return KEYWORD[k]||(/^[a-z0-9]$|^f\d+$|^[lr](shift|ctrl|alt)$/.test(k)||['space','tab','enter'].includes(k)?k:({arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',home:'home',end:'end',pageup:'pgup',pagedown:'pgdn',insert:'insert',delete:'delete'})[k]||(/^numpad\d$/.test(k)?'np_'+k.slice(-1):null))};
function press(c){ // a button was clicked, or really pressed
  if(want){if((A()[want][4]==='a')!==isAxis(c))return toast(A()[want][4]==='a'?`${A()[want][0]} needs a stick or lever, not a button.`:`${A()[want][0]} needs a button, not a stick.`);return assign(want,c)}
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
  const w=Math.min((S.width-side*2)*({mouse:.86,tart:.66,box:.8,deck:.86,mmo:.6,x56t:.7}[P.id]||1),(R.height-(P.keys?20:gamepad(P)?110:0))*g.w/g.h),h=w*g.h/g.w,D=$('#dev');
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
// Which way should it work? Asked when a button is picked first and the job second.
function ways(a,click){const x=A()[a],W=x[6]?.ways?.filter(w=>A()[w]);if(!W)return click(ALIAS[place][a]||a);
  const D=$('#dlg');D.innerHTML=`<h2>${x[0]}</h2><p>What should it do?</p><div class="acts"></div>`;
  for(const w of W){const b=el('button','btn',A()[w][6].way);b.onclick=()=>{D.close();click(ALIAS[place][w]||w)};D.lastChild.append(b)}
  const k=el('button','btn','Cancel');k.onclick=()=>D.close();D.lastChild.append(k);D.showModal()}
function list(host,only,click){
  const box=el('div','list'),q=host.querySelector('#q');host.append(box);
  const L0=A(),slotOf=a=>B[place][ALIAS[place][a]||a],set=a=>L0[a][6]?.ways?L0[a][6].ways.filter(w=>L0[w]&&slotOf(w)):slotOf(a)?[a]:[];
  const shown=a=>{const S=set(a);if(S.length>1)return S.length+' buttons';if(S.length)return cname(slotOf(S[0]));for(const w of L0[a][6]?.ways||[a]){const e=elsewhere(place,w);if(e)return e}return''};
  const fits1=a=>only==null||(L0[a][6]?.ways?L0[a][6].ways.some(w=>L0[w]&&(L0[w][4]==='a')===only):(L0[a][4]==='a')===only);
  const row=(a,desc,none,cls)=>{const x=L0[a],t=shown(a),S=set(a),r=el('button','row',`<span><b>${x[0]}</b>${desc?`<small>${x[1]}${x[6]?.ways?' Choose: '+x[6].ways.filter(w=>L0[w]).map(w=>L0[w][6].way.toLowerCase()).join(', ')+'.':''}</small>`:''}</span><em class="${t?'':cls}">${t||none}</em>`);r.onclick=()=>click(a);
    const c=base(slotOf(S[0]));r.onmouseenter=()=>hover(c);r.onmouseleave=()=>hover(null);return r};
  const fill=()=>{const s=q.value.trim().toLowerCase();box.innerHTML='';
    const ok=a=>L0[a]&&fits1(a)&&(!s||s.split(/\s+/).every(w=>(L0[a].slice(0,3).join(' ')+' '+(L0[a][6]?.ways||[]).map(w=>L0[w]?.[6].way).join(' ')).toLowerCase().includes(w)));
    const free=Object.keys(L0).filter(a=>!deep(L0[a])&&!B[place][a]&&!elsewhere(place,a)&&ok(a));
    let any=0;
    for(const[n,L]of[['No button yet',free],...GROUPS[place].map(([n,L])=>[n,L.filter(a=>a in L0&&!free.includes(a)&&ok(a))])]){
      if(!L.length)continue;any=1;box.append(el('h3','',n));for(const a of L)box.append(row(a,s||only!=null,'Pick one','no'))}
    const more=(DEEP[place]||[]).map(([n,L])=>[n,L.filter(ok)]).filter(x=>x[1].length),count=more.reduce((t,x)=>t+x[1].length,0);
    if(count){any=1;if(!s)box.append(el('h3','',`${count} more ${count===1?'thing':'things'}`));
      for(const[n,L]of more){const d=el('details','more',`<summary>${n}<i>${L.length}</i></summary>`);d.open=!!s||open.has(place+n);d.ontoggle=()=>{if(!s)open[d.open?'add':'delete'](place+n)};
        for(const a of L)d.append(row(a,1,'Add','add'));box.append(d)}}
    if(!any)box.append(el('p','sub','Nothing matches. Try a simpler word, like "land" or "shoot".'));
  };q.oninput=fill;fill();
}
function panel(){
  const P=$('#panel');P.innerHTML='';
  if(want){const x=A()[want],h=el('header','',`<h2>${x[0]}</h2><p class="sub">${x[1]}</p><p class="sub" style="margin-top:18px;color:#fff">${x[4]==='a'?'Move the stick or lever':'Press the button'} you want to use, or click it in the picture.</p>${B[place][want]?`<p class="sub">Now on ${cname(B[place][want])}.</p>`:''}`);P.append(h);
    const V=x[6]?.of?A()[x[6].of][6].ways.filter(w=>A()[w]):[],b=el('div','body');
    if(V.length){b.append(el('h3','vh','What should it do?'));const u=el('div','vars');for(const w of V){const id=ALIAS[place][w]||w,sl=B[place][id],q=el('button','',ACTIONS[place][w][6].way+(sl?` <small>${cname(sl)}</small>`:''));q.setAttribute('aria-pressed',id===want);q.onclick=()=>aim(id);u.append(q)}b.append(u)}
    const k=el('button','btn','Cancel');k.onclick=()=>{want=null;draw()};b.append(k);
    if(B[place][want]){const r=el('button','btn','Remove its button');r.style.marginLeft='8px';r.onclick=()=>{keep();delete B[place][want];const n=x[0];want=null;draw();toast(`${n} has no button now.`,'Undo',undo)};b.append(r)}
    return P.append(b)}
  if(pick){const h=el('header','',`<button class="back">Back</button><h2>What should ${cname(pick)} do?</h2><input id="q" type="search" placeholder="Search, like land or shoot" aria-label="Search actions">`);h.firstChild.onclick=()=>{pick=null;draw()};P.append(h);return list(P,isAxis(base(pick)),a=>ways(a,j=>{if((A()[j][4]==='a')!==isAxis(base(pick)))return toast(isAxis(base(pick))?'That needs a button, not a stick.':'That needs a stick or lever, not a button.');assign(j,pick)}))}
  if(sel){
    const ax=isAxis(sel),h=el('header','',`<button class="back">All actions</button><h2>${cname(sel)}</h2>`);h.firstChild.onclick=()=>{sel=null;draw()};P.append(h);
    const b=el('div','body');P.append(b);
    const P0=G().parts[partOf(sel)],keysy=P0.id==='kb'||P0.id==='mouse',combos=Object.values(B[place]).filter(s=>base(s)===sel&&!/^(hold|)$/.test(splitSlot(s)[1]));if(pickMod&&base(pickMod)===sel&&!combos.includes(pickMod))combos.push(pickMod);
    for(const[lab,s]of[...ax?[['Moving it',sel],...ismod()&&!KEYSET[sel]&&sel!=='trg'&&!/^(mmove|scroll)$/.test(sel)?[[`Moving it with ${rig.mod[0]} held`,sel+'+hold']]:[]]:[['Quick press',sel],['Hold it down',sel+'+hold']],...combos.map(s=>['With '+cname(s).split(' + ')[0],s])]){
      const a=at(place,s),x=a&&A()[a],d=el('div','slot',`<span>${lab}</span><b>${x?x[0]:'Nothing yet'}</b>${x?`<p>${x[1]}</p>`:''}<div></div>`),c=el('button','btn'+(x?'':lab==='Quick press'?' hot':''),x?'Change':'Choose');
      c.onclick=()=>{pick=s;draw();if(innerWidth>900)$('#q').focus()};d.lastChild.append(c);
      if(x){const r=el('button','btn','Clear');r.onclick=()=>{keep();delete B[place][a];words=null;draw();toast(`${x[0]} has no button now.`,'Undo',undo)};d.lastChild.append(r)}
      b.append(d)}
    if(keysy&&!ax&&!MODKEYS.includes(sel)){const c=el('button','btn','Use with another key');c.onclick=()=>{const D=$('#dlg');D.innerHTML='<h2>Which key do you hold first?</h2><div class="acts"></div>';for(const m of MODKEYS){const k=el('button','btn',KEYNAMES[m]);k.onclick=()=>{D.close();pickMod=sel+'+'+m;pick=pickMod;draw()};D.lastChild.append(k)}const k=el('button','btn','Cancel');k.onclick=()=>D.close();D.lastChild.append(k);D.showModal()};b.append(c)}
    if(ax&&stickish(P0.id)){const t=tune[gear+sel]??={s:50,w:8,f:false},d=el('div','tune',`<label>How fast it reacts<input id="t1" type="range" min="0" max="100" value="${t.s}"></label><p><span>Gentle</span><span>Fast</span></p><label>Ignore small shakes<input id="t2" type="range" min="0" max="30" value="${t.w}"></label><p><span>Off</span><span>A lot</span></p><label class="chk"><input id="t3" type="checkbox" ${t.f?'checked':''}>${TWO.test(sel)?'Flip up and down':'Flip the direction'}</label>`);
      b.append(d);d.oninput=()=>{t.s=+$('#t1').value;t.w=+$('#t2').value;t.f=$('#t3').checked;t.set=1}}
    const e=el('div','else','<h3>This button in other places</h3>');
    for(const p in PLACES)if(p!==place){const a=at(p,sel),r=el('button','',`<i style="background:${PLACES[p].c}"></i><span>${PLACES[p].n}</span><b>${a?ACTIONS[p][a][0]:'Nothing yet'}</b>`);r.onclick=()=>go(p,true);e.append(r)}
    b.append(e);return}
  P.append(el('header','',`<h2>What do you want to do?</h2><p class="sub">Click an action, or click any button in the picture.</p><input id="q" type="search" placeholder="Search, like land or shoot" aria-label="Search actions">`));
  list(P,null,a=>{const W=A()[a][6]?.ways?.filter(w=>A()[w]);if(W)a=W.find(w=>B[place][ALIAS[place][w]||w])||W[0];aim(ALIAS[place][a]||a)});
}
function aim(a){want=a;const c=base(B[place][a]);if(c)part=partOf(c);sel=c||null;draw()}
function go(p,keepSel){words=null;place=p;pick=want=null;if(!keepSel){sel=null;best()}draw()}
function draw(){
  document.body.style.setProperty('--c',PLACES[place].c);document.body.style.setProperty('--d',PLACES[place].d);
  const N=$('#places');N.innerHTML='';for(const p in PLACES){const b=el('button','pl',PLACES[p].n);b.setAttribute('aria-pressed',p===place);b.onclick=()=>go(p);N.append(b)}
  $('#gearbtn').textContent=G().n;$('#undo').disabled=!past.length;stage();panel();
}

// ---- first run
const pics=l=>l.map(p=>PARTS[p]?.tiles?`<span class="nopic">No photo yet</span>`:`<img src="img/${p}_c.webp" alt="">`).join('');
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
  if(id==='pedals')return'Foot pedals';if(id==='wheel')return'Steering wheel and pedals';if(id==='box')return'Switches and buttons';
  const hats=h.size,btn=c.filter(x=>PARTS[id].ctl[x][1]!=='a'&&!(/[udlr]$/.test(x)&&h.has(x.slice(0,-1)))).length,tw=c.some(x=>/twist$/.test(x)),mini=c.some(x=>/(a1|nub|slew)$/.test(x));
  return list2([tw?'Tilts and twists':'Tilts, no twist',...mini?['mini stick']:[],`${hats} hat${hats===1?'':'s'}`,`${btn} buttons`])}
const PIC={kbm:'kb'},part4=d=>PIC[d]||d;
let odd={name:'USB Joystick',axes:4,hats:1,buttons:10};
const NAME={kbm:'Keyboard and mouse',pad:'Xbox gamepad',ps:'PlayStation gamepad'};
function use(ids){found=ids;off=structuredClone(settings.off||{});if(ids.includes('odd'))meet(odd)}
function setup(){byHand=0;gone=[];
  const has=x=>found.includes(x),L=has('vkbo')?'vkbo':'vkbl',ex=['tart','pedals','wheel','box'].filter(has);
  if(has('vkbl')||has('vkbo')||has('vkbr')){for(const x of[L,'vkbr'])if(!has(x))gone.push(x);return start(2,L==='vkbo'?'evoo':'evo',[...ex,...has('wthr')?['wthr']:[]])}
  if(has('t16'))return start(2,'t16',[...ex,...has('wthr')?['wthr']:[]]);
  if(has('wstick')||has('wthr')){gone=['wstick','wthr'].filter(x=>!has(x));return start(2,'wart',ex)}
  if(has('x56s')||has('x56t')){gone=['x56s','x56t'].filter(x=>!has(x));return start(2,'x56',ex)}
  if(has('odd'))return start(2,'odd',[...ex,...has('wthr')?['wthr']:[]]);
  if(has('pad')||has('ps'))return start(2,has('ps')?'ps':'pad',[]);
  start(2,'kb',ex)}
// Turn what Windows lists into the pictures and layouts Starbind knows.
const guess=d=>/pedal|rudder/i.test(d.name)||!d.buttons&&d.axes?'pedals':/wheel|racing|\bG(25|27|29|920|923)\b/i.test(d.name)?'wheel':d.axes<2&&d.buttons>7?'box':'odd';
let real2={};
function detect(devices){for(const d of devices)d.name=d.name.replace(/[<>&"]/g,'');eng.devices=devices;eng.number();const ids=[];real2={};
  for(const d of devices){let id=KNOWN[d.vid+':'+d.pid];
    if(!id&&(d.pad||d.vid==='054c'))id=d.vid==='054c'?'ps':'pad';
    if(!id){id=settings.kinds[d.product]||guess(d);if(id==='none')continue;if(id==='odd'&&!ids.includes('odd'))odd={name:d.name||'USB Joystick',axes:d.axes,hats:d.hats,buttons:d.buttons};
      const l=settings.learned[id];if(!l||l.product!==d.product&&!devices.some(x=>x.product===l.product))settings.learned[id]={product:d.product,c:{}}}
    if(ids.includes(id))continue;ids.push(id);real2[id]=d}
  if(ids.includes('vkbl')&&settings.omni!==false){if(settings.omni){ids[ids.indexOf('vkbl')]='vkbo';real2.vkbo=real2.vkbl}else unsure.add('vkbl')}
  const sticks=ids.some(x=>['vkbl','vkbo','vkbr','t16','wstick','wthr','x56s','x56t','odd'].includes(x));if(sticks&&ids.includes('odd')&&ids.some(x=>/^(vkb|t16|wstick|x56)/.test(x)))ids.splice(ids.indexOf('odd'),1);
  if(sticks||!ids.some(x=>x==='pad'||x==='ps'))ids.push('kbm');
  use(sticks?ids.filter(x=>x!=='pad'&&x!=='ps'):ids.includes('pad')||ids.includes('ps')?ids.filter(x=>x!=='kbm'):ids)}
const remember=()=>{settings.off=off;settings.holds=holds;HOST?.ask('settings',settings)};
const gameLine=()=>!HOST?'':info.game?`Star Citizen ${info.game.version.split('.').slice(0,3).join('.')} ${info.game.channel}`:'Star Citizen not found';
function scan(){
  const S=$('#start');S.hidden=false;S.scrollTop=0;if(!found.length)use(SAMPLES.pc[1]);
  S.innerHTML=`<div class="hd"><h1>Here's what's plugged in</h1><p>Your buttons get set up to match. Click anything that doesn't look right.</p></div><div class="gear n${found.length}"></div><div class="foot"><button class="mine">Something's missing</button><div class="try"></div><button class="go">Looks right</button></div>`;
  if(HOST){const t=S.querySelector('.try');t.append(el('span','',gameLine()));
    if(info.games?.length>1){const b=el('button','','Change');b.onclick=()=>choose('Which Star Citizen?','Each one has its own controls.',info.games.map(g=>[`${g.channel}`,g.version,()=>loadGame('game',g.folder)]));t.append(b)}
    if(!info.game||!info.actions){const b=el('button','','Find it');b.onclick=()=>loadGame('find');t.append(b)}
    if(info.now){const b=el('button','','Go back to older controls');b.onclick=older;t.append(b)}
    if(info.trouble)toast(info.trouble)}
  for(const d of found){const id=part4(d),k=d==='odd',b=el('button','',`<span class="im ${d}"><span class="art"></span></span><b>${k?odd.name:!KNOWN[Object.keys(KNOWN).find(q=>KNOWN[q]===d)]&&real2[d]?.name||NAME[d]||PARTS[d].full}</b><small>${k?'New to Starbind. '+facts('odd'):facts(d)}</small>${k||unsure.has(d)?'<em>Check this one</em>':''}`);
    b.onclick=()=>check(d);S.querySelector('.gear').append(b);b.querySelector('.art').outerHTML=pics([id]);if(d==='kbm'){const m=el('img','ms');m.src='img/mouse_c.webp';m.alt='';b.querySelector('.im').append(m)}}
  if(!HOST)for(const k in SAMPLES){const b=el('button','',SAMPLES[k][0]);b.setAttribute('aria-pressed',k===sample);b.onclick=()=>{sample=k;if(k==='odd')odd={name:'USB Joystick',axes:4,hats:1,buttons:10};use(SAMPLES[k][1]);scan()};S.querySelector('.try').append(b)}
  S.querySelector('.mine').onclick=()=>start(0);S.querySelector('.go').onclick=()=>{remember();if(HOST&&!info.actions)return toast('Starbind needs to find Star Citizen first, so it knows which controls your version has.','Find it',()=>loadGame('find'));setup()};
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
  S.querySelectorAll('[data-s]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.s===d);b.onclick=()=>{const n=b.dataset.s;settings.omni=n==='vkbo';if(n===d)return;const l=settings.learned;if(l[d]){l[n]??={product:l[d].product,c:Object.fromEntries(Object.entries(l[d].c).map(([c,x])=>[(n==='vkbo'?'O':'L')+c.slice(1),x]))}}if(real2[d])real2[n]=real2[d];off[n]=(off[d]||[]).map(c=>(n==='vkbo'?'O':'L')+c.slice(1));delete off[d];found=found.map(x=>x===d?n:x);check(n)}});
  for(const[n,t,cs]of P.feat||[]){const has=()=>!cs.some(c=>off[id]?.includes(c)),li=el('li'),b=el('button','',`<span><b>${n}</b><small>${t}</small></span><i></i>`);b.setAttribute('role','switch');
    const set=()=>b.setAttribute('aria-checked',has());set();b.onclick=()=>{off[id]=has()?[...off[id]||[],...cs]:off[id].filter(c=>!cs.includes(c));set();show(cs)};
    b.onmouseenter=b.onfocus=()=>show(cs);b.onmouseleave=()=>show();li.append(b);S.querySelector('ul').append(li)}
  if(HOST&&settings.learned[id]?.product&&real2[d]&&!KNOWN[real2[d].vid+':'+real2[d].pid]){const h=el('div','','<h2>What is it?</h2><div class="two"></div>');for(const[k,n]of[['odd','A stick'],['pedals','Pedals'],['wheel','A wheel'],['box','A button box'],['none','Leave it out']]){const b=el('button','',n);b.setAttribute('aria-pressed',k===id);b.onclick=()=>{settings.kinds[real2[d].product]=k;delete settings.learned[id];detect(eng.devices);scan()};h.lastChild.append(b)}S.querySelector('.go').before(h)}
  if(HOST&&stickish(id)&&d!=='kbm'){const b=el('button','btn','Teach Starbind its buttons');b.style.marginRight='10px';b.onclick=async()=>{await teach(Object.keys(trim(P).ctl).filter(c=>!SETS[c]).map(c=>[id,c]),true);S.hidden=false;check(d)};S.querySelector('.go').before(b)}
  S.querySelector('.go').onclick=()=>{remember();scan()};
}
function choose(h,p,L){const D=$('#dlg');D.innerHTML='<h2></h2><p></p><div class="acts"></div>';D.children[0].textContent=h;D.children[1].textContent=p;
  L.forEach(([n,t,f],i)=>{const b=el('button','btn'+(i?'':' hot'),'<span></span><small></small>');b.firstChild.textContent=n;b.lastChild.textContent=t||'';b.onclick=()=>{D.close();f?.()};D.lastChild.append(b)});
  const k=el('button','btn','Cancel');k.onclick=()=>D.close();D.lastChild.append(k);D.showModal()}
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
    for(const l of[...info.now?['keep']:[],...Object.keys(LAYOUTS)]){const Q=LAYOUTS[l]||{n:'Keep my controls',d:'Start from the buttons Star Citizen has now, and change only what you want.'},li=el('li'),b=el('button','',`<b>${Q.n}</b><span>${Q.d}</span>`);b.onclick=async()=>{if(l==='keep'){const M=MAINS[g],need=[...M.parts,...ex].filter(p=>!gone.includes(p)).flatMap(p=>Object.keys(trim(PARTS[p]).ctl).filter(c=>eng.needs(p,c,PARTS[p].ctl[c][1]==='a')&&!SETS[c]).map(c=>[p,c]));if(need.length&&!await teach(need))return}load(g,l,ex);place='fly';best();S.hidden=true;draw();tell()};li.append(b);S.querySelector('ul').append(li)}
    S.querySelector('.mine').onclick=()=>byHand?start(1,g,ex):scan()}
  S.querySelector('.pick button,.lay li button')?.focus({preventScroll:true,focusVisible:false});
}
$('#logo').onclick=$('#gearbtn').onclick=()=>scan();$('#undo').onclick=undo;
// ---- saving
// Everything picked, in the shape the engine wants. Extras you added yourself win over the everyday set when two want the same action.
function slots(){const L=[];
  for(const p of ORDER){const A=acts(p);for(const a in B[p]){if(!A[a])continue;const slot=B[p][a],c=base(slot),part=rig.parts[partOf(c)]?.id;if(!part)continue;const t=tune[gear+c]||{};
    const M=MOVES[p]?.[a],side=c.replace(/push$/,'sway'),free=M&&side!==c&&side in PARTS[part].ctl&&!at(p,side);
    L.push({place:p,job:a,slot,part,axis:isAxis(c),link:LINK[p][a]||'',moves:M,held:HOLDS.has(a),tapped:c===slot&&!!at(p,slot+'+hold'),mod:gear==='pad'||gear==='ps'?'lb':null,modPart:rig.parts[partOf(splitSlot(slot)[1])]?.id,beside:free?side:null,flip:!!t.f,curve:t.set&&t.s!==50?(t.s<50?1+(50-t.s)/50*1.5:1-(t.s-50)/100):null,deep:deep(A[a])})}}
  return L.sort((x,y)=>x.deep-y.deep)}
const cleared=()=>{const L=[];for(const p in first)for(const a in first[p])if(!B[p][a]&&LINK[p][a])L.push(...LINK[p][a].split('+').filter(r=>r[0]!=='~').flatMap(r=>r.endsWith('*')?[r.slice(0,-1)+'short',r.slice(0,-1)+'long']:[r]));return L};
const plan=()=>{const r=eng.build(slots(),cleared());r.deadzones=[];
  for(const P of rig.parts)for(const c in P.ctl){const t=tune[gear+c];if(!t?.set||t.w===8||P.ctl[c][1]!=='a')continue;const X=eng.axis(P.id,c),d=eng.device(P.id);if(X?.type==='js'&&d)for(const k of['x','y','v'])if(X[k])r.deadzones.push({product:d.product,axis:X[k].tok.split(':')[1],size:t.w/100})}
  return r};
const jobName=ref=>{for(const p of ORDER)for(const a in LINK[p])if(LINK[p][a].split('+').some(r=>r===ref||r.replace('*','short')===ref||r.replace('*','long')===ref))return ACTIONS[p][a][0];return ref.split('/')[1].replace(/^v_|_/g,' ').trim()};
function say2(h,p,hot,f,more){const D=$('#dlg');D.innerHTML='<h2></h2>';D.firstChild.textContent=h;for(const t of p.filter(Boolean)){const e=el('p');e.textContent=t;D.append(e)}const a=el('div','acts'),b=el('button','btn hot',hot);b.onclick=()=>{D.close();f?.()};a.append(b);if(more)for(const[n,g]of more){const k=el('button','btn',n);k.onclick=()=>{D.close();g?.()};a.append(k)}D.append(a);if(!D.open)D.showModal()}
async function save(){
  const miss=Object.keys(PLACES).flatMap(p=>Object.keys(acts(p)).filter(a=>!deep(ACTIONS[p][a])&&!B[p][a]&&!elsewhere(p,a)).map(a=>[p,a])),missing=miss.length?`${miss.length} ${miss.length>1?'actions still have':'action still has'} no button: ${miss.slice(0,3).map(([p,a])=>ACTIONS[p][a][0]).join(', ')}${miss.length>3?' and more':''}. You can add them any time.`:'';
  if(!HOST)return say2('Your controls are ready',[missing,'This is the sample view, so nothing was changed on your PC.'],'Done');
  let r=plan();
  if(r.missing.length&&!r.missing.every(([p,c])=>settings.learned[p]?.c[c]?.skip)){if(!await teach(r.missing.filter(([p,c])=>!settings.learned[p]?.c[c]?.skip)))return;r=plan()}
  if(!r.binds.length&&!r.options.length&&!r.deadzones.length)return say2('Nothing to save',['Star Citizen already has all of this.',missing],'Done');
  $('#save').disabled=true;
  try{const got=await HOST.ask('save',{binds:r.binds,sticks:r.sticks,options:r.options,deadzones:r.deadzones});info.now=got.now;eng.setNow(got.now);first=structuredClone(B);words=null;draw();
    const lost=[...new Set(r.taken.map(t=>jobName(t[0])))],left=r.missing.length;
    say2('Saved to Star Citizen',[`${r.binds.length} ${r.binds.length===1?'button was':'buttons were'} changed. They're ready the next time you start the game, and your old controls are backed up.`,
      lost.length&&`${lost.length===1?'This gave up its button':'These gave up their buttons'} because you gave ${lost.length===1?'it':'them'} to something else: ${lost.slice(0,5).join(', ')}${lost.length>5?` and ${lost.length-5} more`:''}.`,
      left&&`${left} ${left===1?'control was':'controls were'} left out because Starbind doesn't know which button it is yet.`,missing],'Done',null,[['Put my old controls back',()=>restore(got.backup)]])}
  catch(e){say2("That didn't save",[e.message],'Try again',save,[['Cancel']])}
  finally{$('#save').disabled=false}}
async function restore(path){try{info.now=await HOST.ask('restore',path);eng.setNow(info.now);$('#start').hidden=false;scan();toast('Your old controls are back in Star Citizen.')}catch(e){say2("That didn't work",[e.message],'Try again',()=>restore(path),[['Cancel']])}}
async function older(){const L=await HOST.ask('backups');if(!L.length)return toast('No older controls yet. Starbind keeps a copy every time you save.');choose('Go back to older controls','Starbind copies what you have now first.',L.slice(0,8).map(b=>[b.when,'',()=>restore(b.path)]))}
$('#save').onclick=save;

// ---- learning which button is which
// Makers number their buttons differently, so Starbind lights one up and listens. It remembers, so this happens once.
let ear=null;const where={};
function teach(L,again){return new Promise(done=>{
  const steps=[];for(const[p,c]of L){if(steps.some(s=>s.p===p&&s.c===c))continue;const ax=PARTS[p].ctl[c][1]==='a';if(ax&&TWO.test(c)&&PARTS[p].ctl[c][3]!=='twist')steps.push({p,c,k:'x'},{p,c,k:'y'});else steps.push({p,c,k:ax?'v':''})}
  const by=[...new Set(steps.map(s=>s.p))];steps.sort((a,b)=>by.indexOf(a.p)-by.indexOf(b.p));
  const S=$('#start'),was=S.hidden;let i=0,deaf=0,from={},wait;S.hidden=false;S.scrollTop=0;
  const got=p=>settings.learned[p]??={product:null,c:{}};if(again)for(const[p,c]of L)delete got(p).c[c];
  const end=ok=>{ear=null;clearTimeout(wait);S.innerHTML='';S.hidden=was;eng.learned=settings.learned;words=null;remember();done(ok)};
  const ask=()=>{if(i>=steps.length)return end(true);const s=steps[i],P=PARTS[s.p],n=P.ctl[s.c][0],twist=P.ctl[s.c][3]==='twist',side=P.ctl[s.c][3]==='side';from={...where};
    S.innerHTML=`<div class="chk2 teach"><div class="im"><span class="art"></span></div><div><p class="why">${P.full||P.n}, ${i+1} of ${steps.length}</p><h1></h1><p class="why"></p><div class="bar"><i style="width:${i/steps.length*100}%"></i></div><button class="go">Skip this one</button><button class="mine">Stop</button></div></div>`;
    const low=/^(Omni|Tartarus|[A-Z]\d|L3|R3)/.test(n)?n:n[0].toLowerCase()+n.slice(1),the=low.replace(/ (tilt|press)$/,'');
    S.querySelector('h1').textContent=!s.k?/ press$/.test(n)?`Press the ${the} straight in`:/full pull/.test(n)?'Pull that trigger all the way':/ (up|down|left|right|forward|back)$/.test(n)?`Push the ${low}`:/trigger$/i.test(n)?`Pull the ${low}`:`Press the ${low}`:s.k==='x'?`Push the ${the} to the right`:s.k==='y'?'Now push it forward, away from you':twist?'Twist it to the right':side?'Push it to the right':/push$/.test(s.c)?'Push it forward, away from you':/rudder/.test(s.c)?'Push the right pedal':/toe$/.test(s.c)?`Press the ${low} down`:`Move the ${low} all the way forward or up`;
    S.querySelectorAll('.why')[1].textContent=i?'':'Starbind lights up each control and learns which one it is. You only do this once.';
    art(S.querySelector('.art'),s.p,[s.c]);S.querySelector('.go').onclick=()=>{got(s.p).c[s.c]??={skip:1};i++;if(s.k==='x')i++;ask()};S.querySelector('.mine').onclick=()=>end(false)};
  const took=(p,c,v)=>Object.entries(got(p).c).some(([d,x])=>(d!==c||typeof x==='object')&&(x===v||x?.key&&x.key===v?.key||typeof x==='object'&&['x','y','v'].some(k=>x[k]?.[0]===v)));
  const next=()=>{i++;deaf=Date.now()+450;wait=setTimeout(ask,120)};
  ear=(id,control,value,key)=>{const s=steps[i];if(!s||Date.now()<deaf)return;
    const g=got(s.p);if(!key){const d=eng.devices.find(d=>d.id===id),kn=d&&KNOWN[d.vid+':'+d.pid],twinId=s.p==='vkbo'?'vkbl':s.p;if(!d||kn&&kn!==twinId&&!(kn==='tart')||!kn&&g.product&&g.product!==d.product&&eng.devices.some(x=>x.product===g.product))return;if(kn==='tart')return;g.product=d.product}
    if(key){if(s.k||!PARTS[s.p].keys||took(s.p,s.c,{key}))return;g.c[s.c]={key};return next()}
    const btn=/^(button|hat)/.test(control);
    if(!s.k){if(!btn||!value||took(s.p,s.c,control))return;g.c[s.c]=control;return next()}
    if(btn)return;const a=id+control;if(!(a in from)){from[a]=value;return}
    if(Math.abs(value-from[a])<.5||took(s.p,s.c,control))return;
    (typeof g.c[s.c]==='object'&&!g.c[s.c].skip?g.c[s.c]:g.c[s.c]={})[s.k]=[control,Math.sign(value-from[a])];next()};
  ask()})}
addEventListener('resize',()=>{if($('#start').hidden)stage()});

// ---- real buttons: a keyboard or a plugged-in gamepad works in the preview where the browser allows it
const CODE={Escape:'esc',Backquote:'`',Minus:'-',Equal:'=',Backspace:'back',CapsLock:'caps',Enter:'enter',ShiftLeft:'lshift',ShiftRight:'rshift',ControlLeft:'lctrl',ControlRight:'rctrl',AltLeft:'lalt',AltRight:'ralt',Space:'space',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/'};
addEventListener('keydown',e=>{
  if(ear&&$('#start').hidden===false){if(e.repeat)return;const k=KEYOF(e);if(k&&document.querySelector('.teach')){e.preventDefault();ear(null,null,1,k)}return}
  if(e.key==='Escape'&&(want||pick)){want=pick=null;return draw()}
  if(!$('#start').hidden||$('#dlg').open||!rig.parts.some(p=>p.id==='kb')||e.repeat||e.target.matches('input')||e.key==='Tab'||e.metaKey)return;
  if(!want&&e.target.matches('button')&&(e.code==='Enter'||e.code==='Space'))return;
  const k=CODE[e.code]||e.code.replace(/^Key|^Digit/,'').toLowerCase();if(!(k in PARTS.kb.ctl))return;
  e.preventDefault();const c=Object.keys(KEYSET).find(x=>k in KEYSET[x]&&(at(place,x)||want&&A()[want][4]==='a'));press(c||k)});
const PADB=['a','b','x','y','lb','rb','lt','rt','view','menu','lsp','rsp','du','dd','dl','dr'];let down={};
function poll(){let p;try{p=[...navigator.getGamepads()].find(Boolean)}catch{return}
  if(p&&(gear==='pad'||gear==='ps')&&$('#start').hidden&&!$('#dlg').open){p.buttons.forEach((b,i)=>{if(b.pressed&&!down[i]&&PADB[i])press(PADB[i]);down[i]=b.pressed});
    [[0,'ls'],[2,'rs']].forEach(([i,c])=>{const m=Math.hypot(p.axes[i],p.axes[i+1])>.7;if(m&&!down[c])press(c);down[c]=m})}
  requestAnimationFrame(poll)}
addEventListener('gamepadconnected',poll,{once:true});
// Sticks, throttles and the rest arrive from Windows, already in the game's words.
function heard({id,control,value}){const btn=/^(button|hat)/.test(control);
  if(ear)ear(id,control,value);if(!btn)where[id+control]=value;
  if(ear||!$('#start').hidden||$('#dlg').open||!rig)return;
  const n=eng.nums[id],tok=`${n}:${control}`;
  if(btn){if(!value)return;for(const P of rig.parts)for(const c in P.ctl)if(P.ctl[c][1]!=='a'&&!['kb','mouse'].includes(P.id)&&eng.word(P.id,c)?.tok===tok)return press(c);if(want)toast("Starbind hasn't learned that button yet. Click it in the picture instead.");return}
  if(!want||A()[want][4]!=='a'||Math.abs(value)<.7)return;
  for(const P of rig.parts)for(const c in P.ctl)if(P.ctl[c][1]==='a'&&stickish(P.id)){const X=eng.axis(P.id,c);if(X&&['x','y','v'].some(k=>X[k]?.tok===tok))return press(c)}}
function take(x){if(!x)return;info=x;settings={learned:{},off:{},kinds:{},...x.settings};settings.learned??={};holds=!!settings.holds;eng=new Engine(x.actions?x:null,x.devices,settings.learned);known={};detect(x.devices);scan()}
async function loadGame(ask,w){try{const x=await HOST.ask(ask,w);take(x)}catch(e){say2("That didn't work",[e.message],'OK')}}
if(HOST){HOST.on('input',heard);HOST.on('devices',d=>{if(!eng)return;if(!$('#start').hidden&&!ear&&!$('.chk2')){detect(d);scan()}else{eng.devices=d;eng.number()}});
  $('#start').innerHTML='<div class="hd"><h1>Looking at your controllers</h1><p>The first time takes a little longer, while Starbind reads the controls your version of the game has.</p></div>';
  HOST.ask('start').then(x=>{take(x);HOST.ask('ready',!!document.querySelector('#start .gear button'))}).catch(e=>{say2("Starbind couldn't start",[e.message],'Try again',()=>location.reload());HOST.ask('ready',e.message)})}
else scan();
// for the checks in tests/
globalThis.starbind={get B(){return B},set B(b){B=b;words=null},get rig(){return rig},get eng(){return eng},get settings(){return settings},set gone(g){gone=g},load,plan,take,acts,put:(p,a,s)=>{place=p;known={...known};put(a,s)},heard,teach,cname,elsewhere,setOff:o=>{off=o},scan,twin,HOLDS,press,want:a=>{want=a}};
}
