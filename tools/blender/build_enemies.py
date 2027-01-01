"""Build enemy archetype GLBs for the campaign and legacy floors with NLA animation tracks."""

from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
  sys.path.insert(0, str(HERE))

from enemies.boss_colossus import build_enemy_boss_colossus
from enemies.gear_hazard import build_enemy_gear_hazard
from enemies.golem_stone import build_enemy_golem_stone
from engine_room.rotor import build_rotor
from balance_spire.instruments import build_courier, build_balance
from quiet_waterway.instruments import build_skimmer, build_sluice
from red_foundry.instruments import build_ladle, build_mantle, build_crucible
from shadow_library.instruments import build_folio, build_indexer
from wave_gate.instruments import build_reed, build_resonator, build_crest
from origin_spire.instruments import build_pinion, build_plumb, build_portal, build_zenith
from alignment_hall.instruments import build_wing, build_needle, build_axis
from twin_orbit.instruments import build_skiff, build_yoke, build_lance
from stone_gallery.patrol import build_patrol
from stone_gallery.pendulum import build_pendulum
from stone_gallery.bulwark import build_bulwark
from enemies.z2_boss_astrolabe import build_enemy_z2_boss_astrolabe
from enemies.z2_circuit_warden import build_enemy_z2_circuit_warden
from enemies.z2_phase_prism import build_enemy_z2_phase_prism
from enemies.z3_boss_monolith import build_enemy_z3_boss_monolith
from enemies.z3_prism_arbiter import build_enemy_z3_prism_arbiter
from enemies.z3_veil_sentinel import build_enemy_z3_veil_sentinel


def build_enemies(out_dir: Path) -> list[tuple[str, int]]:
  return [
    build_enemy_golem_stone(out_dir),
    build_patrol(out_dir),
    build_rotor(out_dir),
    build_courier(out_dir),
    build_balance(out_dir),
    build_skimmer(out_dir),
    build_sluice(out_dir),
    build_ladle(out_dir),
    build_mantle(out_dir),
    build_crucible(out_dir),
    build_folio(out_dir),
    build_indexer(out_dir),
    build_skiff(out_dir),
    build_yoke(out_dir),
    build_lance(out_dir),
    build_wing(out_dir),
    build_needle(out_dir),
    build_axis(out_dir),
    build_reed(out_dir),
    build_resonator(out_dir),
    build_crest(out_dir),
    build_pinion(out_dir),
    build_plumb(out_dir),
    build_portal(out_dir),
    build_zenith(out_dir),
    build_pendulum(out_dir),
    build_bulwark(out_dir),
    build_enemy_gear_hazard(out_dir),
    build_enemy_boss_colossus(out_dir),
    build_enemy_z2_phase_prism(out_dir),
    build_enemy_z2_circuit_warden(out_dir),
    build_enemy_z2_boss_astrolabe(out_dir),
    build_enemy_z3_prism_arbiter(out_dir),
    build_enemy_z3_veil_sentinel(out_dir),
    build_enemy_z3_boss_monolith(out_dir),
  ]


if __name__ == "__main__":
  out = Path(__file__).resolve().parents[2] / "public" / "assets" / "models"
  for fname, sz in build_enemies(out):
    print(f"BUILT {fname} ({sz} bytes)")
