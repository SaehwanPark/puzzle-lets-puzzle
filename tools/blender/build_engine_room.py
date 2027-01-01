"""Rebuild just the engine bay layers and/or the floating pressure regulator."""
import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
parser.add_argument('--only', choices=('plates', 'rotor'))
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])

if args.only != 'rotor':
  from engine_room.plates import render_plates
  render_plates(args.output / 'plates')
if args.only != 'plates':
  from engine_room.rotor import build_rotor
  raw = args.output / 'raw'
  raw.mkdir(parents=True, exist_ok=True)
  print(build_rotor(raw))
