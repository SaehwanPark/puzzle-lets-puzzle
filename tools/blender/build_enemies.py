"""Build the 3 Slice 4c enemy archetype GLBs with ink outlines and 4 NLA clips."""

from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
  sys.path.insert(0, str(HERE))

from enemies.boss_colossus import build_enemy_boss_colossus
from enemies.gear_hazard import build_enemy_gear_hazard
from enemies.golem_stone import build_enemy_golem_stone


def build_enemies(out_dir: Path) -> list[tuple[str, int]]:
  return [
    build_enemy_golem_stone(out_dir),
    build_enemy_gear_hazard(out_dir),
    build_enemy_boss_colossus(out_dir),
  ]


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_enemies(out):
    print(f"BUILT {fname} ({sz} bytes)")
