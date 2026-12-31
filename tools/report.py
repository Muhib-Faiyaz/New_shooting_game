"""Summarize the benchmark's raw observations. Can also run on a saved JSON file."""
import json
import math
import statistics
import sys
from pathlib import Path


def number(value):
    return 'n/a' if value is None else f'{value:.2f}'


def summary(data, path):
    def span(values):
        lo, hi = min(values), max(values)
        return str(lo) if lo == hi else f'{lo}–{hi}'

    groups = {}
    for run in data['results']:
        groups.setdefault((run['map'], run['name']), []).append(run)
    quality = ['Performance', 'Balanced', 'High'][data['quality']]
    lines = [
        '# Chadabaj Strike performance baseline', '',
        f"Chromium {data['chromium']} • {data['os']} • headless {data['headless']}",
        '', f"CPU {data['cpu']} • {data['logicalProcessors']} browser threads reported • "
        f"Linux cpu.max {data['cpuQuota']} • memory.max {data['memoryLimit']} bytes",
        '', f"Renderer {data['gpu']} • WebGL 2 • timer extension {data['gpuTimer']}",
        '', f"Viewport {data['viewport'][0]} × {data['viewport'][1]} CSS px • DPR {data['dpr']} • "
        f"{quality} • antialias {data['antialias']} • vertical FOV 67°",
        '', f"Seed {data['seed']} • {data['runs']} runs per case • {data['warmup']} warm-up frames "
        f"and {data['frames']} measured frames per run. Audio disabled.",
        '', '## Frame delivery', '',
        'Intervals are measured between browser callbacks. FPS is frames divided by elapsed time. '
        'Low 1% uses the reciprocal of the mean of the slowest 1% of intervals, rounded up. '
        'Short samples make this a tail indicator. Timings are in ms.',
        '', '| Map / case | Frames | Seconds | Buffer px @ ratio | FPS | Run FPS range | Low 1% | Median | p95 | ≤16.67 ms | ≤33.33 ms |',
        '|---|---:|---:|---|---:|---|---:|---:|---:|---:|---:|',
    ]
    costs = []
    resources = []
    for (name, case), runs in groups.items():
        samples = [s for r in runs for s in r['samples']]
        times = sorted(s['frameMs'] for s in samples)
        count = len(times)
        fps = 1000 / statistics.mean(times)
        low = 1000 / statistics.mean(times[-math.ceil(count / 100):])
        p95 = times[math.ceil(count * .95) - 1]
        buffers = sorted({f"{s['width']}×{s['height']} @ {s['ratio']:.2f}" for s in samples})
        label = f'{name} / {case}'
        row = [label, count, number(sum(times)/1000), ', '.join(buffers), number(fps),
               span([round(r['summary']['fps'], 2) for r in runs]), number(low),
               number(statistics.median(times)), number(p95)]
        for target in [60, 30]:
            row.append(f'{sum(t <= 1000 / target for t in times) / count:.1%}')
        lines.append('| ' + ' | '.join(map(str, row)) + ' |')
        def avg(key):
            values = [s[key] for s in samples if s.get(key) is not None]
            return number(statistics.mean(values)) if values else 'n/a'
        gpu_count = sum(s['gpuMs'] is not None for s in samples)
        costs.append('| ' + ' | '.join([label, *map(avg, ['simulationMs','aiMs','submissionMs','gpuMs']),
                     str(gpu_count), avg('restartMs'), number(statistics.mean(r['setupMs'] for r in runs))]) + ' |')
        heap = [round(s['heap']['used'] / 1048576) for s in samples if s['heap']]
        resources.append('| ' + ' | '.join([label, *map(avg, ['calls','triangles','npcs','paths']),
                         span([s['textures'] for s in samples]),span([s['geometries'] for s in samples]),
                         span(heap) if heap else 'n/a']) + ' |')
    lines.extend(['', '## Mean costs in ms', '',
        'AI is included in simulation. CPU submission includes renderer traversal and possible driver waits. '
        'GPU values are completed non-disjoint WebGL timer queries. On SwiftShader they measure software rendering, not a physical GPU. '
        'Setup and restart measure CPU construction separately. Restart frames include reload work in elapsed time.',
        '', '| Map / case | Simulation | AI | CPU submission | GPU | GPU samples | Per restart | Setup |',
        '|---|---:|---:|---:|---:|---:|---:|---:|', *costs,
        '', '## Work and resources', '',
        'Calls and triangles include both passes. NPC and path counts are per-frame means. '
        'Texture and geometry columns are ranges of uploaded objects. Browser heap readings are approximate.',
        '', '| Map / case | Calls | Triangles | NPC | Routes | Textures | Geometries | JS used MiB |',
        '|---|---:|---:|---:|---:|---:|---:|---:|', *resources,
        '', 'Compare like hardware, viewport, effective buffer and settings. Software WebGL results '
        'cannot establish performance on physical GPUs. CPU spans can round to zero at browser clock precision.',
        '', f'[Raw samples]({path.with_suffix(".json").name})'])
    path.with_suffix('.md').write_text('\n'.join(lines) + '\n')


if __name__ == '__main__':
    source = Path(sys.argv[1])
    summary(json.loads(source.read_text()), source)
