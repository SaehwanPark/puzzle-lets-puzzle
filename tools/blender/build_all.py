"""Entry point for deterministic Blender CLI asset generation."""

from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
  sys.path.insert(0, str(HERE))

from build_board import build_board_and_pedestal
from build_enemies import build_enemies
from build_gems import build_gems
from build_hazards import build_hazards


def main() -> None:
  out_dir = HERE.parents[1] / "public" / "assets" / "models"
  if "--" in sys.argv:
    extra = sys.argv[sys.argv.index("--") + 1 :]
    for i, arg in enumerate(extra):
      if arg == "--out-dir" and i + 1 < len(extra):
        out_dir = Path(extra[i + 1]).resolve()
  out_dir.mkdir(parents=True, exist_ok=True)

  results: list[tuple[str, int]] = []
  results.extend(build_gems(out_dir))
  results.extend(build_board_and_pedestal(out_dir))
  results.extend(build_hazards(out_dir))
  results.extend(build_enemies(out_dir))

  total = sum(sz for _, sz in results)
  print(f"=== Generated {len(results)} GLB files in {out_dir} ({total} bytes total) ===")
  for name, sz in results:
    print(f"  {name:28s} {sz / 1024:7.1f} KB")


if __name__ == "__main__":
  main()
