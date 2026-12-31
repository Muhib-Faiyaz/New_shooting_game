"""Desktop overlay smoke check. Run after both builds."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium,
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(offline=True, viewport={'width': 960, 'height': 540})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(Path('scratch/profile/index.html').read_text())
    page.click('#start')
    page.click('[data-do=deploy]')
    panel = page.locator('#strike-profiler')
    assert not panel.count()
    page.screenshot(path='scratch/before.png')
    page.keyboard.press('F8')
    panel.wait_for(state='visible')
    page.wait_for_function("document.querySelector('#strike-profiler').textContent.includes('triangles')")
    print(panel.inner_text())
    assert 'NaN' not in panel.inner_text()
    page.screenshot(path='scratch/overlay.png')
    page.keyboard.press('F8')
    panel.wait_for(state='hidden')
    page.keyboard.press('p')
    page.wait_for_selector('[data-do=resume]')
    page.close()
    page = browser.new_page(offline=True)
    page.set_content(Path('dist/index.html').read_text())
    page.keyboard.press('F8')
    assert not page.locator('#strike-profiler').count()
    assert page.evaluate("typeof window.strikeBenchmark === 'undefined'")
    assert not errors, errors
    print('PASS disabled by default, toggle, pause, production exclusion')
    browser.close()
