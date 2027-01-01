"""Rebuild the isolated 5:6 rail plates and articulated vehicles of sector VII."""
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
  from twin_orbit.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from twin_orbit.instruments import build_skiff, build_yoke, build_lance
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_skiff, build_yoke, build_lance):
    print(build(raw))
