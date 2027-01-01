"""Rebuild the open final terrace and the four instruments of sector X."""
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
  from origin_spire.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from origin_spire.instruments import build_pinion, build_plumb, build_portal, build_zenith
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  for build in (build_pinion, build_plumb, build_portal, build_zenith):
    print(build(raw))
