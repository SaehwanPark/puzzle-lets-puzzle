"""Build the gallery actors and source renders without touching other zones."""

import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))


def main():
  parser = argparse.ArgumentParser()
  parser.add_argument('output', type=Path)
  parser.add_argument('--only', choices=['model', 'plates', 'bosses', 'patrol'])
  args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
  output = args.output.resolve()
  if args.only == 'patrol':
    from stone_gallery.patrol import build_patrol
    print(build_patrol(output / 'raw'))
    return
  if args.only == 'bosses':
    from stone_gallery.pendulum import build_pendulum
    from stone_gallery.bulwark import build_bulwark
    for build in (build_pendulum, build_bulwark):
      print(build(output / 'raw'))
    return
  if args.only != 'model':
    from stone_gallery.plates import render_plates
    render_plates(output / 'plates')
  if args.only != 'plates':
    from enemies.golem_stone import build_enemy_golem_stone
    print(build_enemy_golem_stone(output / 'raw'))


if __name__ == '__main__':
  main()
