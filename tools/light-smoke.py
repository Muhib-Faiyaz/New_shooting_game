"""Exercise production deploy, live texture and shadow resizing, pause and touch offline."""
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("scratch/light-ui")
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    for touch in (False, True):
        errors = []
        page = browser.new_page(offline=True, has_touch=touch, viewport={"width":800,"height":450})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: errors.append(r.url[:80]) if r.url.startswith(("http:", "https:")) else None)
        page.evaluate("""() => {
          window.maps = []
          const proto = WebGL2RenderingContext.prototype
          for(const id of ['texStorage2D','texImage2D']){
            const original = proto[id]
            proto[id] = function(...a){
              if (a[3] === a[4] && a[3] >= 128 && a[0] === this.TEXTURE_2D) maps.push(a[3])
              return original.apply(this,a)
            }
          }
        }""")
        page.set_content(Path("dist/index.html").read_text())
        page.evaluate("document.fonts.ready")
        click = page.tap if touch else page.click
        click("#start")
        click("[data-do=deploy]")
        page.wait_for_function("maps.includes(2048)")
        if touch:
            page.wait_for_selector("#touch button")
            assert page.locator("#touch button").count() > 0
        else:
            page.keyboard.down("w")
            page.wait_for_timeout(500)
            page.keyboard.up("w")
            page.keyboard.press("Space")
        for level in ([2,0] if touch else [2,0,1,3,2]):
            graphics = [0, 1, 1, 2][level]
            if level != 2 or page.locator("#screen [data-do=resume]").count():
                click("#screen [data-do=settings]")
                page.select_option("[data-setting=lighting]", str(level))
                page.select_option("[data-setting=quality]",str(graphics))
                if touch:
                    page.screenshot(path=str(out/"touch-settings.png"))
                click(".actions [data-do=pause]")
                page.evaluate("maps.length=0")
                click("#screen [data-do=resume]")
                page.wait_for_function("size=>maps.includes(size)", arg=512<<level)
            page.wait_for_function("size=>maps.includes(size)",arg=[256,448,624][graphics])
            page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))")
            name = ("touch" if touch else "desktop")+str(level)
            page.screenshot(path=str(out/(name+".png")))
            if level == 0 and not touch:
                page.mouse.move(400,225)
                page.mouse.down(button="right")
                page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))")
                page.screenshot(path=str(out/"aim.png"))
                page.mouse.up(button="right")
            if touch:
                click("#pause")
            else:
                page.keyboard.press("p")
            page.wait_for_selector("#screen [data-do=resume]")
            assert page.evaluate("document.querySelector('#world').getContext('webgl2').getError()") == 0
            assert not errors, errors
            print("PASS", name, page.evaluate("maps"), flush=True)
        page.close()
    browser.close()
