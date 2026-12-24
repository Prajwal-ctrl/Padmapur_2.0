// Run with Node and Playwright against the local site. Set CHROMIUM_PATH for system Chrome.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const url = process.env.BASE_URL || "http://localhost:3000";
const output = process.env.ART_OUTPUT || "Review/collection";
const names = ["Heritage", "Royal Heritage", "Modern Heirloom", "Silver Can", "River Green", "Lotus Gold", "Lotus Pouch"];
const ids = ["heritage", "royal", "modern", "silver", "green", "gold", "pouch"];
const draft = process.argv.includes("--draft");

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const scene = [...document.querySelectorAll("[data-chapter=editions]")].find(el=>Math.abs(el.getBoundingClientRect().top)<2) || document.querySelector("#editions");
    await Promise.all([...scene.querySelectorAll("img")].map(img => img.decode()));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations))
      .map(a => a.finished.catch(()=>{})));
  });
}

async function review(browser, width, height, device, scale) {
  const mobile = width <= 768;
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,hasTouch:mobile,isMobile:mobile});
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("response", res => {if (res.status() >= 400) errors.push(res.url())});
  const save = (id,opts={})=>page.screenshot({path:path.join(output,device+"-"+id+".png"),...opts});
  try {
    await page.goto(url+"/#editions");
    await page.waitForSelector('header[data-scene=editions]');
    const overviews=page.locator("[data-chapter=editions]");
    const overview=i=>overviews.nth(i);
    const gallery=i=>overview(i).locator(".select");
    const buttons=i=>gallery(i).locator("button");
    let current=0;
    const select = async i => {
      const b = buttons(current).nth(i);
      const {x,y,width:w,height:h} = await b.boundingBox();
      if (mobile) await page.touchscreen.tap(x+w/2, y+h/2);
      else await page.mouse.click(x+w/2,y+h/2);
      await page.mouse.move(1,1);
      await page.waitForFunction(i=>Math.abs(document.querySelectorAll("[data-chapter=editions]")[i].getBoundingClientRect().top)<1,i);
      current=i;
      await settle(page);
      assert.equal(await overview(i).locator("h2").textContent(),names[i]);
      assert.equal(await buttons(i).nth(i).getAttribute("aria-pressed"),"true");
      assert.ok(decodeURIComponent(await overview(i).locator("a[href^=mailto]").getAttribute("href")).includes(names[i]));
    };
    assert.equal(await buttons(0).count(),names.length);
    const visit = async section => {
      await page.locator("#"+section).evaluate(el=>el.scrollIntoView({behavior:"instant"}));
      await page.waitForSelector("#"+section+" .reel[data-live]");
      await settle(page);
    };
    for (const i of names.keys()) {
      await select(i);
      await save(ids[i]);
      const collisions = await overview(i).evaluate(el=>{
        const q = s=>el.querySelector(s).getBoundingClientRect();
        const note=q(".margin-note"), gallery=q(".selection"), actions=q(".collection-actions"), detail=q(".annotation span");
        return [note.bottom > gallery.top && note.right > gallery.left, gallery.bottom > actions.top, detail.top < gallery.bottom && detail.bottom > gallery.top, actions.bottom > innerHeight+1];
      });
      assert.ok(!collisions.some(Boolean),device+" "+ids[i]+" overlap "+collisions);
      console.log(device,ids[i],"clear");
      if (i >= 3 && process.argv.includes("--photos")) {
        const prefix=ids[i]+"-";
        const trigger=overview(i).locator("button.line");
        await trigger.click();
        const dialog=page.getByRole("dialog",{name:"Inspect "+names[i]});
        const photo=dialog.locator("img");
        await photo.evaluate(el=>el.decode());
        await settle(page);
        await save(prefix+"front");
        const start=await photo.boundingBox();
        if(i===6){
          await dialog.getByText("Show back").click();
          await settle(page);
          assert.equal(await photo.getAttribute("alt"),"Lotus Pouch back");
          await save(prefix+"back");
        }
        await dialog.getByRole("button",{name:"Zoom in"}).click();
        assert.ok((await photo.boundingBox()).height > start.height*1.4);
        await dialog.getByRole("button",{name:"Reset zoom"}).click();
        await page.keyboard.press("Escape");
        await dialog.waitFor({state:"detached"});
        assert.ok(await trigger.evaluate(el=>el===document.activeElement));
        const craft=page.locator("[data-chapter=craft]").nth(i);
        await craft.evaluate(el=>el.scrollIntoView({behavior:"instant"}));
        await page.waitForSelector("header[data-scene=craft]");
        assert.equal(await page.locator("#home .eyebrow").textContent(),names[i]);
        const views=craft.locator("button[aria-pressed]");
        for(let v=0;v<4;v++) {
          await views.nth(v).click();
          await page.waitForFunction(v=>{
            const r=document.querySelector("[data-chapter=craft]:not([inert])").getBoundingClientRect();
            return Math.abs(r.top+(r.height-innerHeight)*[.09,.35,.60,.90][v])<1;
          },v);
          await craft.locator("[data-frame='"+v+"'] [aria-hidden=false] img").evaluate(el=>el.decode());
          await settle(page);
          await save(prefix+"study-"+v);
        }
        await visit("home");
        await save(prefix+"home");
        await visit("hospitality");
        assert.ok((await page.locator("#hospitality figcaption").textContent()).includes(names[i]));
        await save(prefix+"gifting");
        await overview(i).evaluate(el=>el.scrollIntoView({behavior:"instant"}));
        await settle(page);
      }
      if (!draft) {
        const box=await gallery(i).boundingBox();
        const pad=Math.min(14,Math.floor(box.x),Math.floor(width-box.x-box.width));
        await save(ids[i]+"-gallery",{clip:{x:box.x-pad,y:box.y-pad,width:box.width+2*pad,height:box.height+2*pad}});
        if (!mobile) {
          const note = await overview(i).locator(".margin-note").boundingBox();
          await save(ids[i]+"-note",{clip:{x:note.x-16,y:note.y-9,width:note.width+32,height:note.height+25}});
          await save(ids[i]+"-detail",{clip:{x:width*.41,y:height*.4,width:width*.57,height:height*.32}});
        }
      }
    }
    if (draft) {
      assert.deepEqual(errors,[]);
      return;
    }
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      for (const [type,x] of [["touchStart",.7],["touchMove",.48],["touchMove",.24],["touchEnd",0]]) {
        await session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x:x*width,y:height*.43}]:[]});
      }
      await page.waitForFunction(()=>Math.abs(document.querySelector("#editions").getBoundingClientRect().top)<1);
      current=0;
      assert.equal(await page.locator("#editions h2").textContent(),names[0]);
    }
    await select(2);
    await buttons(2).nth(2).focus();
    await page.keyboard.press("ArrowLeft");
    await settle(page);
    assert.equal(await page.locator(".select button:focus").textContent(),names[1]);
    const trigger = overview(1).locator("button.line");
    await trigger.click();
    await page.getByText("Drag to rotate").waitFor({timeout:20000});
    await page.keyboard.press("Escape");
    await page.locator("dialog[open]").waitFor({state:"detached"});
    assert.ok(await trigger.evaluate(el=>el===document.activeElement));
    await page.keyboard.press("ArrowRight");
    await settle(page);
    assert.equal(await overview(2).locator("h2").textContent(),names[2]);
    await select(1);
    await page.mouse.move(1,1);
    for (const [j,f] of [-.85,-.59,-.48,-.36,0,.35,.45,.56,.85].entries()) {
      await page.locator("#editions").evaluate((el,f)=>window.scrollBy({top:el.getBoundingClientRect().top + f*el.offsetHeight,behavior:"instant"}),f);
      await settle(page);
      await page.screenshot({path:path.join(output,device+"-scroll-"+j+".jpg"),scale:"css",quality:92});
    }
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.locator("#editions").evaluate(el=>el.scrollIntoView({behavior:"instant"}));
    current=0;
    await select(0);
    assert.equal(await page.locator("#editions").evaluate(el=>el.getAnimations({subtree:true}).length),0);
    assert.deepEqual(errors,[]);
    console.log(device,"viewer, keyboard, scroll, reduced motion passed");
  } finally { await page.close(); }
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:["--enable-unsafe-swiftshader"]});
  try {
    const cases = process.argv.includes("--sizes") ? [[360,640,"small"],[768,1024,"tablet"],[1024,768,"laptop"],[1366,768,"wide"],[320,568,"compact"],[844,390,"landscape"]] : [[1440,900,"desktop"],[390,844,"mobile"]];
    for(const [w,h,device] of cases) await review(browser,w,h,device,draft?1:2);
  } finally {await browser.close()}
})().catch(err=>{console.error(err); process.exitCode=1});
