"""Rebuild the acoustic vault and three articulated instruments of sector IX."""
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
  from wave_gate.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from wave_gate.instruments import build_reed, build_resonator, build_crest
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_reed, build_resonator, build_crest):
    print(build(raw))
