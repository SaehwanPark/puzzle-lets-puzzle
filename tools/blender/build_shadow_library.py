"""Render the archive aisle and export the two reading instruments."""
import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
parser.add_argument('--only', choices=('plates', 'models'))
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])

if args.only != 'models':
  from shadow_library.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from shadow_library.instruments import build_folio, build_indexer
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_folio, build_indexer):
    print(build(raw))
