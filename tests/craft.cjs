// Run with Playwright and system Chrome. --record uses FFMPEG_PATH and ART_OUTPUT.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const output = process.env.ART_OUTPUT || "Review/ART-003C";
const url = process.env.BASE_URL || "http://localhost:3000";
const names = ["Heritage","Royal Heritage","Modern Heirloom","Silver Can","River Green","Lotus Gold","Lotus Pouch"];
const codes = ["Heritage","Royal","Modern","Silver","Green","Gold","Pouch"];
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

// Preserve the timestamps of the live Chrome screencast, including still periods.
async function capture(session, device) {
  const frames = [];
  session.on("Page.screencastFrame",({sessionId,data,metadata})=>{
    session.send("Page.screencastFrameAck",{sessionId}).catch(()=>{});
    frames.push({time:metadata.timestamp,jpeg:Buffer.from(data,"base64")});
  });
  await session.send("Page.startScreencast",{format:"jpeg",quality:92,everyNthFrame:1});
  return async () => {
    const end = Date.now()/1000;
    await session.send("Page.stopScreencast");
    assert.ok(frames.length>75, "Incomplete screencast");
    const count = Math.round((end-frames[0].time)*30);
    assert.ok(count>300 && count<3000, "Check screen capture timestamps");
    const ff = spawn(process.env.FFMPEG_PATH || "ffmpeg",["-loglevel","error","-y",
      "-f","image2pipe","-framerate","30","-c:v","mjpeg","-i","pipe:0","-an",
      "-c:v","libx264","-threads","4","-preset","veryfast","-crf","16","-pix_fmt","yuv420p",
      "-movflags","+faststart",path.join(output,device+".mp4")],{windowsHide:true,stdio:["pipe","ignore","inherit"]});
    const exit = once(ff,"close");
    for (let f=0,j=0;f<count;f++) {
      while (j+1<frames.length && frames[j+1].time-frames[0].time <= f/30) j++;
      if (!ff.stdin.write(frames[j].jpeg)) await once(ff.stdin,"drain");
    }
    ff.stdin.end();
    assert.equal((await exit)[0],0);
    console.log(device,frames.length,"screen updates,",count,"frames,", (count/30).toFixed(1),"seconds");
  };
}


const dimensions = [[1920,1080],[1440,900],[1366,768],[768,1024],[430,932],[390,844],[375,812],[360,800]];
const titles = [
  ["Watercolour label","The ivory arch","Burgundy seal"],
  ["A lotus of light.","The seal","The crown"],
  ["Glass silhouette","A golden skyline","Brushed gold"],
  ["Steps in ink","A single lotus","A silver ring"],
  ["River currents","In the shade","A leaf of green"],
  ["Morning gold","Open petals","The golden cap"],
  ["Over the steps","A golden arch","A wave of gold"]
];
const rests=[.09,.35,.60,.90], turns=[.225,.475,.74];
const screenshot=(p,name)=>p.screenshot({path:path.join(output,name+".jpg"),quality:91});
const jump=async(page,p)=>page.evaluate(async p=>{
  const r=document.querySelector("[data-chapter=craft][data-edition='"+window.testCode+"']").getBoundingClientRect();
  window.scrollBy({top:r.top+(r.height-innerHeight)*p,behavior:"instant"});
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
},p);
const gotoSection=async(page,section)=>{
  await page.locator("#"+section).evaluate(el=>el.scrollIntoView({behavior:"instant"}));
  await page.waitForSelector("header[data-scene="+section+"]");
};
async function enter(page,i,mobile) {
  await gotoSection(page,"editions");
  const button=page.locator(".select button").nth(i);
  if (mobile) await button.tap(); else await button.click();
  await page.waitForSelector('[data-chapter=editions][data-product="'+i+'"] [data-readable]');
  await page.evaluate(code=>{
    window.testCode=code;
    document.querySelector("[data-chapter=craft][data-edition='"+code+"']").scrollIntoView({behavior:'instant'});
  },codes[i]);
  await page.waitForSelector("[data-chapter=craft][data-edition="+codes[i]+"] [data-readable]");
}
async function check(page,i,k){
  const state=await page.evaluate(()=>{
    const q=document.querySelector("[data-chapter=craft]:not([inert])"), frame=q.querySelector("[data-frame]");
    const buttons=[...q.querySelectorAll("[data-rail] button")];
    const img=q.querySelector("[data-panel][aria-hidden=false] img");
    const box=img.getBoundingClientRect();
    const buttonsLive=buttons.every(b=>{
      const r=b.getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight && r.height>=44 &&
        b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    const title=q.querySelector("h2").getBoundingClientRect();
    return {id:q.dataset.edition,k:+frame.dataset.frame,heading:q.querySelector("h2").textContent.replace(/\s+/g," "),
      pressed:buttons.findIndex(b=>b.getAttribute("aria-pressed")==="true"),
      titleFits:title.bottom < buttons[0].getBoundingClientRect().top && title.right<=innerWidth+1,
      artwork:img.complete && img.naturalWidth>0 && box.width>0 && box.bottom>0 && box.top<innerHeight,
      buttonsLive, back:img.parentElement.style.clipPath.includes("PouchBack")};
  });
  assert.deepEqual(state,{id:codes[i],k,heading:titles[i][k]||names[i],pressed:k,titleFits:true,artwork:true,buttonsLive:true,back:i===6&&k===2});
}
async function verify(page,i,width,mobile) {
  await enter(page,i,mobile);
  const captureAll=width===1440||width===390;
  const prefix="frames/"+width+"-"+codes[i];
  const buttons=page.locator("[data-chapter=craft]:not([inert]) [data-rail] button");
  for(const k of rests.keys()){
    await jump(page,rests[k]);
    await page.locator("[data-chapter=craft]:not([inert]) [data-panel][aria-hidden=false] img").evaluate(el=>el.decode());
    await check(page,i,k);
    if(captureAll) await screenshot(page,prefix+"-"+k);
    if (k===1 && i===1){
      await page.getByRole("button",{name:"Increase light angle"}).click();
      const dial=page.getByRole("slider",{name:"Angle of light over the lotus seal"});
      assert.equal(await dial.getAttribute("aria-valuenow"),"40");
      await dial.press("ArrowDown");
      assert.equal(await dial.getAttribute("aria-valuenow"),"35");
    }
    if(k===3)break;
    const t=turns[k];
    await jump(page,t);
    const sample=()=>page.locator("[data-chapter=craft]:not([inert]) [data-studio]").evaluate(el=>[scrollY,el.style.cssText,...[...el.querySelectorAll("[data-panel]:not([hidden]) [data-print]")].map(e=>e.style.transform)]);
    const mid=await sample();
    assert.ok(mid.length>=3 && mid[1].includes("--turn"));
    await wait(90);
    assert.deepEqual(await sample(),mid);
    if(captureAll)await screenshot(page,prefix+"-turn"+k);
    await jump(page,t-.012);
    await jump(page,t);
    assert.deepEqual(await sample(),mid);
  }
  for (const k of [2,1,0]){await jump(page,rests[k]);await check(page,i,k)}
  // Wait for the compositor to finish the native smooth shortcut before
  // simulating the next independent scroll, including subpixel viewports.
  await page.evaluate(()=>{
    window.shortcutComplete=false;
    document.addEventListener("scrollend",()=>{window.shortcutComplete=true},{once:true});
  });
  if(mobile)await buttons.nth(2).tap(); else await buttons.nth(2).click();
  await page.waitForFunction(()=>{
    const r=document.querySelector("[data-chapter=craft]:not([inert])").getBoundingClientRect();
    return window.shortcutComplete && Math.abs(r.top+(r.height-innerHeight)*.60)<1;
  });
  await check(page,i,2);
  await jump(page,.35);await check(page,i,1);
  await buttons.nth(1).press("End");
  await page.waitForSelector("[data-chapter=craft]:not([inert]) [data-frame='3']");
  await check(page,i,3);
  const trigger=page.locator("[data-chapter=craft]:not([inert]) button[aria-haspopup]");
  const before=await page.evaluate(()=>scrollY);
  await trigger.click();
  const modal=page.getByRole("dialog",{name:"Inspect "+names[i],exact:true});
  await modal.waitFor();
  if(i<3)await page.getByText("Drag to rotate").waitFor({timeout:30000});
  else {
    await modal.locator("img").evaluate(el=>el.decode());
    if(i===6)await modal.getByText("Show back").click();
    await modal.getByRole("button",{name:"Zoom in"}).click();
  }
  await page.keyboard.press("Escape");
  await modal.waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>scrollY),before);
  await check(page,i,3);
  await page.locator('[data-chapter=craft]:not([inert]) a[href="#home"]').click();
  await page.waitForSelector("header[data-scene=home]");
  assert.equal(await page.locator("#home .eyebrow").textContent(),names[i]);
  if(captureAll) {await wait(360);await screenshot(page,prefix+"-home")}
  await gotoSection(page,"hospitality");
  assert.equal(await page.locator("#hospitality .insert img").getAttribute("alt"),names[i]);
  const links=await page.locator("#hospitality .actions a").evaluateAll(els=>els.map(el=>decodeURIComponent(el.href)));
  assert.ok(links.length===3 && links.every(l=>l.includes(names[i])));
  await jump(page,.91);await check(page,i,3);
  await jump(page,0);await check(page,i,0);
  await page.evaluate(()=>scrollBy({top:-innerHeight*1.08,behavior:"instant"}));
  await page.waitForSelector("[data-chapter=editions] [data-readable]");
  assert.equal(await page.locator("[data-chapter=editions]:not([inert]) h2").textContent(),names[i]);

}

async function record(page,i,mobile){
  const session=await page.context().newCDPSession(page);
  const {width,height}=page.viewportSize();
  const device=codes[i]+"-"+(mobile?"mobile":"desktop");
  await enter(page,i,mobile);
  await page.waitForFunction(()=>document.querySelector("[data-chapter=craft]:not([inert]) [data-panel] img").naturalWidth>0);
  await wait(400);
  const {start,range,home}=await page.evaluate(()=>{
    const r=document.querySelector("[data-chapter=craft]:not([inert])").getBoundingClientRect();
    window.clicks=0;
    document.addEventListener("click",()=>window.clicks++);
    return {start:scrollY+r.top,range:r.height-innerHeight,home:scrollY+r.bottom};
  });
  const finish=await capture(session,device);
  await page.evaluate(()=>{
    const samples=window.samples={delta:[],long:[],cls:0};
    const long=new PerformanceObserver(list=>list.getEntries().forEach(e=>samples.long.push(Math.round(e.duration))));
    long.observe({type:"longtask"});
    const layout=new PerformanceObserver(list=>list.getEntries().forEach(e=>{if(!e.hadRecentInput)samples.cls+=e.value}));
    layout.observe({type:"layout-shift"});
    let last;
    function tick(now){if(last)samples.delta.push(now-last);last=now;requestAnimationFrame(tick)}
    requestAnimationFrame(tick);
  });
  await wait(700);
  // Only native vertical input from here to the end of the recording.
  async function advance(target, duration) {
    const delta = target - await page.evaluate(()=>scrollY);
    const strokes = mobile?Math.max(1,Math.ceil(delta/(height*.73))):1;
    for(let k=0;k<strokes;k++) {
      const x=Math.round(width*.60),y=Math.round(height*.78);
      const touch=(type,dy)=>session.send("Input.dispatchTouchEvent",{type,
        touchPoints:type==="touchEnd"?[]:[{x,y:y-dy}]});
      if(mobile) await touch("touchStart",0);
      const total = (target-await page.evaluate(()=>scrollY))/(strokes-k)+(mobile?15:0);
      const begin=performance.now();
      let sent=0, t=0;
      while(t<1) {
        t=Math.min(1,(performance.now()-begin)*strokes/duration);
        const step=Math.round(total*(.18*t+.82*t*t*(3-2*t)));
        if (step>sent) {
          if (mobile) await touch("touchMove",step);
          else await session.send("Input.dispatchMouseEvent",{type:"mouseWheel",x,y:Math.round(height*.5),deltaX:0,deltaY:step-sent});
          sent=step;
        }
        if(t<1) await wait(12);
      }
      if(mobile) {await wait(110);await touch("touchEnd",0);}
      await wait(90);
    }
  }

  for(const k of rests.keys()){
    await advance(start+range*rests[k],k===0?1180:k===3?4040:3380);
    await wait(820);
    await check(page,i,k);
  }
  await advance(home,3620);
  await wait(1400);
  assert.equal(await page.locator("header").getAttribute("data-scene"),i===names.length-1?"home":"editions");
  const metrics=await page.evaluate(()=>{
    const {delta,long,cls}=window.samples;
    delta.sort((a,b)=>a-b);
    return {clicks:window.clicks,frames:delta.length,meanFps:Math.round(1000*delta.length/delta.reduce((a,b)=>a+b)),
      p95FrameMs:+delta[Math.floor(delta.length*.95)].toFixed(1),longTasks:long.length,maxTaskMs:Math.max(0,...long),cls};
  });
  console.log(device,metrics);
  assert.equal(metrics.clicks,0);
  fs.writeFileSync(path.join(output,device+".json"),JSON.stringify(metrics,null,2));
  await finish();

}
async function run(browser,[width,height]){
  const mobile=width<=768;
  const errors=[],pass=[];
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(9000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text()+" "+m.location().url)});
  page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
  try{
    await page.goto(url+"/#editions");await page.waitForSelector("#editions [data-readable]");
    await page.evaluate(()=>document.fonts.ready);
    for(const i of names.keys()){
      if(process.argv.includes("--record")){
        if(![1,6].includes(i))continue;
        if(process.argv.includes("--resume") && fs.existsSync(path.join(output,codes[i]+"-"+(mobile?"mobile":"desktop")+".mp4")))continue;
        await record(page,i,mobile);
      }else {
        if(process.env.ONLY && !process.env.ONLY.split(",").includes(codes[i]))continue;
        await verify(page,i,width,mobile);
      }
      assert.deepEqual(errors,[]);
      pass.push(names[i]);console.log(width,names[i],"passed");
    }
    if(!process.argv.includes("--record")){
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.waitForSelector("main:not([data-motion])");
      await gotoSection(page,"craft");
      const tabs=page.locator("#craft [data-rail] button");
      await tabs.last().click();await page.waitForSelector("#craft [data-frame='3']");
      await tabs.last().press("Home");await page.waitForSelector("#craft [data-frame='0']");
      assert.equal(await page.locator("#craft").evaluate(e=>e.getAnimations({subtree:true}).length),0);
      assert.deepEqual(errors,[]);
      fs.writeFileSync(path.join(output,width+".json"),JSON.stringify({width,height,browser:browser.version(),pass,errors,reducedMotion:true},null,2));
    }
  }catch(err){
    console.error("Failed",width,pass,errors,await page.locator("header").getAttribute("data-scene"));
    await screenshot(page,"check/failed-"+width);throw err;
  }finally{await page.close()}
}
(async()=>{
  for(const dir of ["frames","check"])fs.mkdirSync(path.join(output,dir),{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:["--enable-unsafe-swiftshader"]});
  const cases=dimensions.filter(([w])=>process.argv.slice(2).includes(String(w)));
  try{
    const queue=cases.length?cases:dimensions;
    await Promise.all(Array.from({length:process.argv.includes("--record")?1:3},async()=>{
      while(queue.length) await run(browser,queue.shift());
    }));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
