"""UX-001. Run with Python Playwright against the active Next server.

BASE_URL defaults to http://127.0.0.1:3000. Set UX_OUTPUT for screenshots and
results, CHROMIUM_PATH for a custom Chromium, SOFTWARE_GL=1 for SwiftShader.
"""
import json
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
OUT = Path(os.getenv("UX_OUTPUT", "ux/evidence"))
SIZES = [(1440, 900), (1366, 768), (768, 1024), (390, 844), (375, 812), (360, 800)]
EDITIONS = {
    "Heritage": ("Heritage", "642", "An ivory arch", ["Watercolour", "Ivory frame", "Neck seal"]),
    "Royal": ("Royal Heritage", "0a6", "A golden lotus", ["Crystal base", "Lotus seal", "Crown"]),
    "Modern": ("Modern Heirloom", "951", "A single golden skyline", ["Silhouette", "Skyline", "Gold cap"]),
}
ROYAL_ART = ["/atelier/crystal.webp", "/atelier/seal.webp", "/film/gold.webp", "/atelier/royal.webp"]
SUBJECTS = ["Personal gifting enquiry", "Hospitality enquiry", "Corporate or bulk gifting"]


def visit(page, section):
    page.locator("#" + section).evaluate("el=>el.scrollIntoView({behavior:'instant'})")
    expect(page.locator("header")).to_have_attribute("data-scene", section)


def press(page, target):
    # Avoid locator.click's automatic scroll-into-view hiding (or causing) a jump.
    x, y = target.evaluate("""el=>{
        const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
        if (!el.contains(document.elementFromPoint(x,y))) throw Error('Obscured: '+el.outerHTML);
        return [x,y];
    }""")
    if page.viewport_size["width"] <= 768:
        page.touchscreen.tap(x, y)
    else:
        page.mouse.click(x, y)


def touch_drag(session, x, y, dx, dy):
    for i in range(3):
        session.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if not i else "touchMove",
            "touchPoints": [{"x": x + dx * i / 2, "y": y + dy * i / 2}],
        })
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def snapshot(page, directory, label):
    page.evaluate("""async () => {
        await document.fonts.ready;
        await Promise.all(document.getAnimations()
            .filter(a => Number.isFinite(a.effect.getTiming().iterations))
            .map(a => a.finished.catch(()=>{})));
    }""")
    page.screenshot(path=directory / (label + ".jpg"), quality=92)


def artwork(page, selector, source):
    image = page.locator(selector)
    expect(image).to_have_attribute("src", source)
    expect(image).to_be_visible()
    image.evaluate("el=>el.decode()")


def verify_plate(page, section, code, still):
    scene = "home" if section == "home" else "fold"
    if code != "Royal":
        scene = "shelf-blank" if section == "home" else "fold-blank"
        artwork(page, f"#{section} .cutout img", still)
    else:
        expect(page.locator(f"#{section} .cutout")).to_have_count(0)
    artwork(page, f"#{section} .background", f"/atelier/{scene}.webp")


def check_enquiry(anchor, topic):
    # Inspect the destinations only. No mail client or network request is used.
    uri = urlsplit(anchor.get_attribute("href"))
    assert uri.scheme == "mailto" and uri.path == "namaste@padmapur.in", uri
    assert parse_qs(uri.query) == {"subject": ["Padmapur | " + topic]}, uri


def inspect_and_return(page, section, code, name):
    """Also check the secondary entry points and closing during model loading."""
    trigger = page.locator(f"#{section} button[aria-haspopup]")
    before = page.evaluate("scrollY")
    # Hold this request until dismiss to exercise the loading state deterministically.
    # The craft viewer below uses the real, unrestricted model download and GPU.
    page.evaluate("""() => {
        window.originalFetch = window.fetch;
        window.pendingModel = null;
        window.fetch = (url, options) => {
            if (!String(url).endsWith('.glb')) return window.originalFetch(url, options);
            window.pendingModel = {url, signal: options.signal};
            return new Promise((_, reject) => options.signal.addEventListener('abort',
                () => reject(options.signal.reason), {once:true}));
        };
    }""")
    try:
        press(page, trigger)
        page.wait_for_function("window.pendingModel !== null")
        assert page.evaluate("window.pendingModel.url") == f"/film/{code}.glb"
        dialog = page.get_by_role("dialog", name="Inspect " + name, exact=True)
        expect(dialog.get_by_role("status")).to_contain_text("Loading")
        expect(dialog.locator("img")).to_have_attribute("src", f"/film/{EDITIONS[code][1]}.webp")
        page.keyboard.press("Escape")
        expect(page.locator("dialog[open]")).to_have_count(0, timeout=30000)
        assert page.evaluate("window.pendingModel.signal.aborted")
    finally:
        page.evaluate("() => { window.fetch = window.originalFetch; }")
    expect(trigger).to_be_focused()
    assert page.evaluate("scrollY") == before


def viewer(page, cdp, directory, code, name, requests):
    trigger = page.locator("#craft button[aria-haspopup]")
    before = page.evaluate("scrollY")
    count = len(requests)
    press(page, trigger)
    dialog = page.get_by_role("dialog", name="Inspect " + name, exact=True)
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("status")).to_contain_text("Drag", timeout=60000)
    assert requests[count:] == [f"/film/{code}.glb"], requests
    canvas = dialog.locator("canvas")
    assert canvas.evaluate("(el,name)=>el.width>0 && el.height>0 && el.ariaLabel.startsWith(name)", name)
    snapshot(page, directory, "viewer")
    page.mouse.move(4, 6)
    page.mouse.wheel(0, 700)
    if cdp:
        touch_drag(cdp, 8, 180, 0, -120)
    page.keyboard.press("PageDown")
    page.keyboard.press("Tab")
    assert dialog.evaluate("el=>el.matches(':modal') && el.contains(document.activeElement)")
    x, y = canvas.evaluate("el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}")
    draws = page.evaluate("window.renderCalls")
    if cdp:
        touch_drag(cdp, x, y, 93, -20)
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 110, y - 20, steps=2)
        page.mouse.up()
    page.wait_for_function("n=>window.renderCalls>n", arg=draws)
    during = page.evaluate("scrollY")
    if cdp:
        press(page, dialog.get_by_label("Close viewer"))
    else:
        page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0, timeout=30000)
    expect(trigger).to_be_focused()
    after = page.evaluate("scrollY")
    assert before == during == after, (before, during, after)
    return [before, during, after]


def journey(page, cdp, code, requests):
    width, height = page.viewport_size["width"], page.viewport_size["height"]
    directory = OUT / str(width) / code
    directory.mkdir(exist_ok=True, parents=True)
    name, image_id, description, labels = EDITIONS[code]
    still = f"/film/{image_id}.webp"
    selected = page.locator(".select button[aria-pressed=true]")
    visit(page, "editions")
    start = page.evaluate("scrollY")
    press(page, page.locator(".select").get_by_role("button", name=name, exact=True))
    expect(selected).to_have_text(name)
    expect(page.locator("#editions h2")).to_have_text(name)
    expect(page.locator("#editions .description")).to_contain_text(description)
    check_enquiry(page.locator("#editions a[href^=mailto]"), name + " edition enquiry")
    verify_plate(page, "editions", code, still)
    snapshot(page, directory, "collection")
    assert page.evaluate("scrollY") == start
    inspect_and_return(page, "editions", code, name)

    visit(page, "craft")
    expect(page.locator("#craft")).to_have_attribute("data-edition", code)
    buttons = page.locator("#craft button[aria-pressed]")
    expect(buttons).to_have_text(labels + ["Full bottle"])
    frame = page.locator("#craft [data-frame]")
    expect(frame).to_have_attribute("data-frame", "0")
    # Capture every scroll event, including transient movements restored on close.
    page.evaluate("""() => {
        window.positions = [scrollY];
        window.traceY = () => window.positions.push(scrollY);
        addEventListener('scroll', window.traceY);
    }""")
    paths = ROYAL_ART if code == "Royal" else [f"/atelier/{code.lower()}.webp"] * 4
    for index, label in enumerate(("detail-1", "detail-2", "detail-3", "full")):
        if index:
            press(page, buttons.nth(index))
        expect(frame).to_have_attribute("data-frame", str(index))
        expect(buttons.nth(index)).to_have_attribute("aria-pressed", "true")
        artwork(page, "#craft [data-frame] img", paths[index])
        snapshot(page, directory, label)
    expect(page.locator("#craft h2")).to_have_text(name)
    positions = viewer(page, cdp, directory, code, name, requests)
    expect(selected).to_have_text(name)
    expect(frame).to_have_attribute("data-frame", "3")
    for index in (2, 1, 0, 3):
        press(page, buttons.nth(index))
        expect(frame).to_have_attribute("data-frame", str(index))
    page.wait_for_timeout(400)
    trace = page.evaluate("""() => {
        removeEventListener('scroll', window.traceY);
        return [...window.positions, scrollY];
    }""")
    assert max(trace) == min(trace), trace

    visit(page, "home")
    expect(page.locator("#home .eyebrow")).to_have_text(name)
    verify_plate(page, "home", code, still)
    snapshot(page, directory, "home")
    inspect_and_return(page, "home", code, name)
    visit(page, "hospitality")
    artwork(page, ".case > img", "/film/gift-concept.webp")
    artwork(page, ".insert img", still)
    expect(page.locator(".insert img")).to_have_attribute("alt", name)
    expect(page.locator("#hospitality figcaption")).to_contain_text(name)
    expect(page.locator("#hospitality .invitation")).to_contain_text(description)
    snapshot(page, directory, "gift")
    links = page.locator("#hospitality .actions a")
    expect(links).to_have_count(3)
    if cdp:
        page.locator(".actions").evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
        snapshot(page, directory, "enquiry")
    for i, topic in enumerate(SUBJECTS):
        check_enquiry(links.nth(i), topic + " — " + name)
    for section in ("home", "craft", "editions"):
        start = page.evaluate("scrollY")
        visit(page, section)
        assert page.evaluate("scrollY") < start
        expect(selected).to_have_text(name)
        expect(page.locator("#craft h2")).to_have_text(name)
    return dict(width=width, height=height, edition=name, glb=requests[-1], viewerEntries=3,
                viewerY=positions, maxScrollDelta=max(trace)-min(trace), enquiries=4)


def keyboard_and_touch(page, cdp):
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("document.querySelector('#film').dataset.manual==='true'")
    visit(page, "editions")
    selected = page.locator(".select button[aria-pressed=true]")
    selected.focus()
    for name in ("Heritage", "Royal Heritage", "Modern Heirloom", "Heritage"):
        page.keyboard.press("ArrowRight")
        expect(selected).to_have_text(name)
        expect(selected).to_be_focused()
    if cdp:
        touch_drag(cdp, page.viewport_size["width"] / 2, page.viewport_size["height"] / 2, -100, 0)
        expect(selected).to_have_text("Royal Heritage")
    visit(page, "craft")
    controls = page.locator("#craft button[aria-pressed]")
    start = page.evaluate("scrollY")
    controls.first.focus()
    for key, dest in (("End", 3), ("Home", 0), ("ArrowRight", 1), ("ArrowLeft", 0)):
        page.keyboard.press(key)
        expect(controls.nth(dest)).to_be_focused()
        expect(controls.nth(dest)).to_have_attribute("aria-pressed", "true")
        assert page.evaluate("scrollY") == start


def verify(browser, width, height):
    portrait = width <= 768
    errors, models = [], []
    page = browser.new_page(viewport=dict(width=width, height=height), is_mobile=portrait, has_touch=portrait)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: models.append(urlsplit(req.url).path) if req.url.endswith(".glb") else None)
    page.add_init_script("""const proto = WebGL2RenderingContext.prototype;
        const original = proto.drawElements;
        window.renderCalls = 0;
        proto.drawElements = function(...args) {
            window.renderCalls++;
            return original.apply(this, args);
        };""")
    page.goto(URL + "/")
    page.wait_for_function("document.querySelector('#film').dataset.initializing==='false'")
    page.evaluate("document.fonts.ready")
    cdp = page.context.new_cdp_session(page) if portrait else None
    results = []
    try:
        for code in EDITIONS:
            record = journey(page, cdp, code, models)
            assert not errors, errors
            assert page.evaluate("document.body.scrollWidth<=innerWidth")
            results.append(record)
            print("PASS", record, flush=True)
        keyboard_and_touch(page, cdp)
        assert not errors, errors
        print("PASS", width, "reduced motion, keyboard, repeated switches", flush=True)
    except Exception:
        page.screenshot(path=OUT / f"failed-{width}.jpg")
        print(errors, models, flush=True)
        raise
    finally:
        page.close()
    return results


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        flags = ["--disable-gpu-compositing", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=flags if os.getenv("SOFTWARE_GL") else [])
        report = {"chromium": browser.version, "journeys": []}
        for size in SIZES:
            if os.getenv("WIDTH") and size[0] != int(os.getenv("WIDTH")):
                continue
            report["journeys"].extend(verify(browser, *size))
            (OUT / "results.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        browser.close()
