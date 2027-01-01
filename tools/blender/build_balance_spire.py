"""Rebuild the pair of sky-court instruments and the independent horizon and terrace."""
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
  from balance_spire.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from balance_spire.instruments import build_courier, build_balance
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  print(build_courier(raw))
  print(build_balance(raw))
