"""Exercise production 5v5 with real HUD and input, then inspect fixed detail views."""
import argparse
import math
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--details-only', action='store_true')
parser.add_argument('--map', type=int, choices=range(3), help='Check a single map')
parser.add_argument('--out', type=Path, default=Path('scratch/streets'))
args = parser.parse_args()
args.out.mkdir(exist_ok=True, parents=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    errors = []

    def open_game(profile=False, touch=False):
        page = browser.new_page(offline=True, has_touch=touch, viewport={'width': 800, 'height': 450})
        page.set_default_timeout(60000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('request', lambda r: errors.append(r.url[:80]) if r.url.startswith(('http:', 'https:')) else None)
        page.set_content(Path('scratch/profile/index.html' if profile else 'dist/index.html').read_text())
        page.evaluate('document.fonts.ready')
        return page

    def check(page, name):
        assert page.evaluate("document.fonts.check('700 76px Bangla','ঢাকা চট্টগ্রাম')")
        assert page.evaluate("document.querySelector('#world').getContext('webgl2').getError()") == 0
        assert not errors, errors
        page.screenshot(path=str(args.out / (name + '.png')))
        print('PASS', name, flush=True)

    if not args.details_only:
        for index, touch in [(0, False), (1, False), (2, False), (0, True)]:
            if args.map is not None and index != args.map:
                continue
            page = open_game(touch=touch)
            click = page.tap if touch else page.click
            click('#map')
            click(f'[data-do=map{index}]')
            click('.actions [data-do=play]')
            click('#start')
            click('[data-do=deploy]')
            page.wait_for_function("document.querySelector('#world').dataset.engine && document.querySelector('#hud').width===innerWidth")
            if touch:
                click('#touch .fire')
            else:
                page.keyboard.down('w')
                page.keyboard.down('Space')
            page.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
            if not touch:
                page.keyboard.up('w')
                page.keyboard.up('Space')
            check(page, 'touch' if touch else f'play-{index}')
            if touch:
                click('#pause')
            else:
                page.keyboard.press('p')
            page.wait_for_selector('[data-do=resume]')
            click('[data-do=resume]')
            page.wait_for_selector('#screen', state='hidden')
            page.close()

    page = open_game(profile=True)
    page.evaluate('async()=>{window.view=await lightView(2,2)}')
    page.evaluate('''() => {
        const draw = CanvasRenderingContext2D.prototype.fillText
        window.sizes = new Set()
        CanvasRenderingContext2D.prototype.fillText = function(...args) {
            if(this.canvas.width === 2048) window.sizes.add(this.canvas.height)
            return draw.apply(this,args)
        }
    }''')
    for i, pose in [
        (2, [22.48, -3, 1.23, -0.19]),
        (0, [-2, 11, -math.pi / 2, 0.1]),
        (1, [8.6, 20, 0, 0.08]),
    ]:
        if args.map is not None and i != args.map:
            continue
        page.evaluate('args=>view(...args)', [i, 1, pose])
        check(page, f'detail-{i}')
        sizes = page.evaluate('()=>{const h=[...window.sizes]; window.sizes.clear(); return h}')
        assert len(sizes) == 1 and sizes[0] <= 2048, sizes
        print('Atlas', i, '2048 x', sizes[0], flush=True)
    browser.close()
