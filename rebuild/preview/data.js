// Everything the prototype knows about the game, in player words.
const PLACES={
 fly:{n:'Flying',c:'#2340dc',d:'#1a31ad'},
 foot:{n:'On foot',c:'#b5380a',d:'#8c2a06'},
 drive:{n:'Driving',c:'#0b6b73',d:'#075158'},
 mine:{n:'Mining',c:'#a3174f',d:'#7d0f3b'},
 turret:{n:'In a turret',c:'#6a2bc4',d:'#4f1d97'},
 salvage:{n:'Salvage',c:'#7a5200',d:'#5c3d00'},
 float:{n:'Floating',c:'#1f6a3a',d:'#154d29'}};
// id: [name, what it does, search words, short name for a keycap, 'a' = a stick or lever]
const ACTIONS={
fly:{
 steer:['Steer','Points the nose of your ship.','pitch yaw aim turn','Steer','a'],
 throttle:['Speed','Forward to go faster, back to slow down.','throttle forward accelerate','Speed','a'],
 strafe:['Slide sideways','Moves the ship without turning it.','strafe dodge left right','Slide','a'],
 lift:['Move up and down','Lifts or lowers the ship without turning it.','strafe vertical hover','Up/down','a',c=>c('Lpush')||c('Opush')],
 limit:['Top speed','Sets how fast the ship is allowed to go.','speed limiter cap','Limit','a',c=>['Lthr','Othr','Tslider','Hslider','Yr3'].some(c)||c('lever')&&(c('Lpush')||c('Opush'))],
 roll:['Roll','Tips the ship left or right.','bank twist','Roll','a'],
 fire:['Fire guns','Shoots your main guns.','shoot weapon attack','Fire'],
 fire2:['Fire second guns','Shoots your other gun group.','shoot weapon alternate','Fire 2'],
 missile:['Missiles','Locks and launches missiles.','rocket torpedo lock','Missile'],
 decoy:['Drop decoys','Throws off a missile that is chasing you.','countermeasures flare chaff noise defend','Decoy'],
 target:['Target what I see','Locks the ship you are looking at.','lock select enemy','Target'],
 next:['Next enemy','Jumps to the next hostile ship.','target cycle hostile','Next foe'],
 boost:['Boost','A short burst of speed.','afterburner fast sprint','Boost'],
 brake:['Space brake','Stops the ship.','stop halt slow','Brake'],
 ready:['Start the ship','Powers everything on, ready to take off.','flight ready engine power on','Start'],
 gear:['Landing gear','Lowers or raises the legs.','land wheels','Gear'],
 atc:['Ask to land','Calls the station for a landing pad.','atc hangar docking takeoff permission','Ask land'],
 quantum:['Quantum travel','Gets the ship ready for a long jump.','qt jump warp drive nav','Quantum'],
 scan:['Scan','Sends out a ping to find things nearby.','ping radar search','Scan'],
 pshield:['Power to shields','Moves ship power to your shields.','defence energy triangle','Shields'],
 pgun:['Power to guns','Moves ship power to your guns.','energy triangle weapons','Guns'],
 pengine:['Power to engines','Moves ship power to your engines.','energy triangle thrusters','Engines'],
 use:['Use','Presses the button or opens the door you look at.','interact open pick up','Use'],
 view:['Change camera','Swaps between inside and outside.','third person look','Camera'],
 lights:['Lights','Turns your lights on or off.','headlights torch','Lights'],
 map:['Star map','Opens the map.','navigation route','Map'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic push to talk voip','Talk'],
 exit:['Stand up','Gets you out of the seat.','leave get out seat exit chair','Stand up'],
 free:['Look around freely','Turns your view without turning the ship.','head tracking freelook eye','Look','a',c=>c('head')]},
foot:{
 look:['Look around','Turns your head.','aim camera','Look','a'],
 move:['Walk','Moves you around.','run strafe forward','Walk','a'],
 fire:['Fire weapon','Shoots what you are holding.','shoot attack','Fire'],
 aim:['Aim','Looks down the sights.','ads zoom scope','Aim'],
 reload:['Reload','Swaps in a fresh magazine.','ammo mag','Reload'],
 jump:['Jump','Jumps or climbs a ledge.','climb vault mantle','Jump'],
 crouch:['Crouch','Gets you low.','duck sneak prone','Crouch'],
 sprint:['Sprint','Runs until you tire.','run fast','Sprint'],
 use:['Use','Opens doors and picks things up.','interact open pick up loot','Use'],
 gun1:['Main weapon','Pulls out your rifle.','primary swap switch','Rifle'],
 gun2:['Sidearm','Pulls out your pistol.','pistol secondary swap','Pistol'],
 heal:['Heal','Opens your medpens and other quick items.','medpen health medical consumable','Heal'],
 nade:['Throw grenade','Throws a grenade.','explosive bomb','Grenade'],
 bag:['Backpack','Opens your inventory.','inventory loot items','Bag'],
 lights:['Flashlight','Turns your lights on or off.','torch lights','Lights'],
 map:['Star map','Opens the map.','navigation','Map'],
 view:['Change camera','Swaps between inside and outside.','third person','Camera'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic push to talk','Talk']},
drive:{
 look:['Look around','Turns your view.','aim camera','Look','a'],
 go:['Drive and turn','Moves and turns the vehicle.','steer throttle','Drive','a'],
 fire:['Fire guns','Shoots the vehicle guns.','shoot turret','Fire'],
 boost:['Boost','A short burst of speed.','fast','Boost'],
 brake:['Handbrake','Stops you quickly.','stop','Brake'],
 horn:['Horn','Beep.','honk','Horn'],
 lights:['Lights','Turns your lights on or off.','headlights','Lights'],
 use:['Use','Presses the button you look at.','interact','Use'],
 exit:['Stand up','Gets you out of the seat.','leave get out seat exit','Stand up'],
 free:['Look around freely','Turns your view without turning the vehicle.','head tracking freelook eye','Look','a',c=>c('head')],
 view:['Change camera','Swaps between inside and outside.','third person','Camera'],
 map:['Star map','Opens the map.','navigation','Map'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic','Talk']},
mine:{
 steer:['Aim the laser','Points the laser and the ship.','steer turn','Aim','a'],
 power:['Laser power','Turns the laser up or down.','throttle strength','Power','a'],
 strafe:['Slide sideways','Moves the ship without turning it.','strafe left right','Slide','a'],
 lift:['Move up and down','Lifts or lowers the ship without turning it.','strafe vertical hover','Up/down','a',c=>c('Lpush')||c('Opush')],
 thrust:['Move closer or back','Moves the ship forward and back.','throttle forward reverse','Move','a',c=>c('Lpush')||c('Opush')],
 fire:['Mining laser','Turns the laser on or off.','shoot drill','Laser'],
 collect:['Collect','Pulls in the broken pieces.','extract vacuum tractor','Collect'],
 gadget:['Use a laser booster','Fires the add-on fitted to your laser.','module consumable','Booster'],
 scan:['Scan','Finds rocks nearby.','ping radar','Scan'],
 brake:['Space brake','Stops the ship.','stop','Brake'],
 use:['Use','Presses the button you look at.','interact','Use'],
 lights:['Lights','Turns your lights on or off.','headlights','Lights'],
 map:['Star map','Opens the map.','navigation','Map'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic','Talk']},
turret:{
 aim:['Aim the turret','Turns the turret and its guns.','steer look pitch yaw','Aim','a'],
 fire:['Fire guns','Shoots the turret guns.','shoot weapon','Fire'],
 fire2:['Fire second guns','Shoots the other gun group.','shoot weapon alternate','Fire 2'],
 target:['Target what I see','Locks the ship you are looking at.','lock select enemy','Target'],
 next:['Next enemy','Jumps to the next hostile ship.','target cycle hostile','Next foe'],
 steady:['Keep the turret steady','Holds your aim still while the ship turns.','gyro stabilization','Steady'],
 center:['Center the turret','Hold it to face forward again.','recenter','Center'],
 other:['Next turret','Jumps to another turret you control.','remote cycle','Next'],
 back:['Previous turret','Goes back one turret.','remote cycle','Back'],
 exit:['Leave the turret','Gives you back your seat.','exit stand up','Leave'],
 view:['Change camera','Swaps between inside and outside.','third person','Camera'],
 use:['Use','Presses the button you look at.','interact','Use'],
 lights:['Lights','Turns your lights on or off.','headlights','Lights'],
 map:['Star map','Opens the map.','navigation','Map'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic','Talk']},
salvage:{
 steer:['Aim the beam','Points the ship and the salvage beams.','steer turn','Aim','a'],
 thrust:['Move closer or back','Moves the ship forward and back.','throttle forward reverse','Move','a'],
 strafe:['Slide sideways','Moves the ship without turning it.','strafe left right','Slide','a'],
 lift:['Move up and down','Lifts or lowers the ship without turning it.','strafe vertical hover','Up/down','a',c=>c('Lpush')||c('Opush')],
 fire:['Salvage beam','Strips the hull into material.','scrape fire laser','Beam'],
 crack:['Break the hull','Cracks a stripped ship into chunks.','fracture munch','Break'],
 eat:['Collect the chunks','Turns the chunks into material.','disintegrate munch','Collect'],
 wide:['Widen the beams','Moves the two beams apart.','spacing','Wider'],
 thin:['Narrow the beams','Moves the two beams together.','spacing','Closer'],
 brake:['Space brake','Stops the ship.','stop','Brake'],
 use:['Use','Presses the button you look at.','interact','Use'],
 lights:['Lights','Turns your lights on or off.','headlights','Lights'],
 map:['Star map','Opens the map.','navigation','Map'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic','Talk']},
float:{
 look:['Look around','Turns your body.','aim camera','Look','a'],
 move:['Float around','Drifts you forward, back and sideways.','eva strafe walk','Float','a'],
 up:['Float up','Pushes you up.','eva strafe jump','Up'],
 down:['Float down','Pushes you down.','eva strafe crouch','Down'],
 roll:['Roll','Tips you left or right.','eva bank','Roll','a'],
 brake:['Stop drifting','Slows you to a stop.','eva brake','Stop'],
 boost:['Boost','A short burst of speed.','eva fast','Boost'],
 fire:['Fire weapon','Shoots what you are holding.','shoot attack','Fire'],
 use:['Use','Grabs, opens and picks things up.','interact','Use'],
 lights:['Flashlight','Turns your lights on or off.','torch lights','Lights'],
 map:['Star map','Opens the map.','navigation','Map'],
 view:['Change camera','Swaps between inside and outside.','third person','Camera'],
 talk:['Talk','Hold it to speak to players nearby.','voice chat mic','Talk']}};
// The same job in different places. Change one and the others follow.
const LINKS=[
 {fly:'steer',foot:'look',drive:'look',mine:'steer',turret:'aim',salvage:'steer',float:'look'},{fly:'fire',foot:'fire',drive:'fire',mine:'fire',turret:'fire',salvage:'fire',float:'fire'},
 {fly:'boost',foot:'sprint',drive:'boost',float:'boost'},{fly:'brake',drive:'brake',mine:'brake',salvage:'brake'},{fly:'scan',mine:'scan'},
 {fly:'throttle',mine:'power'},{fly:'strafe',mine:'strafe',salvage:'strafe'},{fly:'lift',mine:'lift',salvage:'lift'},{fly:'exit',drive:'exit',turret:'exit'},{mine:'thrust',salvage:'thrust'},{foot:'move',float:'move'},{fly:'target',turret:'target'},{fly:'next',turret:'next'},{fly:'fire2',turret:'fire2'},
 ...['use','lights','map','talk'].map(x=>({fly:x,foot:x,drive:x,mine:x,turret:x,salvage:x,float:x})),{fly:'view',foot:'view',drive:'view',turret:'view',float:'view'}];
// control: [name, 'a' for sticks and levers]
const hat=(p,n)=>({[p+'u']:[n+' up'],[p+'r']:[n+' right'],[p+'d']:[n+' down'],[p+'l']:[n+' left']});
// Every piece of gear, by picture.
const PARTS={
 pad:{id:'pad',n:'Gamepad',left:['lt','lb','ls','du','dl','dd','dr'],top:['view','menu'],ctl:{lt:['Left trigger'],lb:['Left bumper'],ls:['Left stick','a'],du:['D-pad up'],dl:['D-pad left'],dr:['D-pad right'],dd:['D-pad down'],view:['View button'],menu:['Menu button'],rt:['Right trigger'],rb:['Right bumper'],y:['Y'],x:['X'],b:['B'],a:['A'],rs:['Right stick','a']}},
 kb:{id:'kb',n:'Keyboard',keys:true,ctl:{wasd:['W A S D','a',[21,50]],qe:['Q and E','a',[21,40]],updn:['Space and Ctrl','a',[40,90]]}},
 mouse:{id:'mouse',n:'Mouse',left:['m1','m4','m5'],ctl:{mmove:['Mouse movement','a',[58,74]],m1:['Left click'],m2:['Right click'],wheel:['Wheel click'],m5:['Front side button'],m4:['Back side button']}},
 ps:{id:'ps',n:'Gamepad',left:['lt','lb','ls','du','dl','dd','dr'],top:['view','menu'],ctl:{lt:['L2'],lb:['L1'],ls:['Left stick','a'],du:['D-pad up'],dl:['D-pad left'],dr:['D-pad right'],dd:['D-pad down'],view:['Touchpad press'],menu:['Options button'],rt:['R2'],rb:['R1'],y:['Triangle'],x:['Square'],b:['Circle'],a:['Cross'],rs:['Right stick','a']}},
 wheel:{id:'wheel',n:'Wheel',full:'Logitech G923',left:['wl','w5','wd2'],ctl:{wturn:['Wheel and pedals','a',[50,82]],wl:['Left paddle'],wr:['Right paddle'],w1:['Wheel X'],w2:['Wheel A'],w3:['Wheel Y'],w4:['Wheel B'],w5:['Wheel LSB'],w6:['Wheel RSB'],wd1:['Wheel dial press'],wd2:['Wheel plus button']}},
 pedals:{id:'pedals',n:'Pedals',left:['ltoe'],ctl:{rudder:['Both pedals','a',[50,72]],ltoe:['Left toe','a'],rtoe:['Right toe','a']}},
 box:{id:'box',n:'Button box',left:['s1','s2','s3','p1','p2','p5','p6'],ctl:{s1:['Switch 1'],s2:['Switch 2'],s3:['Switch 3'],s4:['Switch 4'],s5:['Switch 5'],s6:['Switch 6'],p1:['Panel button 1'],p2:['Panel button 2'],p3:['Panel button 3'],p4:['Panel button 4'],p5:['Panel button 5'],p6:['Panel button 6'],p7:['Panel button 7'],p8:['Panel button 8'],r1:['Dial 1'],r2:['Dial 2']}},
 deck:{id:'deck',n:'Key deck',keys:true,ctl:{d1:['Deck key 1'],d2:['Deck key 2'],d3:['Deck key 3'],d4:['Deck key 4'],d5:['Deck key 5'],d6:['Deck key 6'],d7:['Deck key 7'],d8:['Deck key 8'],d9:['Deck key 9'],d10:['Deck key 10'],d11:['Deck key 11'],d12:['Deck key 12'],d13:['Deck key 13'],d14:['Deck key 14'],d15:['Deck key 15']}},
 mmo:{id:'mmo',n:'Mouse buttons',left:['n7','n8','n9','n10','n11','n12'],ctl:{n1:['Mouse button 1'],n2:['Mouse button 2'],n3:['Mouse button 3'],n4:['Mouse button 4'],n5:['Mouse button 5'],n6:['Mouse button 6'],n7:['Mouse button 7'],n8:['Mouse button 8'],n9:['Mouse button 9'],n10:['Mouse button 10'],n11:['Mouse button 11'],n12:['Mouse button 12']}},
 tracker:{id:'tracker',n:'Head tracker',ctl:{head:['Your head','a',[50,34]]}}};
// ---- real devices, with only the controls you can actually touch
{const H=(c,n)=>({[c+'c']:[n+' press'],[c+'u']:[n+' up'],[c+'r']:[n+' right'],[c+'d']:[n+' down'],[c+'l']:[n+' left']});
 // the thumb hat sits on the side of the grip, so left and right on it don't swap when the stick is mirrored
 const G={a2:['Red button'],b1:['Side button'],d1:['Pinky button'],rapu:['Front lever up'],rapd:['Front lever down'],trig:['Trigger'],trig2:['Trigger, full pull'],...H('a3','Center hat'),...H('a4','Top hat'),...H('c1','Thumb hat'),a1:['Mini stick','a'],f2:['Base button F2'],f1:['Base button F1'],f3:['Base button F3'],swu:['Base switch up'],swd:['Base switch down'],enu:['Base dial up'],end:['Base dial down'],thr:['Base wheel','a']};
 const inner=['a1','a2','b1','d1','rapu','rapd','trig','trig2','c1u','c1d','c1l','c1r','c1c'];
 for(const[id,k,N,n,ax]of[
  ['vkbr','R','Right','Right stick',{tilt:['Right stick tilt','a',[51,49]],twist:['Right stick twist','a',[52,57],'twist']}],
  ['vkbl','L','Left','Left stick',{push:['Left push and pull','a',[49,47],'push'],sway:['Left side to side','a',[49,55],'side'],twist:['Left twist','a',[48,63],'twist']}],
  ['vkbo','O','Omni','Omni throttle',{push:['Omni push and pull','a',[46,31],'push'],sway:['Omni side to side','a',[37,38],'side'],twist:['Omni twist','a',[28,45],'twist']}]]){
  const ctl={};for(const c in ax)ctl[k+c]=ax[c];for(const c in G)ctl[k+c]=[N+' '+G[c][0][0].toLowerCase()+G[c][0].slice(1),G[c][1]];
  PARTS[id]={id,n,ctl,full:id==='vkbo'?'VKB Omni Throttle':'VKB Gladiator EVO '+N,
   left:Object.keys(ctl).filter(c=>ax[c.slice(1)]||(id==='vkbr'?/^(a1|a2|a3|c1|f\d|sw|en|thr)/:/^(f\d|sw|en|thr)/).test(c.slice(1))),
   feat:[['Twist','The grip turns left and right.',[k+'twist']],['Mini stick','The small one up top with a gridded cap. Pressing it in switches it between stick and hat, so Starbind leaves that press alone.',[k+'a1']],['Thumb hat moves','The white one tilts four ways, and presses in.',['u','d','l','r'].map(x=>k+'c1'+x)],['Front lever','The black lever ahead of the red trigger.',[k+'rapu',k+'rapd']]]}}
 const t={};for(let i=1;i<=20;i++)t['g'+i]=['Tartarus key '+i];
 PARTS.tart={id:'tart',n:'Tartarus',full:'Razer Tartarus V2',keys:true,ctl:{twasd:['Tartarus 8, 12, 13, 14','a',[30,40]],...t,tb:['Tartarus round button'],tu:['Thumb pad up'],tr:['Thumb pad right'],td:['Thumb pad down'],tl:['Thumb pad left'],whc:['Tartarus wheel press'],whu:['Tartarus wheel up'],whd:['Tartarus wheel down']}}}
// ---- gear with no photo yet: plain numbered tiles instead of a made-up picture
const tiles=(id,cols,ids,w=230,h=130)=>{const c={};ids.forEach((k,i)=>{const x=i%cols*(w+18),y=(i/cols|0)*(h+18);c[k]=[x,y,w,h,x,x+w,y+h/2,0,0]});GEO[id]={w:cols*(w+18)-18,h:Math.ceil(ids.length/cols)*(h+18)-18,aw:1,ah:1,c,tiles:1};Object.assign(PARTS[id],{keys:true,tiles:true})};
for(const[id,n]of[['box',4],['deck',5],['mmo',3],['tracker',1]])tiles(id,n,Object.keys(PARTS[id].ctl));
for(const id of['box','deck','mmo','tracker'])for(const c in PARTS[id].ctl)PARTS[id].ctl[c].length=Math.min(2,PARTS[id].ctl[c].length);
// A stick Starbind has never met: Windows only gives us counts, so it gets one tile for each thing it reports.
const meet=d=>{const c={Itilt:['Tilt','a']};if(d.axes>2)c.Itwist=['Twist','a'];for(let i=4;i<=d.axes;i++)c['Iax'+i]=['Lever '+(i-3),'a'];
 if(d.hats)Object.assign(c,{Ihu:['Hat up'],Ihr:['Hat right'],Ihd:['Hat down'],Ihl:['Hat left']});for(let i=1;i<=Math.min(d.buttons,32);i++)c['Ib'+i]=['Button '+i];
 PARTS.odd={id:'odd',n:'Stick',full:d.name,ctl:c};tiles('odd',Object.keys(c).length>24?7:5,Object.keys(c),200,104)};
meet({name:'USB Joystick',axes:4,hats:1,buttons:10});
// ---- Thrustmaster, from its manuals. The number is the button number the game sees.
{const add=(id,k,n,full,ctl,left,feat)=>PARTS[id]={id,n,full,feat,ctl:Object.fromEntries(Object.entries(ctl).map(([c,x])=>[k+c,x])),left:left.map(c=>k+c)};
 const four=(c,n,b,push)=>({[c+'u']:[n+' up'],[c+'r']:[n+' right'],[c+'d']:[n+' down'],[c+'l']:[n+' left'],...push?{[c+'c']:[n+' press']}:{}});
 const base={};for(let i=5;i<17;i++)base['b'+i]=['Base button '+i];
 add('t16','T','Stick','Thrustmaster T.16000M',{tilt:['Stick tilt','a',[48,46]],twist:['Stick twist','a',[48,54],'twist'],b1:['Trigger'],b2:['Center thumb button'],b3:['Left thumb button'],b4:['Right thumb button'],...four('hat','Top hat'),...base,slider:['Base wheel','a']},
  ['tilt','b3','hatl','hatu','b5','b6','b7','b8','b9','b10']);
 add('wstick','W','Stick','Thrustmaster Warthog stick',{tilt:['Stick tilt','a',[52,44]],b1:['Trigger'],b6:['Trigger, full pull'],b2:['Red button'],b3:['Pinky button'],b4:['Pinky lever'],b5:['Side button'],...four('trim','Top hat'),...four('tms','Left hat'),...four('dms','Right hat'),...four('cms','Thumb hat',0,1)},
  ['tilt','b1','b2','b4','tmsu','tmsl','tmsd','tmsr','cmsu','cmsd','cmsl','cmsr','cmsc']);
 add('wthr','H','Throttle','Thrustmaster Warthog throttle',{lever:['Both levers','a',[40,31],'push'],slew:['Mini stick','a'],slider:['Friction lever','a'],b1:['Mini stick press'],...four('mic','Side hat',0,1),...four('coolie','Front hat'),b7:['Slide switch forward'],b8:['Slide switch back'],b9:['Boat switch forward'],b10:['Boat switch back'],b11:['Lower switch forward'],b12:['Lower switch back'],b13:['Pinky switch forward'],b14:['Pinky switch back'],b15:['Left lever button'],b16:['Left fuel switch'],b17:['Right fuel switch'],b31:['Left engine switch up'],b18:['Left engine switch down'],b32:['Right engine switch up'],b19:['Right engine switch down'],b20:['APU switch'],b21:['Silence button'],b22:['Flaps switch up'],b23:['Flaps switch down'],b24:['EAC switch'],b25:['Radar switch'],b26:['Autopilot button'],b27:['Mode switch up'],b28:['Mode switch down']},
  ['slew','b1','cooliel','coolieu','coolied','coolier','b13','b14','b15','b22','b23','b24','b25'])}
// ---- Logitech X56, from its manual and photos
{const H=(c,n)=>({[c+'u']:[n+' up'],[c+'r']:[n+' right'],[c+'d']:[n+' down'],[c+'l']:[n+' left']}),T=(c,n)=>({[c+'u']:[n+' up'],[c+'d']:[n+' down']}),k=(p,o)=>Object.fromEntries(Object.entries(o).map(([c,x])=>[p+c,x]));
 PARTS.x56s={id:'x56s',n:'Stick',full:'Logitech X56 stick',left:['Sa','Spovu','Spovl','Spovd','Spovr','Snub','Sc'],ctl:k('S',{tilt:['Stick tilt','a',0],twist:['Stick twist','a',0,'twist'],trig:['Trigger'],a:['Button A'],b:['Button B'],c:['Button C'],d:['Pinky button'],lev:['Pinky lever'],nub:['Mini stick','a'],...H('pov','Silver hat'),...H('h1','Top hat'),...H('h2','Lower hat')})};
 PARTS.x56t={id:'x56t',n:'Throttle',full:'Logitech X56 throttle',left:['Ylever','Ys1u','Ys1d','Ys2u','Ys2d'],ctl:k('Y',{lever:['Both levers','a',0,'push'],nub:['Throttle mini stick','a'],e:['Button E'],...H('h3','Upper thumb hat'),...H('h4','Lower thumb hat'),rot1:['Top ring press'],rot2:['Lower ring press'],sld:['Slide switch'],r3:['Left base dial','a'],r4:['Right base dial','a'],...T('t1','Near left switch'),...T('t2','Near right switch'),...T('t3','Far left switch'),...T('t4','Far right switch'),...T('s1','Front switch 1'),...T('s2','Front switch 2'),...T('s3','Front switch 3')})}}
// movements sit where the photo shows them
for(const id in GEO)for(const c in GEO[id].v)if(PARTS[id]?.ctl[c])PARTS[id].ctl[c][2]=GEO[id].v[c];
// What Windows calls a device, matched to what it is. vendor:product.
const KNOWN={'231d:0200':'vkbr','231d:0201':'vkbl','1532:022b':'tart','044f:b10a':'t16','044f:0402':'wstick','044f:0404':'wthr'};
// What you fly with. 'lay' says which starting-layout changes fit it.
const MAINS={
 evo:{n:'Two VKB Gladiators',parts:['vkbl','vkbr','kb','mouse'],pic:['vkbl','vkbr'],lay:'evo'},
 evoo:{n:'VKB Omni Throttle and Gladiator',parts:['vkbo','vkbr','kb','mouse'],pic:['vkbo','vkbr'],lay:'evo',by:'VKB Omni and Gladiator'},
 wart:{n:'Thrustmaster Warthog',parts:['wstick','wthr','kb','mouse'],pic:['wstick','wthr'],lay:'wart',mod:['Pinky lever','pinky lever']},
 t16:{n:'T.16000M and keyboard',parts:['t16','kb','mouse'],pic:['t16','kb'],lay:'t16'},
 x56:{n:'Logitech X56',parts:['x56s','x56t','kb','mouse'],pic:['x56'],lay:'x56'},
 odd:{n:'Another stick',parts:['odd','kb','mouse'],pic:['odd'],lay:'odd',known:1},
 pad:{n:'Xbox gamepad',parts:['pad'],pic:['pad'],lay:'pad',mod:['left bumper','LB']},
 ps:{n:'PlayStation gamepad',parts:['ps'],pic:['ps'],lay:'pad',mod:['L1','L1']},
 kb:{n:'Keyboard and mouse',parts:['kb','mouse'],pic:['kb','mouse'],lay:'kb'}};
// Things you add on top. Each one takes over the jobs it is best at.
const EXTRAS={
 tart:{n:'Razer Tartarus V2',d:'Left hand on foot',from:'kb',b:{foot:{move:'twasd',jump:'g20',sprint:'g16',crouch:'g19',reload:'g10',use:'g15',gun1:'g2',gun2:'g1',heal:'g3',nade:'g4',bag:'g9',lights:'tb',map:'tu',view:'td',talk:'g11'},drive:{}}},
 wthr:{n:'Warthog throttle',d:'Speed, sliding and a panel of switches',only:['t16','evo','evoo','odd'],b:{fly:{throttle:'Hlever',strafe:'Hslew',limit:'Hslider',boost:'Hmicu',brake:'Hmicd',decoy:'Hb7',talk:'Hmicc',quantum:'Hcoolieu',map:'Hcoolied',gear:'Hb22',lights:'Hb24',atc:'Hb26',ready:'Hb20'},drive:{go:'Hslew',boost:'Hmicu',brake:'Hmicd',horn:'Hb7',talk:'Hmicc',lights:'Hb24',map:'Hcoolied'},mine:{power:'Hslider',strafe:'Hslew',brake:'Hmicd',talk:'Hmicc',lights:'Hb24',map:'Hcoolied'}}},
 pedals:{n:'Foot pedals',d:'Roll with your feet',b:{fly:{roll:'rudder'}}},
 wheel:{n:'Steering wheel',d:'Takes over driving',b:{drive:{go:'wturn',brake:'wl',boost:'wr',horn:'w1',lights:'w2',view:'w3',use:'w4',exit:'w4+hold',map:'w5',talk:'w6'}}},
 box:{n:'Button box',d:'Switches for ship systems',b:{fly:{ready:'s1',gear:'s2',lights:'s3',quantum:'s4',atc:'p4',pshield:'p1',pgun:'p2',pengine:'p3',scan:'p5',map:'p6'},drive:{lights:'s3',map:'p6'},mine:{lights:'s3',scan:'p5',map:'p6'}}},
 deck:{n:'Key deck',d:'Labelled keys, like a Stream Deck',b:{fly:{map:'d1',atc:'d2',quantum:'d3',ready:'d4',gear:'d5',pshield:'d6',pgun:'d7',pengine:'d8',scan:'d9',lights:'d10',view:'d11'},foot:{map:'d1',bag:'d2',heal:'d3',lights:'d10',view:'d11'},drive:{map:'d1',horn:'d2',lights:'d10',view:'d11'},mine:{map:'d1',scan:'d9',lights:'d10'}}},
 mmo:{n:'Many-button mouse',d:'Twelve extra buttons under your thumb',from:'kb',b:{fly:{ready:'n1',gear:'n2',atc:'n3',quantum:'n4',decoy:'n5',next:'n6',lights:'n7',map:'n8'},foot:{gun1:'n1',gun2:'n2',heal:'n3',nade:'n4',reload:'n5',bag:'n6',lights:'n7',map:'n8'},drive:{horn:'n1',lights:'n7',map:'n8'},mine:{scan:'n1',gadget:'n2',lights:'n7',map:'n8'}}},
 tracker:{n:'Head tracker',d:'Look around by moving your head',b:{fly:{free:'head'},drive:{free:'head'}}}};
const KEYSET={twasd:{g8:'Forward',g12:'Left',g13:'Back',g14:'Right'},wasd:{w:'Forward',a:'Left',s:'Back',d:'Right'},qe:{q:'Roll left',e:'Roll right'},updn:{space:'Slide up',lctrl:'Slide down'}};
const KEYNAMES={esc:'Esc',back:'Backspace',tab:'Tab',caps:'Caps Lock',enter:'Enter',lshift:'Left Shift',rshift:'Right Shift',lctrl:'Left Ctrl',rctrl:'Right Ctrl',lalt:'Left Alt',ralt:'Right Alt',win:'Windows',space:'Space',fn:'Fn',menu:'Menu'};
for(const k in GEO.kb.c)PARTS.kb.ctl[k]=[KEYNAMES[k]||k.toUpperCase()];
// starting layouts. 'b+hold' means press and hold.
const BASE={
pad:{
 fly:{steer:'rs',throttle:'ls',strafe:'ls+hold',roll:'rs+hold',ready:'a+hold',fire:'rt',fire2:'lt',boost:'lb',decoy:'rb',target:'a',next:'x',missile:'b',use:'y',exit:'y+hold',pgun:'dl',pengine:'du',pshield:'dr',brake:'dd',quantum:'b+hold',gear:'dd+hold',lights:'du+hold',scan:'x+hold',map:'view',talk:'menu',atc:'menu+hold',view:'view+hold'},
 foot:{look:'rs',move:'ls',fire:'rt',aim:'lt',sprint:'lb',nade:'rb',jump:'a',reload:'x',crouch:'b',use:'y',gun1:'dl',gun2:'dr',heal:'dd',lights:'du+hold',map:'view',talk:'menu',view:'view+hold',bag:'du'},
 drive:{look:'rs',go:'ls',fire:'rt',boost:'lb',brake:'dd',horn:'a',use:'y',exit:'y+hold',lights:'du+hold',map:'view',talk:'menu',view:'view+hold'},
 mine:{steer:'rs',power:'ls',strafe:'ls+hold',fire:'rt',collect:'lt',gadget:'rb',brake:'dd',scan:'x+hold',use:'y',lights:'du+hold',map:'view',talk:'menu'}},
kb:{
 fly:{steer:'mmove',throttle:'wasd',strafe:'updn',roll:'qe',fire:'m1',fire2:'m2',missile:'wheel',decoy:'h',target:'t',next:'5',boost:'lshift',brake:'x',ready:'r',gear:'n',atc:'n+hold',quantum:'b',scan:'v',pshield:'f7',pgun:'f5',pengine:'f6',use:'f',view:'f4',lights:'l',map:'f2',talk:'caps',exit:'y'},
 foot:{look:'mmove',move:'wasd',fire:'m1',aim:'m2',reload:'r',jump:'space',crouch:'lctrl',sprint:'lshift',use:'f',gun1:'2',gun2:'1',heal:'c',nade:'g',bag:'i',lights:'l',map:'f2',view:'f4',talk:'caps'},
 drive:{look:'mmove',go:'wasd',fire:'m1',boost:'lshift',brake:'space',horn:'h',lights:'l',use:'f',exit:'y',view:'f4',map:'f2',talk:'caps'},
 mine:{steer:'mmove',power:'wasd',strafe:'updn',fire:'m1',collect:'m2',gadget:'1',scan:'v',brake:'x',use:'f',lights:'l',map:'f2',talk:'caps'}}};
BASE.evo={
 fly:{steer:'Rtilt',roll:'Rtwist',throttle:'Lpush',strafe:'Lsway',lift:'Ltwist',limit:'Lthr',fire:'Rtrig',fire2:'Rtrig2',missile:'Ra2',target:'Ra3c',next:'Ra3r',scan:'Ra3u',view:'Ra3d',pgun:'Ra4l',pengine:'Ra4u',pshield:'Ra4r',use:'Rc1c',exit:'Rc1c+hold',boost:'Ltrig',brake:'Ld1',decoy:'La2',talk:'Lb1',quantum:'La3u',map:'La3d',atc:'La3c',gear:'Lf1',lights:'Lf2',ready:'Lf3'},
 drive:{look:'Rtilt',go:'Lpush',fire:'Rtrig',use:'Rc1c',exit:'Rc1c+hold',view:'Ra3d',boost:'Ltrig',brake:'Ld1',horn:'La2',talk:'Lb1',lights:'Lf2',map:'La3d'},
 mine:{steer:'Rtilt',power:'Lthr',thrust:'Lpush',strafe:'Lsway',lift:'Ltwist',fire:'Rtrig',collect:'Rd1',gadget:'Ra2',scan:'Ra3u',use:'Rc1c',brake:'Ld1',talk:'Lb1',lights:'Lf2',map:'La3d'}};
BASE.wart={
 fly:{steer:'Wtilt',roll:'Wtilt+hold',throttle:'Hlever',strafe:'Hslew',limit:'Hslider',fire:'Wb1',fire2:'Wb6',missile:'Wb2',target:'Wtmsu',next:'Wtmsr',scan:'Wtmsd',view:'Wtmsl',pgun:'Wdmsl',pengine:'Wdmsu',pshield:'Wdmsr',use:'Wcmsc',exit:'Wcmsc+hold',decoy:'Wcmsd',boost:'Hmicu',brake:'Hmicd',talk:'Hmicc',quantum:'Hcoolieu',map:'Hcoolied',gear:'Hb22',lights:'Hb24',atc:'Hb26',ready:'Hb20'},
 drive:{look:'Wtilt',go:'Hslew',fire:'Wb1',use:'Wcmsc',exit:'Wcmsc+hold',view:'Wtmsl',boost:'Hmicu',brake:'Hmicd',horn:'Hb7',talk:'Hmicc',lights:'Hb24',map:'Hcoolied'},
 mine:{steer:'Wtilt',power:'Hslider',strafe:'Hslew',fire:'Wb1',collect:'Wb6',gadget:'Wb2',scan:'Wtmsd',use:'Wcmsc',brake:'Hmicd',talk:'Hmicc',lights:'Hb24',map:'Hcoolied'}};
BASE.t16={
 fly:{steer:'Ttilt',roll:'Ttwist',throttle:'wasd',strafe:'updn',limit:'Tslider',fire:'Tb1',missile:'Tb2',use:'Tb3',exit:'Tb3+hold',fire2:'Tb4',target:'Thatu',next:'Thatr',view:'Thatd',scan:'Thatl',decoy:'h',pgun:'Tb5',pengine:'Tb6',pshield:'Tb7',boost:'lshift',brake:'x',quantum:'b',map:'f2',talk:'caps',gear:'n',atc:'n+hold',lights:'l',ready:'r'},
 mine:{steer:'Ttilt',power:'Tslider',strafe:'updn',fire:'Tb1',collect:'Tb4',gadget:'Tb2',scan:'Thatl',use:'Tb3',brake:'x',talk:'caps',lights:'l',map:'f2'}};
BASE.x56={
 fly:{steer:'Stilt',roll:'Stwist',throttle:'Ylever',strafe:'Ynub',limit:'Yr3',fire:'Strig',fire2:'Slev',missile:'Sa',target:'Sh1u',next:'Sh1r',scan:'Sh1d',view:'Sh1l',pgun:'Sh2l',pengine:'Sh2u',pshield:'Sh2r',use:'Sc',exit:'Sc+hold',boost:'Yh3u',brake:'Yh3d',decoy:'Yh4u',talk:'Ye',quantum:'Spovu',map:'Spovd',gear:'Ys1u',lights:'Ys2u',atc:'Ys3u',ready:'Yt1u'},
 drive:{look:'Stilt',go:'Ynub',fire:'Strig',use:'Sc',exit:'Sc+hold',view:'Sh1l',boost:'Yh3u',brake:'Yh3d',horn:'Yh4u',talk:'Ye',lights:'Ys2u',map:'Spovd'},
 mine:{steer:'Stilt',power:'Yr3',strafe:'Ynub',fire:'Strig',collect:'Slev',gadget:'Sa',scan:'Sh1d',use:'Sc',brake:'Yh3d',talk:'Ye',lights:'Ys2u',map:'Spovd'}};
BASE.odd={
 fly:{steer:'Itilt',roll:'Itwist',throttle:'wasd',strafe:'updn',fire:'Ib1',fire2:'Ib2',missile:'Ib3',use:'Ib4',exit:'Ib4+hold',target:'Ihu',next:'Ihr',view:'Ihd',scan:'Ihl',pgun:'Ib5',pengine:'Ib6',pshield:'Ib7',decoy:'h',boost:'lshift',brake:'x',quantum:'b',map:'f2',talk:'caps',gear:'n',atc:'n+hold',lights:'l',ready:'r'},
 mine:{steer:'Itilt',power:'wasd',strafe:'updn',fire:'Ib1',collect:'Ib2',gadget:'Ib3',scan:'Ihl',use:'Ib4',brake:'x',talk:'caps',lights:'l',map:'f2'}};
// Stick players walk with the keyboard and mouse, and so does anyone whose gear has nothing better.
BASE.ps=BASE.pad;for(const g of['evo','wart','t16','x56','odd'])BASE[g].foot=BASE.kb.foot;BASE.odd.drive=BASE.kb.drive;BASE.t16.drive=BASE.kb.drive;
BASE.evoo=JSON.parse(JSON.stringify(BASE.evo).replace(/"L(?=[a-z])/g,'"O'));
const LAYOUTS={
 easy:{n:'Easy start',d:'The basics on the buttons you reach first. Best if you are new or keep forgetting your keys.',o:{}},
 fight:{n:'Dogfighter',d:'Missiles, decoys and targeting stay under your fingers, so you never let go of the ship.',
  o:{evo:{fly:{missile:'Rrapu',decoy:'Rd1'}},x56:{fly:{missile:'Sd'}},odd:{fly:{decoy:'Ib3',missile:'Ib4',use:'f',exit:'y'}},wart:{fly:{missile:'Wcmsu',next:'Wb5',scan:'Wtmsr'}},t16:{fly:{decoy:'Tb2',missile:'Tb3',use:'f',exit:'y'}},pad:{fly:{missile:'lb',boost:'b',quantum:'view+hold',view:'b+hold'}},kb:{fly:{missile:'m4',decoy:'m5',next:'g'}}}},
 haul:{n:'Hauler and miner',d:'Landing, scanning and lights come first. Fighting moves out of the way.',
  o:{evo:{fly:{gear:'Ra2',missile:'Rf1',scan:'Ra3c',target:'Ra3u'},mine:{scan:'Ra3c'}},x56:{fly:{gear:'Sa',missile:'Ys1u',scan:'Sh1u',target:'Sh1d'},mine:{scan:'Sh1u'}},odd:{fly:{gear:'Ib3',missile:'n',scan:'Ihu',target:'Ihl'},mine:{scan:'Ihu'}},wart:{fly:{gear:'Wb2',missile:'Hb22',scan:'Wtmsu',target:'Wtmsd'},mine:{scan:'Wtmsu'}},t16:{fly:{gear:'Tb2',missile:'n',scan:'Thatu',target:'Thatl'},mine:{scan:'Thatu'}},pad:{fly:{gear:'rb',decoy:'dd+hold',scan:'x',next:'x+hold'},mine:{scan:'x'}},kb:{fly:{gear:'g',scan:'h',decoy:'j'},mine:{scan:'h'}}}}};

// Places that share most of their buttons with another place start from it.
const FROM={turret:['fly',{aim:'steer',fire:'fire',fire2:'fire2',target:'target',next:'next',steady:'brake',center:'boost',other:'pengine',back:'pgun',exit:'exit',view:'view',use:'use',lights:'lights',map:'map',talk:'talk'}],
 salvage:['fly',{steer:'steer',thrust:'throttle',strafe:'strafe',lift:'lift',fire:'fire',crack:'fire2',eat:'missile',wide:'pshield',thin:'pgun',brake:'brake',use:'use',lights:'lights',map:'map',talk:'talk'}],
 float:['foot',{look:'look',move:'move',up:'jump',down:'crouch',brake:'reload',boost:'sprint',fire:'fire',use:'use',lights:'lights',map:'map',view:'view',talk:'talk'}]};

// Without the makers' photos, every controller is shown as plain labelled buttons. The keyboard keeps its real key positions.
if(!PHOTOS)for(const id in PARTS){const P=PARTS[id];if(P.tiles)continue;
 for(const c in P.ctl){if(id!=='kb'||GEO.kb.c[c])P.ctl[c].length=Math.min(2,P.ctl[c].length)}
 if(id==='kb'){Object.assign(P,{keys:true,tiles:true});GEO.kb.tiles=1;for(const c in P.ctl)if(!KEYSET[c])P.ctl[c][0]=KEYNAMES[c]||c.toUpperCase()}
 else{const ids=Object.keys(P.ctl).filter(c=>!KEYSET[c]),n=ids.length;tiles(id,n>6&&innerWidth<=900?4:n>36?8:n>24?7:n>12?6:n>6?4:Math.min(n,3)||1,ids,200,innerWidth<=900?88:104)}}
