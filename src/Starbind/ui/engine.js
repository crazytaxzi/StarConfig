// Turns "this job on this button" into the game's own entries, and back again.
// Everything here works on plain data, so it can be checked without a window or a game.

// ---- the game's words for each control
const KEYWORD={esc:'escape','`':'tilde','-':'minus','=':'equals',back:'backspace',caps:'capslock','[':'lbracket',']':'rbracket','\\':'backslash',';':'semicolon',"'":'apostrophe',',':'comma','.':'period','/':'slash'};
const MOUSEWORD={m1:'mouse1',m2:'mouse2',wheel:'mouse3',m4:'mouse4',m5:'mouse5'};
const PADWORD={a:'a',b:'b',x:'x',y:'y',lb:'shoulderl',rb:'shoulderr',lt:'triggerl_btn',rt:'triggerr_btn',view:'back',menu:'start',du:'dpad_up',dd:'dpad_down',dl:'dpad_left',dr:'dpad_right',lsp:'thumbl',rsp:'thumbr'};
const PADAXIS={ls:['thumblx','thumbly'],rs:['thumbrx','thumbry']};
const MODKEYS=['lalt','ralt','lctrl','rctrl','lshift','rshift'];
// Pairs and sets of buttons that act as one movement: less/more sideways, less/more upward.
const SETS={wasd:{l:'a',r:'d',u:'w',d:'s'},twasd:{l:'g12',r:'g14',u:'g8',d:'g13'},qe:{l:'q',r:'e'},updn:{u:'space',d:'lctrl'},trg:{u:'rt',d:'lt'}};
const TWO=/tilt$|^ls$|^rs$|nub$|a1$|slew$|^mmove$|^wturn$/;
// Button numbers the makers print in their manuals. Movements still get taught, because which way is forward differs.
const hatNums=(k,a)=>Object.fromEntries(['u','r','d','l'].map((d,i)=>[k+d,'button'+(a+i)])),hatOne=k=>({[k+'u']:'hat1_up',[k+'r']:'hat1_right',[k+'d']:'hat1_down',[k+'l']:'hat1_left'});
const numbered=(k,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>[k+(i+1),'button'+(i+1)]));
const PRINTED={t16:{...numbered('Tb',16),...hatOne('That')},
 wstick:{...numbered('Wb',6),...hatNums('Wtms',7),...hatNums('Wdms',11),...hatNums('Wcms',15),Wcmsc:'button19',...hatOne('Wtrim')},
 wthr:{...numbered('Hb',32),Hmicc:'button2',...hatNums('Hmic',3),...hatOne('Hcoolie')}};

const splitSlot=s=>{const i=s.indexOf('+',1);return i<0?[s,'']:[s.slice(0,i),s.slice(i+1)]};
const tidy=t=>{t=t.trim();if(!t.includes('+'))return t;const p=t.split('+'),m=p.filter(x=>MODKEYS.includes(x)||x==='shoulderl'&&p.length>1&&p.at(-1)!==x),r=p.filter(x=>!m.includes(x));return[...m,...r].join('+')};

class Engine{
  // game: {actions, now:{binds,sticks}}; devices: what's plugged in; learned: which real button is which, per part
  constructor(game,devices=[],learned={}){this.actions=game?.actions||{};this.learned=learned;this.devices=devices;this.setNow(game?.now)}
  setNow(now){this.binds={};this.sticks=now?.sticks||[];for(const b of now?.binds||[])this.binds[`${b.map}/${b.action}|${b.type}`]??=b;this.number()}
  // The game calls sticks js1 to js8. A stick keeps the number the game's file already gave it.
  number(){const id=p=>p?.match(/\{[^}]*\}/)?.[0].toUpperCase(),used=new Set;this.nums={};this.fresh={};
    const sticks=this.devices.filter(d=>!d.pad);
    for(const d of sticks){const s=this.sticks.find(s=>s.product&&id(s.product)===id(d.product)&&!used.has(s.n));if(s){this.nums[d.id]=s.n;used.add(s.n)}}
    for(const d of sticks)if(!this.nums[d.id])for(let n=1;n<=8;n++)if(!used.has(n)&&!this.sticks.some(s=>s.n===n&&s.product)){this.nums[d.id]=n;used.add(n);this.fresh[n]=d.product;break}}
  // The device behind a picture: found by its maker and model, or by which one was used when it was taught.
  device(part){const l=this.learned[part],id=part==='vkbo'?'vkbl':part;return this.devices.find(d=>KNOWN[d.vid+':'+d.pid]===id)||l&&this.devices.find(d=>d.product===l.product)}
  has(ref){const[m,a]=full(ref);return!!this.actions[m]?.[a]}
  def(ref,type){const[m,a]=full(ref),x=this.actions[m]?.[a];if(!x)return'';const t=tidy({kb:x.k,gp:x.g,js:x.j}[type]||'');return t&&type==='js'?'1:'+t:t}
  mode(ref){const[m,a]=full(ref);return this.actions[m]?.[a]?.m||''}
  // What the game would react to right now: the player's own change, or else the button it came with.
  live(ref,type){const b=this.binds[full(ref).join('/')+'|'+type];if(!b)return{tok:this.def(ref,type),mode:this.mode(ref),own:false};
    const m=b.input.match(/^[a-z]+(\d*)_(.*)$/),t=tidy(m?.[2]||'');return{tok:t&&type==='js'?`${m[1]}:${t}`:t,mode:b.mode||(b.tap==='2'?'double_tap':this.mode(ref)),own:true}}

  // ---- one control's word. {type,tok} or null when it hasn't been taught yet
  word(part,c){
    if(part==='kb')return{type:'kb',tok:KEYWORD[c]||c};
    if(part==='mouse')return MOUSEWORD[c]?{type:'kb',tok:MOUSEWORD[c]}:null;
    if(part==='pad'||part==='ps')return PADWORD[c]?{type:'gp',tok:PADWORD[c]}:null;
    const got=this.learned[part]?.c?.[c]||PRINTED[part]?.[c];if(!got)return null;
    if(typeof got==='object'&&got.key)return{type:'kb',tok:got.key};
    const d=this.device(part),n=d&&this.nums[d.id];return n&&typeof got==='string'?{type:'js',tok:`${n}:${got}`}:null}
  // A stick or lever: {type, x:{tok,s}, y:{tok,s}} or {type, v:{tok,s}}. s is -1 when right or forward makes the number go down.
  axis(part,c){
    if(part==='mouse')return c==='mmove'?{type:'kb',mouse:1,x:{tok:'maxis_x',s:1},y:{tok:'maxis_y',s:1}}:c==='scroll'?{type:'kb',mouse:1,v:{tok:'maxis_z',s:1}}:null;
    if(PADAXIS[c]&&(part==='pad'||part==='ps'))return{type:'gp',x:{tok:PADAXIS[c][0],s:1},y:{tok:PADAXIS[c][1],s:1}};
    const got=this.learned[part]?.c?.[c],d=this.device(part),n=d&&this.nums[d.id];if(!got||!n||typeof got!=='object'||got.key)return null;
    const o={type:'js',n};for(const k of['x','y','v'])if(got[k])o[k]={tok:`${n}:${got[k][0]}`,s:got[k][1]};return o}
  needs(part,c,isAxis){if(['kb','mouse','pad','ps'].includes(part))return false;if(SETS[c])return Object.values(SETS[c]).some(k=>!this.word(part,k));return isAxis?!this.axis(part,c):!this.word(part,c)}

  // ---- everything the picked buttons mean for the game's file
  // slots: [{place,job,slot,part,axis,link,moves,held,tapped,flip,curve}] in order of importance
  build(slots,cleared=[]){
    const out=new Map,opts=new Map,missing=[];
    const set=(ref,type,tok,mode,s)=>{if(!this.has(ref))return;const k=full(ref).join('/')+'|'+type;if(!out.has(k))out.set(k,{ref,type,tok,mode:mode||null,place:s.place,job:s.job})};
    const late=[];
    // An action with a button of its own keeps it, even where a bigger job, like Fire, would bring it along.
    const own=new Set(slots.filter(s=>s.link&&!s.moves&&!s.axis&&!s.link.includes('+')).map(s=>s.link+'|'+this.word(s.part,splitSlot(s.slot)[0])?.type));
    for(const s of slots){
      const[c,suf]=splitSlot(s.slot);
      if(s.moves)this.move(s,c,suf,set,opts,missing,late);
      else if(s.axis){const A=this.axis(s.part,c);if(!A){missing.push([s.part,c]);continue}
        const L=(s.link.startsWith('~')?s.link.slice(1):'').split(',').filter(Boolean),pre=this.pre(s,suf);
        if(A.v&&L[0])set(L[0],A.type,pre+A.v.tok,null,s);else{if(L[0]&&A.x)set(L[0],A.type,pre+(L.length>1?A.x:A.y).tok,null,s);if(L[1]&&A.y)set(L[1],A.type,pre+A.y.tok,null,s)}}
      else{const w=this.word(s.part,c);if(!w){missing.push([s.part,c]);continue}
        const hold=suf==='hold',mod=suf&&!hold?this.pre(s,suf):'';
        for(let ref of s.link.split('+')){
          if(ref.startsWith('~')||s.link.includes('+')&&own.has(ref+'|'+w.type))continue;
          const name=ref.split('/')[1];
          // the game keeps separate jump and crouch entries for gamepads
          if(/^gp_/.test(name)?w.type!=='gp':w.type==='gp'&&s.link.includes('/gp_'+name))continue;
          let mode=null;const long=ref.endsWith('*');if(long)ref=ref.slice(0,-1)+(hold?'long':'short');
          else if(hold){if(!/^(delayed|hold)/.test(this.mode(ref)))mode=s.held?'delayed_hold':'delayed_press'}
          else if(s.tapped&&!s.held&&!/tap/.test(this.mode(ref)))mode='tap';
          set(ref,w.type,mod?w.type==='js'?w.tok.replace(':',':'+mod):mod+w.tok:w.tok,mode,s)}}
    }
    for(const f of late)f();
    // Take a button away from anything else that would answer to it at the same time.
    const taken=[];
    for(const p in TOGETHER){const used=new Map;for(const o of out.values())if(o.place===p||TOGETHER[p].includes(o.ref.split('/')[0])){const k=o.type+'|'+o.tok;(used.get(k)||used.set(k,[]).get(k)).push(o)}
      for(const m of TOGETHER[p])for(const a in this.actions[MAPS[m]]||{}){if(!this.actions[MAPS[m]][a].l)continue;
        for(const type of['kb','gp','js']){const ref=m+'/'+a,k=MAPS[m]+'/'+a+'|'+type;if(out.has(k))continue;const now=this.live(ref,type);if(!now.tok)continue;
          const by=(used.get(type+'|'+now.tok)||[]).filter(o=>o.tok);if(!by.length)continue;
          if(by.some(o=>{const d=this.def(o.ref,type);return d&&d===this.def(ref,type)}))continue; // the game itself shares this one
          const long=x=>/^(delayed|hold)/.test(x||''),tap=x=>/tap/.test(x||'');
          if(by.every(o=>{const om=o.mode||this.mode(o.ref);return tap(om)&&long(now.mode)||long(om)&&tap(now.mode)}))continue;
          out.set(k,{ref,type,tok:'',mode:null,place:p,job:by[0].job});taken.push([ref,type,by[0].place,by[0].job])}}}
    for(const ref of cleared)for(const type of['kb','gp','js']){const k=full(ref).join('/')+'|'+type;if(!out.has(k)&&this.has(ref)&&this.live(ref,type).tok)out.set(k,{ref,type,tok:'',mode:null})}
    // Only what differs from the file goes in.
    const binds=[];
    for(const o of out.values()){const now=this.live(o.ref,o.type),own=this.binds[full(o.ref).join('/')+'|'+o.type];
      if(now.tok===o.tok&&(own?(own.mode||null)===o.mode&&!own.tap:!o.mode))continue;
      const[map,action]=full(o.ref);binds.push({map,action,type:o.type,input:this.input(o),mode:o.mode})}
    const nums=new Set([...out.values()].filter(o=>o.type==='js'&&o.tok).map(o=>+o.tok.split(':')[0]));
    return{binds,sticks:[...nums].filter(n=>this.fresh[n]).map(n=>({n,product:this.fresh[n]})),options:[...opts.values()],missing:[...new Map(missing.map(m=>[m.join(),m])).values()],taken,all:out}}
  input({type,tok}){if(type==='js')return tok?`js${tok.replace(':','_')}`:'js1_ ';if(type==='gp')return'gp1_'+(tok||' ');return(/(^|\+)m(ouse\d|wheel|axis)/.test(tok)?'mo1_':'kb1_')+(tok||' ')}
  pre(s,suf){if(!suf)return'';if(suf==='hold')suf=s.mod;if(!suf)return'';const w=this.word(s.modPart||s.part,suf);return w?w.tok.replace(/^\d+:/,'')+'+':''}
  move(s,c,suf,set,opts,missing,late){
    const M=s.moves,put=(ax,type,tok,d,A)=>{const X=AXES[ax],list=X[0].split('/')[0];
      if(A?.mouse){if(!X[5]||X[5]==='-')return;return set(list+'/'+X[5],'kb',tok,null,s)}
      set(X[0],type,tok,null,s);
      if(type==='js'&&this.has(X[0])){const o={n:A.n,option:X[3],invert:(X[4]===-1?d.s>0:d.s<0)!==!!s.flip};if(s.curve)o.exponent=s.curve;const k=o.n+o.option;if(!opts.has(k))opts.set(k,o)}};
    const keys=(ax,less,more)=>{const X=AXES[ax],list=X[0].split('/')[0];if(X[1])for(const[a,k]of[[X[1],less],[X[2],more]]){const w=this.word(s.part,k);if(!w){missing.push([s.part,k]);continue}set(list+'/'+a,w.type,w.tok,null,s)}};
    // speed on a two-way stick also slides, unless sliding has its own control
    const weak=k=>k==='x'&&M.x==='side'&&M.y==='ahead'?f=>late.push(f):f=>f();
    const S=SETS[c];
    if(S){const up=M.y&&S.u?'y':0,across=M.x&&S.l?'x':0;
      if(up)keys(M.y,S.d,S.u);if(across)weak('x')(()=>keys(M.x,S.l,S.r));
      if(!up&&!across&&M.v)S.u?keys(M.v,S.d,S.u):keys(M.v,S.l,S.r);return}
    const A=this.axis(s.part,c);if(!A){missing.push([s.part,c]);return}
    const js=A.type==='js',tk=d=>js&&suf?d.tok.replace(':',':'+this.pre(s,suf)):this.pre(s,suf)+d.tok;
    if(A.v){const ax=M.v||M.y||M.x;put(ax,A.type,tk(A.v),A.v,A);
      if(s.beside&&M.x&&M.y){const B=this.axis(s.part,s.beside);B?weak('x')(()=>put(M.x,A.type,tk(B.v),B.v,B)):missing.push([s.part,s.beside])}}
    else{if(M.y)put(M.y,A.type,tk(A.y),A.y,A);if(M.x)weak('x')(()=>put(M.x,A.type,tk(A.x),A.x,A));if(!M.x&&!M.y)put(M.v,A.type,tk(A.x),A.x,A)}}

  // ---- the other way: which button has this job in the game now
  // controls: [{part,c,axis}] of everything on the desk
  reader(controls,mod){
    const words=new Map,axes=[];
    for(const{part,c,axis}of controls){if(axis)axes.push([part,c]);else{const w=this.word(part,c);if(w&&!words.has(w.type+'|'+w.tok))words.set(w.type+'|'+w.tok,c)}}
    const button=(ref)=>{for(const type of['js','gp','kb']){const now=this.live(ref.replace('*','short'),type);if(!now.tok)continue;
        const cut=now.tok.lastIndexOf('+'),n=now.tok.match(/^\d+:/)?.[0]||'',main=cut<0?now.tok:n+now.tok.slice(cut+1),c=words.get(type+'|'+main);if(!c)continue;
        const m=cut<0?'':now.tok.slice(n.length,cut);if(!m)return/^delayed/.test(now.mode)?c+'+hold':c;
        const k=words.get(type+'|'+n+m);if(k)return c+'+'+k}return null};
    const same=(ref,type,tok)=>this.live(ref,type).tok===tok;
    const moving=M=>{for(const pass of['js','gp','kb'])for(const[part,c]of axes){const S=SETS[c];
        if(S){const ax=M.y&&S.u?M.y:M.x&&S.l?M.x:M.v,X=AXES[ax];if(!X?.[1])continue;const l=X[0].split('/')[0],a=this.word(part,S.d&&(ax===M.y||S.u&&ax===M.v)?S.d:S.l),b=this.word(part,S.u&&(ax===M.y||ax===M.v)?S.u:S.r);
          if(a&&b&&a.type===pass&&same(l+'/'+X[1],a.type,a.tok)&&same(l+'/'+X[2],b.type,b.tok))return c;continue}
        const A=this.axis(part,c);if(!A||A.type!==pass)continue;const hit=(ax,d,pre='')=>{if(!ax||!d)return false;const X=AXES[ax],ref=A.mouse?X[5]&&X[5]!=='-'?X[0].split('/')[0]+'/'+X[5]:null:X[0];return ref&&same(ref,A.type,pre+d.tok)};
        const pre=mod&&A.type==='gp'?this.word(part,mod)?.tok+'+':'';
        for(const[q,t]of[['',''],...pre?[[pre,'+hold']]:[]]){if(A.v?hit(M.v||M.y,A.v,q):hit(M.y||M.x,M.y?A.y:A.x,q))return c+t}
        if(A.mouse&&A.x&&M.x&&AXES[M.x][5]==='-')return c}
      return null};
    return{button,moving}}
}
const full=ref=>{const i=ref.indexOf('/');return[MAPS[ref.slice(0,i)]||ref.slice(0,i),ref.slice(i+1)]};
// The game's word for a button, for people. Used for keys the picture doesn't show.
const SAY={np_:'Number pad ',mwheel_up:'Mouse wheel up',mwheel_down:'Mouse wheel down',lbracket:'[',rbracket:']',escape:'Esc',lalt:'Left Alt',ralt:'Right Alt',lctrl:'Left Ctrl',rctrl:'Right Ctrl',lshift:'Left Shift',rshift:'Right Shift',divide:'/',multiply:'*',add:'+',subtract:'-',period:'.',comma:',',pgup:'Page Up',pgdn:'Page Down',up:'Up arrow',down:'Down arrow',left:'Left arrow',right:'Right arrow',shoulderl:'Left bumper',shoulderr:'Right bumper',triggerl_btn:'Left trigger',triggerr_btn:'Right trigger',back:'View button',start:'Menu button',dpad_up:'D-pad up',dpad_down:'D-pad down',dpad_left:'D-pad left',dpad_right:'D-pad right',thumbl:'Left stick press',thumbr:'Right stick press',maxis_x:'Mouse left and right',maxis_y:'Mouse up and down',maxis_z:'Mouse wheel'};
const say=tok=>tok.replace(/^(\d+):/,'Stick $1 ').split('+').map(t=>t.startsWith('np_')?SAY.np_+(SAY[t.slice(3)]||t.slice(3)):SAY[t]||(t.length<4&&!/^\s/.test(t)?t.toUpperCase():t.replace(/_/g,' ').replace(/(button|mouse|hat|slider)(\d)/,'$1 $2').replace(/^./,x=>x.toUpperCase()))).join(' + ');

// ---- talking to the Windows side. In an ordinary browser there is none, and the screens run on samples.
const HOST=globalThis.chrome?.webview?(()=>{let n=0;const wait=new Map,hear={};
  chrome.webview.addEventListener('message',({data:m})=>{if(m.ev)return hear[m.ev]?.(m.data);const w=wait.get(m.id);wait.delete(m.id);m.error!=null?w?.[1](new Error(m.error)):w?.[0](m.ok)});
  return{ask:(ask,w)=>new Promise((yes,no)=>{wait.set(++n,[yes,no]);chrome.webview.postMessage({id:n,ask,with:w??null})}),on:(e,f)=>hear[e]=f}})():null;
