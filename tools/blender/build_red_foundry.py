"""Build only the Red Foundry background pair and three articulated instruments."""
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
  from red_foundry.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from red_foundry.instruments import build_ladle, build_mantle, build_crucible
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_ladle, build_mantle, build_crucible):
    print(build(raw))
