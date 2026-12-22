#!/usr/bin/env python3
"""Regenerate chapter 1's definition diagrams and smooth factorial curve."""
from pathlib import Path
import math
import re

IMAGES = Path(__file__).resolve().parents[1] / 'src/assets/images'


def curve(function, derivative, project, start, end, segments=32):
    """Cubic Hermite segments share tangents, with no corners at samples."""
    step = (end - start) / segments
    x, y = project(start, function(start))
    commands = [f'M {x:.3f} {y:.3f}']
    for i in range(segments):
        a, b = start + i * step, start + (i + 1) * step
        controls = [
            project(a + step / 3, function(a) + derivative(a) * step / 3),
            project(b - step / 3, function(b) - derivative(b) * step / 3),
            project(b, function(b)),
        ]
        commands.append('C ' + ' '.join(f'{x:.3f} {y:.3f}' for x, y in controls))
    return ' '.join(commands)


def factorial_curve():
    path = IMAGES / 'complexity-classes.svg'
    source = path.read_text(encoding='utf-8')
    # Gamma(n+1) agrees with n! at every integer. Its continuous extension
    # supplies the curve between integer input sizes, only for illustration.
    factorial = lambda n: math.gamma(n + 1)
    derivative = lambda n: (factorial(n + 0.00001) - factorial(n - 0.00001)) / 0.00002
    project = lambda n, cost: (86 + 859 * (n - 1) / 11, 428 - 358 * cost / 90)
    data = curve(factorial, derivative, project, 1, 5)
    replacement = f'<path data-analysis-curve="factorial" d="{data}" stroke="#8049aa" stroke-dasharray="7 4" stroke-linecap="round"/>'
    source, count = re.subn(r'<(?:polyline|path)\b[^>]*stroke="#8049aa"[^>]*/>', replacement, source)
    if count != 1:
        raise ValueError('Expected exactly one factorial curve')
    path.write_text(source, encoding='utf-8')


def definition_chart(kind):
    upper = kind == 'big-o'
    title = 'کران بالای مجانبی' if upper else 'کران پایین مجانبی'
    description = ('پس از آستانه، منحنی آبیِ هزینه زیر منحنی سبزِ کران بالا قرار دارد.' if upper else
                   'پس از آستانه، منحنی آبیِ هزینه بالای منحنی سبزِ کران پایین قرار دارد.')
    project = lambda n, cost: (80 + 84 * n, 350 - 320 * cost / 210)
    slow, fast = lambda n: n * n + 4 * n, lambda n: 2 * n * n
    slow_d, fast_d = lambda n: 2 * n + 4, lambda n: 4 * n
    cost, cost_d = (slow, slow_d) if upper else (fast, fast_d)
    bound, bound_d = (fast, fast_d) if upper else (slow, slow_d)
    # Both curves meet at n=4, and the required inequality holds for all n>=4.
    gap = [project(4 + 6 * i / 120, slow(4 + 6 * i / 120)) for i in range(121)]
    gap += [project(4 + 6 * i / 120, fast(4 + 6 * i / 120)) for i in reversed(range(121))]
    polygon = ' '.join(f'{x:.3f},{y:.3f}' for x, y in gap)
    grid = ''.join(f'<line x1="80" y1="{y}" x2="920" y2="{y}" stroke="#e6edf1"/>' for y in [110, 190, 270])
    x, y = project(4, cost(4))
    source = f'''<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440" role="img" lang="fa" aria-labelledby="title desc">
<title id="title">{title}</title>
<desc id="desc">{description} خط‌چین عمودی آستانه را نشان می‌دهد. پیش از آن، ترتیب منحنی‌ها می‌تواند برعکس باشد.</desc>
<defs><clipPath id="plot"><rect x="80" y="30" width="840" height="320"/></clipPath><marker id="axis-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#788f9f"/></marker></defs>
<rect width="960" height="440" rx="12" fill="#fff"/>
<rect x="416" y="30" width="504" height="320" fill="#f0f7f1"/>
{grid}
<g clip-path="url(#plot)">
<polygon points="{polygon}" fill="#d9e9dd" opacity=".85"/>
<path data-curve="cost" d="{curve(cost, cost_d, project, 0, 10)}" fill="none" stroke="#315eaa" stroke-width="3.5"/>
<path data-curve="bound" d="{curve(bound, bound_d, project, 0, 10)}" fill="none" stroke="#3e7e59" stroke-width="3.5"/>
</g>
<path d="M 80 350 V 24 M 80 350 H 932" fill="none" stroke="#788f9f" stroke-width="1.5" marker-end="url(#axis-arrow)"/>
<path d="M 416 30 V 358" fill="none" stroke="#647b6e" stroke-width="1.7" stroke-dasharray="6 5"/>
<circle cx="{x:.3f}" cy="{y:.3f}" r="4.5" fill="#fff" stroke="#647b6e" stroke-width="2"/>
<g font-family="Tahoma,Arial,sans-serif" fill="#405b70">
<text x="668" y="20" direction="rtl" text-anchor="middle" font-size="14">از آستانه به بعد</text>
<text x="500" y="412" direction="rtl" text-anchor="middle" font-size="16">اندازهٔ ورودی</text>
<text x="28" y="190" direction="rtl" text-anchor="middle" font-size="16" transform="rotate(-90 28 190)">هزینه</text>
</g>
</svg>
'''
    (IMAGES / f'{kind}-definition.svg').write_text(source, encoding='utf-8')


if __name__ == '__main__':
    factorial_curve()
    for kind in ['big-o', 'big-omega']:
        definition_chart(kind)
