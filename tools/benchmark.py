"""Capture an offline profile build in Chromium and export per-frame reports."""
import argparse
import json
import platform
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

from report import summary


def field(path, prefix=''):
    source = Path(path)
    if source.is_file():
        for line in source.read_text().splitlines():
            if line.startswith(prefix):
                return line.split(':')[-1].strip()
    return None


def capture(args):
    errors = []
    with sync_playwright() as pw:
        executable = args.chromium
        if not executable and not Path(pw.chromium.executable_path).exists():
            executable = shutil.which('chromium')
        browser = pw.chromium.launch(
            executable_path=executable,
            headless=not args.headed,
            args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if args.software else [],
        )
        page = browser.new_page(viewport=dict(width=args.width, height=args.height), offline=True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: print(m.text[:150], flush=True) if m.type in ('log', 'error') else None)
        page.set_content(Path('scratch/profile/index.html').read_text())
        page.evaluate('document.fonts.ready')
        options = {k: vars(args)[k] for k in ('seed', 'quality', 'runs', 'warmup', 'frames')}
        data = page.evaluate('options => window.strikeBenchmark(options)', options)
        data.update(os=platform.platform(), chromium=browser.version, headless=not args.headed)
        browser.close()
    if errors:
        raise RuntimeError(errors)
    if len(data['results']) != 8 * args.runs:
        raise RuntimeError('Incomplete scenario set')
    for run in data['results']:
        samples = run['samples']
        if len(samples) != args.frames or any(s['calls'] <= 0 or s['frameMs'] <= 0 for s in samples):
            raise RuntimeError(f"Invalid samples for {run['name']} on {run['map']}")
    data.update(cpu=field('/proc/cpuinfo', 'model name'), cpuQuota=field('/sys/fs/cgroup/cpu.max'),
                memoryLimit=field('/sys/fs/cgroup/memory.max'))
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    defaults = dict(seed=42, quality=0, width=960, height=540, runs=3, warmup=15, frames=120)
    for name, default in defaults.items():
        parser.add_argument('--' + name, type=int, default=default)
    parser.add_argument('--chromium')
    parser.add_argument('--software', action='store_true')
    parser.add_argument('--headed', action='store_true')
    parser.add_argument('--out', default='scratch/benchmark')
    args = parser.parse_args()
    output = Path(args.out)
    output.parent.mkdir(exist_ok=True, parents=True)
    data = capture(args)
    output.with_suffix('.json').write_text(json.dumps(data, indent=2) + '\n')
    summary(data, output)
    print('Saved', output.with_suffix('.json'), 'and', output.with_suffix('.md'))
