"""Capture the same fixed views and draw-only timings from a profile build."""
import argparse
import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("out", type=Path)
parser.add_argument("--level", type=int, choices=range(4), default=2)
parser.add_argument("--html", type=Path, default=Path("scratch/profile/index.html"))
parser.add_argument("--graphics", type=int, choices=range(3), default=0,
                    help="Timing quality. Screenshots always use High.")
parser.add_argument("--timing-only", action="store_true")
parser.add_argument("--map", type=int, choices=range(3), help="Capture a single map")
args = parser.parse_args()
maps = range(3) if args.map is None else [args.map]
args.out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=shutil.which("chromium"),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    errors = []
    results = []
    for shots in [False] if args.timing_only else [True, False]:
        width = 960 if shots else (480 if args.graphics else 640)
        page = browser.new_page(viewport={"width": width, "height": width*9//16}, offline=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.set_content(args.html.read_text())
        page.evaluate("document.fonts.ready")
        page.evaluate("async a=>{window.view=await lightView(...a)}", [2 if shots else args.graphics, args.level])
        renderer = page.evaluate("""() => {
          const gl = document.querySelector('#world').getContext('webgl2')
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
        }""")
        for trial in range(1 if shots else 3):
            for i in maps:
                row = page.evaluate("a=>view(...a)", [i, 2 if shots else 10])
                if errors:
                    raise RuntimeError(errors)
                if shots:
                    page.screenshot(path=str(args.out/f"{i}.png"))
                else:
                    results.append(row)
                print(i, round(row["medianMs"], 1), row["calls"], row["textures"], flush=True)
        page.close()
    report = dict(chromium=browser.version, renderer=renderer, lighting=args.level, graphics=args.graphics, runs=results)
    (args.out/"runs.json").write_text(json.dumps(report, indent=2)+"\n")
    browser.close()
