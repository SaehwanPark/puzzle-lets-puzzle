"""Targeted build of the 1F sentinel and the two source renders for its gallery."""

import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))


def main():
  parser = argparse.ArgumentParser()
  parser.add_argument('output', type=Path)
  parser.add_argument('--only', choices=['model', 'plates'])
  args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
  output = args.output.resolve()
  if args.only != 'model':
    from stone_gallery.plates import render_plates
    render_plates(output / 'plates')
  if args.only != 'plates':
    from enemies.golem_stone import build_enemy_golem_stone
    print(build_enemy_golem_stone(output / 'raw'))


if __name__ == '__main__':
  main()
