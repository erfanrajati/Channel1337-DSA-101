#!/usr/bin/env python3
"""Assemble chapter fragments and copy static assets into the GitHub Pages directory."""
from pathlib import Path
import argparse
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
OUT = ROOT / 'docs'
INCLUDE = re.compile(r'<!-- include: ([\w./-]+) -->')


def assemble(path, chain=()):
    path = path.resolve()
    if not path.is_relative_to(SRC.resolve()) or path in chain:
        raise ValueError(f'Invalid or recursive include: {path}')
    return INCLUDE.sub(lambda m: assemble(SRC / m[1], (*chain, path)).rstrip('\n'),
                       path.read_text(encoding='utf-8'))


def expected_files():
    output = {'index.html': assemble(SRC / 'index.html').encode('utf-8'), '.nojekyll': b''}
    for path in sorted((SRC / 'assets').rglob('*')):
        if path.is_file():
            output[path.relative_to(SRC).as_posix()] = path.read_bytes()
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify committed docs/ matches src/ without writing.')
    args = parser.parse_args()
    expected = expected_files()
    if args.check:
        actual = {p.relative_to(OUT).as_posix(): p.read_bytes() for p in OUT.rglob('*') if p.is_file()}
        if actual != expected:
            print('docs/ is out of sync. Run npm run build and commit the output.', file=sys.stderr)
            return 1
        print(f'Build verified: {len(expected)} files.')
        return 0
    if OUT.exists():
        shutil.rmtree(OUT)
    for name, data in expected.items():
        path = OUT / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    print(f'Built {len(expected)} files in docs/.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
