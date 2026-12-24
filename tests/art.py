"""Run against an active local Next server with Python Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
ASSETS = ["river","ghats","foil","fold","crystal","seal","royal","home","fold-blank","shelf-blank"]


def jump(page, name, part=0):
    page.evaluate("""([id,part])=>{
      const el=document.getElementById(id);
      scrollTo({top:scrollY+el.getBoundingClientRect().top+
        part*(el.offsetHeight-innerHeight),behavior:'instant'})
    }""", [name, part])
    page.wait_for_timeout(140)


def verify(browser, width, height):
    errors = []
    seen = set()
    page = browser.new_page(viewport={"width":width,"height":height},
                            is_mobile=width < 500, has_touch=width < 500)
    page.set_default_timeout(12000)
    page.on("pageerror", lambda err:errors.append(str(err)))
    page.on("console", lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    page.on("response",lambda r:seen.add(r.url) if r.ok else None)
    page.goto(BASE + "/")
    page.evaluate("document.fonts.ready")
    btn = lambda name:page.get_by_role("button", name=name, exact=True)
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    expect(page.locator("h1")).to_contain_text("Aai and I")
    btn("Open menu").click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0)
    btn("River soundscape").click()
    expect(btn("River soundscape")).to_have_attribute("aria-pressed","true")
    btn("River soundscape").click()
    jump(page,"film",1)
    expect(page.locator("#film canvas")).to_have_attribute("aria-label","Padmapur — Offering")
    expect(page.locator("#film h2")).to_be_visible()
    page.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.endsWith('padmapur-0361.webp'))")
    jump(page,"film",.24)
    expect(page.locator("#film canvas")).to_have_attribute("aria-label","Padmapur — Trimbakeshwar")
    jump(page,"story")
    slider = page.get_by_role("slider",name="Compare ink and gold")
    jump(page,"story",.7)
    assert 30 < int(slider.input_value()) < 90
    jump(page,"story",0)
    btn("Unfold the ghats").click()
    expect(slider).to_have_value("50")
    slider.focus()
    page.keyboard.press("ArrowLeft")
    expect(slider).to_have_value("49")
    btn("Gold foil").click()
    expect(slider).to_have_value("0")
    page.locator("#story").get_by_role("button",name="Watercolour",exact=True).click()
    expect(slider).to_have_value("100")
    jump(page,"story",.7)
    # A manually selected watercolour is still the visitor’s choice on return.
    expect(slider).to_have_value("100")
    jump(page,"story",0)
    expect(slider).to_have_value("100")
    page.get_by_role("link",name="See the full bottle").click()
    page.wait_for_function("Math.abs(document.getElementById('editions').getBoundingClientRect().top)<2")
    page.wait_for_timeout(120)
    btn("Modern Heirloom").click()
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Modern Heirloom")
    expect(page.locator("#home .eyebrow")).to_have_text("Modern Heirloom")
    expect(page.locator("#hospitality figcaption")).to_contain_text("Modern Heirloom")
    assert "Modern%20Heirloom" in page.locator("[data-chapter=editions]:not([inert]) a[href^='mailto']").get_attribute("href")
    for edition in ("Silver Can", "River Green", "Lotus Gold", "Lotus Pouch", "Heritage"):
        page.keyboard.press("ArrowRight")
        expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text(edition)
    expect(page.locator("#home .cutout img")).to_have_attribute("src","/film/642.webp")
    if width < 500:
        session=page.context.new_cdp_session(page)
        for kind, x in (("touchStart",270), ("touchMove",185), ("touchMove",90), ("touchEnd",0)):
            session.send("Input.dispatchTouchEvent",{"type":kind, "touchPoints":[{"x":x,"y":height/2}] if x else []})
        expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Royal Heritage")
        btn("Heritage").click()
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Heritage")
    jump(page,page.locator("[data-chapter=editions]:not([inert])").evaluate("el=>el.nextElementSibling.id"))
    btn("Neck seal").click()
    btn("Full bottle").click()
    assert not [u for u in seen if u.endswith(".glb")]
    page.locator("#craft button[aria-haspopup]").click()
    expect(page.get_by_role("dialog",name="Inspect Heritage",exact=True)).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0)
    jump(page,"editions")
    btn("Royal Heritage").click()
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Royal Heritage")
    jump(page,page.locator("[data-chapter=editions]:not([inert])").evaluate("el=>el.nextElementSibling.id"))
    btn("Lotus seal").click()
    angle=page.get_by_role("slider",name="Angle of light over the lotus seal")
    btn("Increase light angle").click()
    expect(angle).to_have_attribute("aria-valuenow","40")
    angle.press("ArrowDown")
    expect(angle).to_have_attribute("aria-valuenow","35")
    btn("Crown").click()
    btn("Full bottle").click()
    page.wait_for_timeout(450)
    page.locator("#craft-royal").get_by_role("button",name="Inspect in 360°").click()
    expect(page.get_by_role("dialog",name="Inspect Royal Heritage")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0)
    jump(page,"editions")
    btn("Heritage").click()
    jump(page,page.locator("[data-chapter=editions]:not([inert])").evaluate("el=>el.nextElementSibling.id"))
    jump(page,"home")
    page.wait_for_timeout(400)
    expect(page.locator("#home .eyebrow")).to_have_text("Heritage")
    page.locator("#home").get_by_role("button",name="Inspect in 360°").click()
    expect(page.get_by_role("dialog",name="Inspect Heritage")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0)
    jump(page,"hospitality")
    jump(page,"editions")
    btn("Royal Heritage").click()
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Royal Heritage")
    jump(page,page.locator("[data-chapter=editions]:not([inert])").evaluate("el=>el.nextElementSibling.id"))
    jump(page,"home")
    page.wait_for_timeout(480)
    missing = [a for a in ASSETS if BASE + "/atelier/" + a + ".webp" not in seen]
    assert not missing, missing
    jump(page,"editions")
    btn("Modern Heirloom").click()
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Modern Heirloom")
    jump(page,page.locator("[data-chapter=editions]:not([inert])").evaluate("el=>el.nextElementSibling.id"))
    page.emulate_media(reduced_motion="reduce")
    jump(page,"film")
    expect(page.locator("#film")).to_have_attribute("data-manual","true")
    page.get_by_label("Chapter",exact=True).select_option("5")
    expect(page.locator("#film h2")).to_be_visible()
    page.goto(BASE + "/cinematic-preview")
    expect(page.get_by_label("Chapter",exact=True).locator("option")).to_have_count(13)
    expect(page.locator(".film-exit")).to_have_attribute("href","/#editions")
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("document.querySelector('[data-cinematic]').dataset.manual==='false'")
    page.evaluate("scrollTo(0,document.body.scrollHeight)")
    page.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.endsWith('padmapur-0840.webp'))")
    page.locator(".film-exit").click()
    page.wait_for_function("Math.abs(document.getElementById('editions')?.getBoundingClientRect().top)<2")
    expect(page.locator("[data-chapter=editions]:not([inert]) h2")).to_have_text("Heritage")
    expect(page.locator("#craft")).to_have_attribute("data-edition","Heritage")
    assert not errors, errors
    page.close()
    print(width, height, "PASS — art, controls, touch/keyboard, edition, modal, reduced motion, full film, deep links, console")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--disable-gpu-compositing","--enable-unsafe-swiftshader","--use-angle=swiftshader"] if os.getenv("SOFTWARE_GL") else [])
        for size in [(1440,900),(390,844)]:
            verify(browser,*size)
        browser.close()
