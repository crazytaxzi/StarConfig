const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const [,,w,h,...steps]=process.argv;const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('C',m.text()));
await p.goto('file://'+require('path').resolve(__dirname,'../preview/index.html'));await p.waitForTimeout(900);let i=0;
for(const s of steps){const[k,...v]=s.split('=');const x=v.join('=');if(k=='c')await p.click(x,{timeout:4000});if(k=='x'){const q=x.split(',');await p.mouse.click(+q[0],+q[1])};if(k=='t')await p.fill('#q',x);if(k=='k')await p.keyboard.press(x);if(k=='s'){await p.waitForTimeout(450);await p.screenshot({path:`shots/${x}.png`})}}
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
