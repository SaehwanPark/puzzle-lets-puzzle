"""Export the tide gauges and two cinematographic plates from the same camera."""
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
  from quiet_waterway.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from quiet_waterway.instruments import build_skimmer, build_sluice
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  print(build_skimmer(raw))
  print(build_sluice(raw))
