// Checks the screens' logic without a window: every controller, every starting layout, and what would be saved.
//   node screens.js                 uses a stand-in for the game's list, made from links.js
//   node screens.js actions.json    uses a real one (Starbind keeps one in %LocalAppData%\Starbind)
const vm=require('vm'),fs=require('fs'),path=require('path'),ui=path.join(__dirname,'..','Starbind','ui');
const stub=()=>{const f=function(){};return new Proxy(f,{get:(t,k)=>k in t?t[k]:k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?undefined:k==='length'?0:k==='hidden'?true:(t[k]=stub()),set:(t,k,v)=>(t[k]=v,true),apply:()=>stub(),construct:()=>stub()})};
const document={querySelector:()=>stub(),querySelectorAll:()=>[],createElement:()=>stub(),createElementNS:()=>stub(),body:stub()};
const c=vm.createContext({console,structuredClone,document,innerWidth:1400,innerHeight:900,setTimeout:()=>0,clearTimeout(){},addEventListener(){},requestAnimationFrame(){},navigator:{getGamepads:()=>[]},getComputedStyle:()=>stub()});
const src=['geo','links','data','more','engine','app'].map(f=>fs.readFileSync(path.join(ui,f+'.js'),'utf8')).join('\n');
c.REAL=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')):null;
c.fail=[];
vm.runInContext(src+`
const S=globalThis.starbind,bad=(w,m)=>fail.push(w+': '+m);
// ---- every name Starbind uses
const refs=new Set;for(const p in LINK)for(const a in LINK[p])for(const r of LINK[p][a].split(/[+,]/)){const t=r.replace('~','');t.endsWith('*')?['short','long'].forEach(e=>refs.add(t.replace('*',e))):refs.add(t)}
for(const x of Object.values(AXES)){const m=x[0].split('/')[0];refs.add(x[0]);for(const b of[x[1],x[2],x[5]])if(b&&b!=='-')refs.add(m+'/'+b)}
let game=REAL;
if(!game){game={};for(const r of refs){const[m,a]=full(r);(game[m]??={})[a]={k:'',g:'',j:'',m:'',l:true}}
 const set=(r,k,g,m='',j='')=>Object.assign(game[full(r)[0]][full(r)[1]],{k,g,m,j});
 set('mv/v_afterburner','lshift','thumbl','all','button8');set('mv/v_space_brake','x','');set('mv/v_strafe_trim_reset_short','x','','tap');set('mv/v_toggle_landing_system','n','dpad_down','tap');set('mv/v_autoland','n','dpad_down','delayed_press');set('mv/v_atc_request','lalt+n','','tap');
 set('adv/v_target_cycle_subitem_fwd','r','','tap');set('gen/v_flightready','ralt+r','','press');set('li/v_lights','l','','press');set('gun/v_weapon_preset_attack','mouse1','triggerr_btn','all','button1');set('mis/v_weapon_toggle_launch_missile','mouse1','triggerr_btn','press','button1');set('seat/v_toggle_all_doors','k','','tap');set('mv/v_yaw','','thumblx','','x');set('mv/v_pitch','','thumbry','','y');set('mv/v_strafe_up','space','','','button9');set('mv/v_strafe_down','lctrl','','','button10');set('opt/foip_pushtotalk','np_add','','hold');set('pc/pc_interaction_mode','f','shoulderr');set('mv/v_yaw_mouse','maxis_x','');set('mv/v_pitch_mouse','maxis_y','');set('p/reload','r','x','tap');set('p/moveforward','w','','hold')}
const gone=[...refs].filter(r=>{const[m,a]=full(r);return!game[m]?.[a]});if(gone.length)bad('names the game does not have',gone.join(' '));
if(REAL){const all=Object.entries(game).flatMap(([m,x])=>Object.entries(x).filter(([,q])=>q.l).map(([a])=>m+'/'+a)),mine=new Set([...refs].map(r=>full(r).join('/')));const un=all.filter(a=>!mine.has(a));console.log(all.length+' actions in the game, '+(all.length-un.length)+' reachable. Not offered: '+un.join(' '))}

// ---- pretend every stick has been taught
const guid=(p,v)=>'  {'+p+v+'-0000-0000-0000-504944564944}',devs=[],learned={};
for(const[id,part]of Object.entries(KNOWN)){const[v,p]=id.split(':');devs.push({id:part,name:part,product:part+guid(p,v),vid:v,pid:p,pad:false,axes:6,buttons:32,hats:1})}
for(const part of['odd','box','pedals','wheel'])devs.push({id:part,name:part,product:part+guid(part.length+'000','ABCD'),vid:'abcd',pid:part.length+'000',pad:false,axes:4,buttons:20,hats:1});
for(const part in PARTS){if(['kb','mouse','pad','ps'].includes(part))continue;const L=learned[part]={product:devs.find(d=>d.id===part)?.product,c:{}};let b=0,x=0;const ax=['x','y','z','rotx','roty','rotz','slider1','slider2','a9','a10'],keys=Array.from({length:40},(_,i)=>'np_'+part+i);
 for(const q in PARTS[part].ctl){if(SETS[q])continue;if(PARTS[part].ctl[q][1]==='a')L.c[q]=TWO.test(q)&&PARTS[part].ctl[q][3]!=='twist'?{x:[ax[x++],1],y:[ax[x++],-1]}:{v:[ax[x++],1]};else L.c[q]=PARTS[part].keys&&!['odd','box'].includes(part)?{key:keys[b++]}:'button'+(++b)}}
const rigs=[];for(const g in MAINS){const ex=Object.keys(EXTRAS).filter(x=>!EXTRAS[x].known&&(EXTRAS[x].only?EXTRAS[x].only.includes(g):!EXTRAS[x].from||MAINS[g].parts.includes(EXTRAS[x].from)));rigs.push([g,[]],...ex.map(x=>[g,[x]]),[g,ex])}
let ran=0;const SOLO=new Set(['fire','fire2','target','next','limit','pshield','pgun','pengine','scan','gadget','lights']);
const only=(n,g)=>devs.filter(d=>MAINS[g].parts.includes(d.id)||n.includes(d.id)||g==='evoo'&&d.id==='vkbl');
for(const[g,ex]of rigs)for(const l of['easy','fight','haul','keep']){const w=[g,ex.join('+'),l].filter(Boolean).join(' ');ran++;
 try{S.take({actions:game,now:{binds:[],sticks:[]},devices:only(ex,g),settings:{learned:structuredClone(learned)}});S.load(g,l,ex);
  const r=S.plan();if(r.missing.length)bad(w,'not taught '+r.missing.join(' '));
  if(l==='keep')continue;
  for(const p in ACTIONS)for(const a in S.acts(p))if(!ACTIONS[p][a][6]&&!S.B[p][a])bad(w,p+' '+a+' has no button');
  for(const p in S.B){const seen={};for(const a in S.B[p]){const s=S.B[p][a];if(seen[s])bad(w,p+' '+a+' and '+seen[s]+' share '+s);seen[s]=a}
   for(const a in S.B[p]){const s=S.B[p][a];if(s.endsWith('+hold')&&!S.rig.parts.some(q=>q.ctl[s.slice(0,-5)]?.[1]==='a')&&HOLD.has(seen[s.slice(0,-5)]))bad(w,p+' '+a+' is a long press on '+seen[s.slice(0,-5)]+', which you keep pressed')}}
  // the game gets one answer per action and controller
  for(const p of['mine','salvage'])for(const a in S.B[p]){if(ACTIONS[p][a][6]||S.twin(p,a).some(([q])=>q==='fly'))continue;const f=Object.keys(S.B.fly).find(b=>S.B.fly[b]===S.B[p][a]);if(f&&!ACTIONS.fly[f][6]&&!SOLO.has(f))bad(w,p+' '+a+' would also do '+f+' while flying')}
  for(const p in S.B)for(const a in S.B[p])for(const[q,b]of S.twin(p,a))if(S.B[q][b]&&S.B[q][b]!==S.B[p][a]&&kindOf2(S,S.B[q][b])===kindOf2(S,S.B[p][a]))bad(w,p+' '+a+' and '+q+' '+b+' are one action on two buttons');
  const seenBind=new Set;for(const b of r.binds){const k=b.map+b.action+b.type;if(seenBind.has(k))bad(w,'twice '+k);seenBind.add(k);if(!/^(kb1_|mo1_|gp1_|js[1-8]_)( |[a-z0-9_+]+)$/.test(b.input)||/undefined|null/.test(b.input))bad(w,'odd entry '+b.input)}
  // save it, read it back, and nothing should be left to change
  S.eng.setNow({binds:r.binds.map(b=>({...b,mode:b.mode||null})),sticks:r.sticks});const again=S.plan();if(again.binds.length)bad(w,'saving twice changes '+again.binds.slice(0,4).map(b=>b.action+' '+b.input).join(', '));
  const was=JSON.stringify(Object.fromEntries(Object.keys(S.B).map(p=>[p,Object.fromEntries(Object.entries(S.B[p]).filter(([a])=>!ACTIONS[p][a][6]))])));S.load(g,'keep',ex);
  for(const p in JSON.parse(was))for(const[a,s]of Object.entries(JSON.parse(was)[p])){const now=S.B[p][a];if(!now&&!MOVES[p]?.[a]&&!S.elsewhere(p,a))bad(w,'reading back lost '+p+' '+a+' '+s)}
 }catch(e){bad(w,e.stack.split('\\n').slice(0,3).join(' '))}}
console.log(ran+' setups tried');
// ---- every entry in the list, one at a time: give it a button of its own, save, and read it back
let single=0;const names={};
{const g='evoo';S.take({actions:game,now:{binds:[],sticks:[]},devices:only([],g),settings:{learned:structuredClone(learned)}});
 for(const p in ACTIONS){for(const a in S.acts(p)){const x=ACTIONS[p][a];if(x[6]?.ways)continue;(names[p+'|'+x[0]]??=[]).push(a);if(!x[6]||x[4]==='a'||ALIAS[p][a])continue;
  const w='one button for '+p+' '+x[0];S.eng.setNow({binds:[],sticks:[]});S.load(g,'easy',[]);const part=S.rig.parts.find(q=>q.id==='vkbo'),slot=Object.keys(part.ctl).find(c=>part.ctl[c][1]!=='a'&&S.eng.word('vkbo',c)),tok=S.eng.word('vkbo',slot).tok,o=Object.keys(S.B[p]).find(b=>S.B[p][b]===slot);if(o)delete S.B[p][o];S.B[p][a]=slot;single++;
  const r=S.plan(),refs1=LINK[p][a].split('+').map(r=>r.replace('*','short')).filter(r=>S.eng.has(r)&&!/gp_/.test(r));
  for(const ref of refs1)if(![...r.all.values()].some(o=>o.ref===ref&&o.type==='js'&&o.tok===tok))bad(w,ref+' was not saved')
  S.eng.setNow({binds:r.binds.map(b=>({...b,mode:b.mode||null})),sticks:r.sticks});S.load(g,'keep',[]);if(splitSlot(S.B[p][a]||'')[0]!==slot)bad('reading back '+w,'came back on '+S.B[p][a])}}
 for(const k in names)if(names[k].length>1&&names[k].some(a=>!ALIAS[k.split('|')[0]][a]))bad(k,'two entries with one name: '+names[k].join(' '))}
console.log(single+' entries tried on their own');
`.replace(/HOLD\.has/g,'S.HOLDS.has').replace(/kindOf2\(S,/g,'KIND(S,').replace("let ran=0;","let ran=0;const KIND=(S,s)=>{const id=S.rig.parts.find(p=>splitSlot(s)[0] in p.ctl)?.id;return id==='pad'||id==='ps'?'gp':['kb','mouse','tart','deck','mmo'].includes(id)?'kb':'js'};"),c);
const n={};for(const f of c.fail){const k=f.replace(/^[^:]*: /,'');(n[k]??=[]).push(f.split(': ')[0])}
for(const[k,w]of Object.entries(n).slice(0,60))console.log('FAIL  '+k+'   ['+w.length+'] '+w.slice(0,3).join(', '));
console.log(c.fail.length?c.fail.length+' problems.':'All good.');process.exit(c.fail.length?1:0);
