"""TASK-001. Run against next start or next dev with Python Playwright and Pillow."""
import io
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from PIL import Image, ImageChops, ImageStat

URL = os.getenv("BASE_URL","http://127.0.0.1:3000/")
OUT = Path(os.getenv("SHOTS","viewer-shots"))
OUT.mkdir(parents=True, exist_ok=True)
PRODUCTS = [("Heritage","Heritage","642"), ("Royal Heritage","Royal","0a6"), ("Modern Heirloom","Modern","951")]
LAYOUT = """el=>[scrollX,scrollY,document.body.clientWidth,document.querySelector('header').getBoundingClientRect().width,
  el.getBoundingClientRect().left,el.getBoundingClientRect().top]"""

def gesture(cdp, points):
    for i, coords in enumerate(points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchMove" if i else "touchStart",
            "touchPoints":[{"id":j+1,"x":x,"y":y} for j,(x,y) in enumerate(coords)]})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})

def image(page, name=None):
    page.wait_for_timeout(180)
    data=page.screenshot(path=OUT/(name+".png") if name else None)
    return Image.open(io.BytesIO(data)).convert("RGB")

def delta(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3

def select(page,i):
    page.locator(".select button").nth(i).click()
    trigger=page.locator("#editions button.line").first
    trigger.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    page.wait_for_timeout(250)
    return trigger

def verify_closed(page,trigger,before,i):
    expect(page.locator("dialog")).to_have_count(0)
    expect(trigger).to_be_focused()
    assert trigger.evaluate(LAYOUT)==before, (before,trigger.evaluate(LAYOUT))
    expect(page.locator(".select button").nth(i)).to_have_attribute("aria-pressed","true")

def open_ready(page,trigger,name):
    trigger.click()
    dialog=page.get_by_role("dialog", name="Inspect "+name)
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("status")).to_contain_text("Drag",timeout=60000)
    return dialog

def exercise(browser,w,h):
    mobile=w<500
    page=browser.new_page(viewport={"width":w,"height":h},has_touch=mobile,is_mobile=mobile)
    page.set_default_timeout(60000)
    cdp=page.context.new_cdp_session(page)
    errors,models=[],[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" or "Too many active WebGL" in msg.text else None)
    page.on("request",lambda req: models.append(req.url.split("/")[-1]) if req.url.endswith(".glb") else None)
    page.add_init_script("""window.draws=0;
      const proto=WebGL2RenderingContext.prototype;
      const draw=proto.drawElements;
      proto.drawElements=function(...args){window.draws++;return draw.apply(this,args)};""")
    page.goto(URL)
    page.wait_for_timeout(650)
    assert not models
    for i in (1,0,2):
        name,model,still=PRODUCTS[i]
        trigger=select(page,i)
        before=trigger.evaluate(LAYOUT)
        assert before[1]>0
        dialog=open_ready(page,trigger,name)
        assert models[-1]==model+".glb",models
        canvas=dialog.locator("canvas")
        close=dialog.get_by_label("Close viewer")
        box=canvas.bounding_box()
        x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
        print(w,name,"ready",flush=True)
        base=image(page,f"{w}-{i}")
        page.mouse.move(6,9)
        page.mouse.wheel(0,700)
        if mobile:
            gesture(cdp,[[(12,80)],[(12,46)],[(12,10)]])
        page.keyboard.press("PageDown")
        page.wait_for_timeout(260)
        assert trigger.evaluate(LAYOUT)==before
        assert page.evaluate("document.querySelector('dialog').matches(':modal')")
        trigger.evaluate("el=>el.focus()")
        assert dialog.evaluate("d=>d.contains(document.activeElement)")
        close.focus()
        for key in ["Tab"]*7+["Shift+Tab"]*7:
            page.keyboard.press(key)
            assert dialog.evaluate("d=>d.contains(document.activeElement)")
        print(w,name,"gestures",flush=True)
        page.mouse.move(x,y)
        if mobile:
            gesture(cdp,[[(x,y)],[(x+53,y-24)],[(x+108,y-34)]])
        else:
            page.mouse.down()
            page.mouse.move(x+125,y-40,steps=3)
            page.mouse.up()
        print(w,name,"turned",flush=True)
        turned=image(page,f"{w}-{i}-turn")
        changes=[delta(base,turned)]
        if mobile:
            gesture(cdp,[[(x-d,y),(x+d,y)] for d in (58,75,96)])
        else:
            page.mouse.wheel(0,-360)
        print(w,name,"zoom",flush=True)
        zoom=image(page)
        changes.append(delta(turned,zoom))
        if mobile:
            gesture(cdp,[[(x-d,y),(x+d,y)] for d in (96,75,58)])
        else:
            page.mouse.wheel(0,360)
        changes.append(delta(zoom,image(page)))
        assert trigger.evaluate(LAYOUT)==before
        print(w,name,"reset",flush=True)
        dialog.get_by_label("Reset camera").click()
        page.mouse.move(5,5)
        reset=image(page)
        difference=delta(base,reset)
        print(w,name,"rotation/zoom deltas", [round(n,2) for n in changes],"reset",round(difference,3),flush=True)
        assert min(changes)>.2 and difference<.3
        print(w,name,"keyboard",flush=True)
        canvas.focus()
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowUp")
        rotated=image(page)
        assert delta(reset,rotated)>.2
        for key in ("ArrowDown","ArrowRight","Home"):
            page.keyboard.press(key)
        page.wait_for_timeout(350)
        assert trigger.evaluate(LAYOUT)==before
        draws=page.evaluate("draws")
        page.wait_for_timeout(350)
        assert draws>0 and draws==page.evaluate("draws")
        if i==1 and page.evaluate("document.fullscreenEnabled"):
            dialog.get_by_label("Enter fullscreen").click()
            page.wait_for_function("!!document.fullscreenElement")
            dialog.get_by_label("Exit fullscreen").click()
            page.wait_for_function("!document.fullscreenElement")
        print(w,name,"close",flush=True)
        page.keyboard.press("Escape")
        verify_closed(page,trigger,before,i)
        # Second fully rendered load. Exercise controls with reduced motion.
        page.emulate_media(reduced_motion="reduce")
        trigger=select(page,i)
        stable=trigger.evaluate(LAYOUT)
        dialog=open_ready(page,trigger,name)
        assert dialog.evaluate("el=>getComputedStyle(el).animationName")=="none"
        dialog.get_by_label("Zoom in").click()
        dialog.get_by_label("Zoom out").click()
        dialog.get_by_label("Reset camera").click()
        dialog.get_by_label("Close viewer").click()
        verify_closed(page,trigger,stable,i)
        page.emulate_media(reduced_motion="no-preference")
        print(w,name,"PASS",before,"fullscreen available",page.evaluate("document.fullscreenEnabled"))
    print(w,"errors",errors)
    assert not errors
    page.close()

def negative_and_repeat(browser,w,h):
    page=browser.new_page(viewport={"width":w,"height":h},is_mobile=w<500,has_touch=w<500)
    issues=[]
    page.on("pageerror",lambda e:issues.append(str(e)))
    page.on("console",lambda m:issues.append(m.text) if m.type=="error" or "Too many active WebGL" in m.text else None)
    page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return (window.noGL && kind==="webgl2")?null:get.call(this,kind,...args)
      };
      const original=window.fetch;
      window.fetch=function(url,opts){
        if(String(url).endsWith('.glb')){
          if(window.mode==='wait')return new Promise((resolve,reject)=>{
            opts.signal.addEventListener("abort",()=>{window.cancelled++;reject(opts.signal.reason)},{once:true})});
          if(window.mode==='fail')return Promise.reject(new TypeError('Simulated failed download'));
        }
        return original.apply(this,arguments)
      };window.cancelled=0;""")
    page.goto(URL)
    page.wait_for_timeout(650)
    for i,(name,model,poster) in enumerate(PRODUCTS):
        trigger=select(page,i)
        before=trigger.evaluate(LAYOUT)
        for scenario in ["noGL","fail","wait"]:
            page.evaluate("mode=>{window.mode=mode;window.noGL=(mode==='noGL')}",scenario)
            for n in range(10 if scenario=="wait" else 1):
                trigger.click()
                still=page.locator("dialog img")
                expect(still).to_have_attribute("src","/film/"+poster+".webp")
                status=page.locator("dialog [role=status]")
                if scenario=="wait":
                    expect(status).to_contain_text("Loading")
                else:
                    expect(status).to_contain_text("unavailable")
                if n==0 and i==1:
                    page.wait_for_timeout(340)
                    image(page,f"{w}-{scenario}")
                page.mouse.move(8,8)
                page.mouse.wheel(0,700)
                assert before==trigger.evaluate(LAYOUT)
                if n%2: page.keyboard.press("Escape")
                else: page.get_by_label("Close viewer").click()
                verify_closed(page,trigger,before,i)
        print(w,name,"fallback + 10 repeated early closes PASS")
    assert page.evaluate("cancelled")==30
    assert not issues,issues
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(ignore_default_args=["--hide-scrollbars"],executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--disable-gpu-compositing","--enable-unsafe-swiftshader","--use-angle=swiftshader"] if os.getenv("SOFTWARE_GL") else [])
        for w,h in [(1366,820),(390,844)]:
            if os.getenv("WIDTH") and int(os.environ["WIDTH"])!=w:continue
            if os.getenv("SUITE")!="fallback": exercise(browser,w,h)
            if os.getenv("SUITE")!="interaction": negative_and_repeat(browser,w,h)
        browser.close()
