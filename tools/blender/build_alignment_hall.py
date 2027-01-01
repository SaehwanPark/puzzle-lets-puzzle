"""Rebuild the isolated 5:6 optical bench and articulated instruments of sector VIII."""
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
  from alignment_hall.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from alignment_hall.instruments import build_wing, build_needle, build_axis
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_wing, build_needle, build_axis):
    print(build(raw))
