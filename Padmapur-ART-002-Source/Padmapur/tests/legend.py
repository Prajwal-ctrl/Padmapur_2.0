"""Browser regression for the four-page story and its links into the rest of the site.

Run with Python Playwright against the local site. CHROMIUM_PATH and BASE_URL
are optional. Test both cold anchors and a return with already decoded artwork.
"""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/") + "/#legend"
SIZES = [(1920,1080), (1440,900), (1366,768), (1024,768), (768,1024),
         (430,932), (390,844), (375,812), (360,800)]
PICTURES = ["01-naradas-question", "02-the-falling-lotus",
            "03-the-lotus-city", "04-our-nashik"]
TICK = "()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))"


def verify(browser, w, h):
    errors = []
    page = browser.new_page(viewport={"width":w,"height":h}, has_touch=w<=1024, is_mobile=w<500)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    page.set_default_timeout(20000)
    page.goto(URL)
    story = page.locator("#legend")
    articles = story.locator("article")
    expect(articles).to_have_count(4)
    expect(page.locator("main[data-motion]")).to_have_count(1)
    page.wait_for_function("Math.abs(document.querySelector('#legend').getBoundingClientRect().top)<1.5")
    page.evaluate("document.fonts.ready")

    def move(t):
        story.evaluate("""(book,pos)=>scrollTo({behavior:'instant',
          top:scrollY+book.getBoundingClientRect().top+pos*innerHeight*.9})""", t)
        page.evaluate(TICK)

    def check(i):
        art = articles.nth(i)
        picture = art.locator("img")
        expect(picture).to_have_attribute("src", "/lotus/" + PICTURES[i] + ".webp")
        picture.evaluate("img=>img.decode()")
        expect(story.locator("button").nth(i)).to_have_attribute("aria-current","step")
        assert art.evaluate("""a=>{
          const pic=a.querySelector('img'),text=a.querySelector('.dialogue');
          const r=text.getBoundingClientRect();
          return pic.naturalWidth===1672 && getComputedStyle(pic).opacity==='1' &&
            getComputedStyle(text).opacity==='1' && r.top>=0 && r.bottom<=innerHeight &&
            document.documentElement.scrollWidth<=innerWidth && !!a.querySelector('h2[lang=mr]') &&
            !!a.querySelector('p') && document.querySelector('audio').paused;
        }"""), (w, h, i)

    check(0)
    for i in (1,2,3,2,1,0,3,0):
        move(i)
        check(i)
    # The same coordinates must produce exactly the same mix in either direction.
    for i in range(3):
        values = {}
        for n in (0,1,2,1,2,3,4,3,2,1,0):
            move(i + .2 + .15*n)
            result = articles.evaluate_all("""arr=>arr.map(a=>[
              +getComputedStyle(a.querySelector('img')).opacity,
              +getComputedStyle(a.querySelector('.dialogue')).opacity])""")
            assert sum(p[1]>0 for p in result)<=1 and max(p[0] for p in result)>.35
            assert n not in values or result==values[n], (n,result,values)
            values[n]=result
        assert len({str(v) for v in values.values()})>=4

    # A keyboard reader can turn directly to a page, then follow the river.
    move(0)
    buttons=story.locator(".folio button")
    buttons.nth(2).focus()
    page.keyboard.press("Enter")
    page.wait_for_function("Math.abs(document.querySelector('#legend').getBoundingClientRect().top + 1.8*innerHeight)<1.5")
    check(2)
    page.wait_for_timeout(150)
    page.set_viewport_size({"width":w,"height":h-38})
    page.evaluate(TICK)
    check(2)
    page.set_viewport_size({"width":w,"height":h})
    page.evaluate(TICK)
    check(2)
    story.locator("a[href='#story']").click()
    page.wait_for_function("Math.abs(document.querySelector('#story').getBoundingClientRect().top)<1.5")
    expect(page.locator("#story input")).to_have_value("100")
    page.locator("nav a[href='#legend']").click()
    page.wait_for_function("Math.abs(document.querySelector('#legend').getBoundingClientRect().top)<1.5")
    check(0)
    page.wait_for_timeout(260)
    page.reload()
    page.wait_for_function("document.querySelector('main[data-motion]') && Math.abs(document.querySelector('#legend').getBoundingClientRect().top)<1.5")
    check(0)
    page.emulate_media(reduced_motion="reduce")
    expect(page.locator("main[data-motion]")).to_have_count(0)
    expect(story.locator(".folio")).to_be_hidden()
    for i in range(4):
        article=articles.nth(i)
        article.evaluate("el=>el.scrollIntoView({behavior:'instant'})")
        expect(article.locator("h2")).to_be_in_viewport()
        expect(article.locator("img")).to_be_in_viewport()
    assert not errors, errors
    page.close()
    print(w,h,"PASS — four illustrations, direct link, reversal, keyboard, resize, return, cache and stills")


if __name__=="__main__":
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for size in SIZES:
            verify(chromium,*size)
        chromium.close()
