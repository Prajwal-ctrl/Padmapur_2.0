// Run with Playwright and system Chrome. --record uses FFMPEG_PATH and ART_OUTPUT.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const output = process.env.ART_OUTPUT || "Review/continuous";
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


async function itinerary(page){
  return page.evaluate(()=>{
    const stops=[];
    for(const scene of document.querySelectorAll("main > [data-chapter]")){
      const {top,height}=scene.getBoundingClientRect();
      const overview=scene.dataset.chapter==="editions";
      const durations=overview?[.34]:[.09,.35,.6,.9];
      durations.forEach((p,k)=>stops.push({
        y:Math.round(scrollY+top+p*(height-innerHeight)),product:+scene.dataset.product,frame:overview?-1:k
      }));
    }
    stops.push({y:Math.round(scrollY+document.querySelector("#home").getBoundingClientRect().top+4),frame:4});
    return stops;
  });
}

async function inspectStop(page,stop){
  await page.waitForFunction(({product,frame})=>{
    if(frame===4)return document.querySelector("header").dataset.scene==="home";
    const active=document.querySelector("[data-chapter]:not([inert])");
    if(!active || +active.dataset.product!==product || !active.querySelector("[data-readable]"))return false;
    if(frame<0)return active.dataset.chapter==="editions";
    return active.querySelector("[data-frame]")?.dataset.frame===String(frame);
  },stop,{timeout:3000});
  if(stop.frame===4){
    assert.equal(await page.locator("#home .eyebrow").textContent(),names.at(-1));
    return;
  }
  const scene=page.locator("[data-chapter]:not([inert])");
  if(stop.frame<0){
    assert.equal(await scene.locator("h2").textContent(),names[stop.product]);
    assert.equal(await scene.locator(".select button").count(),7);
    assert.equal(await scene.locator("[aria-pressed=true]").textContent(),names[stop.product]);
    assert.ok(decodeURIComponent(await scene.locator("a[href^=mailto]").getAttribute("href")).includes(names[stop.product]));
  }else{
    assert.equal(await scene.getAttribute("data-edition"),codes[stop.product]);
    assert.equal(await scene.locator("[data-rail] button").nth(stop.frame).getAttribute("aria-pressed"),"true");
    if(stop.frame===3)assert.equal(await scene.locator("h2").textContent(),names[stop.product]);
  }
}

async function record(page,mobile){
  const device=mobile?"mobile":"desktop";
  const session=await page.context().newCDPSession(page);
  const {width,height}=page.viewportSize();
  const stops=await itinerary(page);
  await page.evaluate(()=>{window.clicks=0;document.addEventListener("click",()=>window.clicks++)});
  const finish=await capture(session,device);
  await wait(600);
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

  for(const stop of stops){
    await advance(stop.y,stop.frame<1||stop.frame===4?1420:1100);
    await inspectStop(page,stop);
    if(stop.frame===3)console.log(device,names[stop.product],"complete");
    await wait(stop.frame<0?550:275);
  }
  await wait(1100);
  assert.equal(await page.evaluate(()=>window.clicks),0);
  await finish();
}

async function verify(page,mobile) {
  const list=await itinerary(page);
  assert.equal(list.length,names.length*5+1);
  assert.equal(await page.locator(".explore,.prev,.next").count(),0);
  const go=async stop=>{
    await page.evaluate(y=>scrollTo({top:y,behavior:"instant"}),stop.y);
    await inspectStop(page,stop);
  };
  for(const stop of list)await go(stop);
  for(const stop of list.slice().reverse())await go(stop);
  for(const index of [6,1,4,0,5,2,3]){
    const button=page.locator("[data-chapter=editions]:not([inert]) .select button").nth(index);
    if(mobile)await button.tap();else await button.click();
    await inspectStop(page,list[index*5]);
    await page.waitForTimeout(230);
    await page.screenshot({path:path.join(output,(mobile?"mobile":"desktop")+"-"+codes[index]+".jpg"),quality:90});
    await go(list[index*5+1]);
    await page.locator("[data-chapter=craft]:not([inert]) a[href^='#editions']").click();
    await inspectStop(page,list[index*5]);
  }
  const active=page.locator("[data-chapter=editions]:not([inert]) .select button[aria-pressed=true]");
  await active.focus();
  for(const [key,i] of [["End",6],["ArrowRight",0],["ArrowLeft",6],["Home",0]]){
    await page.keyboard.press(key);
    await inspectStop(page,list[i*5]);
    assert.ok(await active.evaluate(b=>document.activeElement===b));
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.waitForSelector("main:not([data-motion])");
  for(const stop of await itinerary(page)){
    await page.evaluate(y=>scrollTo({top:y,behavior:"instant"}),stop.y);
    if(stop.frame>=0 && stop.frame<4){
      await page.waitForFunction(s=>document.querySelectorAll("[data-chapter=craft]")[s.product]
        .querySelector("[data-frame]").dataset.frame===String(s.frame),stop);
    }
  }
  console.log("All 35 stops forward and reverse, shortcuts, keyboard and reduced motion passed");
}

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
  try {
    for(const mobile of [false,true]) {
      if(process.argv.includes(mobile?"--desktop":"--mobile")) continue;
      const errors=[];
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
        isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
      page.setDefaultTimeout(15000);
      page.on("pageerror",error=>errors.push(error.message));
      page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text()+" "+msg.location().url)});
      page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
      try {
        await page.goto(url+"/#editions");
        await page.waitForSelector("#editions .reel[data-readable]");
        await page.evaluate(async()=>{await document.fonts.ready;
          await Promise.all([...document.querySelectorAll("#editions img")].map(im=>im.decode()))});
        if(process.argv.includes("--record")) await record(page,mobile);
        else await verify(page,mobile);
        assert.deepEqual(errors,[]);
        console.log(mobile?"Mobile":"Desktop","passed, no console or network errors");
      } finally {
        if(errors.length) console.log(errors);
        await page.close();
      }
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
