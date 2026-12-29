import * as THREE from 'three';
import { hasTapeAt } from '../../domain/hazards';
import type { GameState, HazardSpec } from '../../domain/types';
import { cellToLocalXY } from './layout';

const TELEGRAPH_COLOR: Readonly<Record<HazardSpec['kind'], number>> = {
  lock: 0x94a3b8,
  dark: 0xa78bfa,
  cloud: 0xe2e8f0,
  poison: 0xa3e635,
  tape: 0xfbbf24,
  wire: 0xf87171,
};

export class HazardLines3D {
  readonly root = new THREE.Group();
  private readonly wireArcLines: THREE.LineSegments;
  private readonly telegraphLines: THREE.LineSegments;
  private readonly hoverTapeLines: THREE.LineSegments;

  constructor() {
    this.wireArcLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xfef08a }),
    );
    this.telegraphLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }),
    );
    this.hoverTapeLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xef4444 }),
    );
    this.root.add(this.wireArcLines, this.telegraphLines, this.hoverTapeLines);
  }

  updateWires(state: GameState, elapsedSec: number): void {
    const wires = Object.values(state.hazards.wireByEdge);
    const arcPts: number[] = [];
    const { dims } = state.board;

    for (const wire of wires) {
      const pa = cellToLocalXY(dims, wire.a.row, wire.a.col);
      const pb = cellToLocalXY(dims, wire.b.row, wire.b.col);
      const vertical = wire.a.row === wire.b.row;
      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5;
      const x1 = vertical ? mx : mx - 0.5;
      const y1 = vertical ? my - 0.5 : my;
      const x2 = vertical ? mx : mx + 0.5;
      const y2 = vertical ? my + 0.5 : my;

      const steps = 6;
      const phase = elapsedSec * 24 + wire.a.row * 3.1 + wire.a.col * 2.3;
      let lx = x1;
      let ly = y1;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const jitter = i === steps ? 0 : Math.sin(phase + i * 2.7) * 0.065;
        const nx = x1 + (x2 - x1) * t + (vertical ? jitter : 0);
        const ny = y1 + (y2 - y1) * t + (vertical ? 0 : jitter);
        arcPts.push(lx, ly, 0.42, nx, ny, 0.42);
        lx = nx;
        ly = ny;
      }
    }

    this.wireArcLines.geometry.dispose();
    this.wireArcLines.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(arcPts, 3),
    );
    this.wireArcLines.visible = arcPts.length > 0;
  }

  updateTelegraphs(state: GameState): void {
    const pts: number[] = [];
    const cols: number[] = [];
    const { dims } = state.board;
    const tmpColor = new THREE.Color();

    for (const tg of state.telegraphedHazards) {
      tmpColor.setHex(TELEGRAPH_COLOR[tg.hazard.kind]);
      if (tg.hazard.kind === 'wire') {
        for (const pair of tg.hazard.edges) {
          const pa = cellToLocalXY(dims, pair.a.row, pair.a.col);
          const pb = cellToLocalXY(dims, pair.b.row, pair.b.col);
          const vertical = pair.a.row === pair.b.row;
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          pts.push(
            vertical ? mx : mx - 0.48,
            vertical ? my - 0.48 : my,
            0.36,
            vertical ? mx : mx + 0.48,
            vertical ? my + 0.48 : my,
            0.36,
          );
          cols.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);
        }
        continue;
      }

      for (const coord of tg.hazard.coords) {
        if (coord.row < 0 || coord.row >= dims.rows || coord.col < 0 || coord.col >= dims.cols) {
          continue;
        }
        const p = cellToLocalXY(dims, coord.row, coord.col);
        const h = 0.44;
        const z = 0.34;
        pts.push(
          p.x - h,
          p.y + h,
          z,
          p.x + h,
          p.y + h,
          z,
          p.x + h,
          p.y + h,
          z,
          p.x + h,
          p.y - h,
          z,
          p.x + h,
          p.y - h,
          z,
          p.x - h,
          p.y - h,
          z,
          p.x - h,
          p.y - h,
          z,
          p.x - h,
          p.y + h,
          z,
        );
        for (let i = 0; i < 8; i += 1) {
          cols.push(tmpColor.r, tmpColor.g, tmpColor.b);
        }
      }
    }

    this.telegraphLines.geometry.dispose();
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.telegraphLines.geometry = geom;
    this.telegraphLines.visible = pts.length > 0;
  }

  updateHoverTapeFeedback(state: GameState): void {
    const show =
      state.phase.kind === 'MOVING' &&
      state.phase.isHovering &&
      state.phase.held !== null &&
      hasTapeAt(state.hazards, state.phase.held);
    if (!show || state.phase.kind !== 'MOVING' || !state.phase.held) {
      this.hoverTapeLines.visible = false;
      return;
    }
    const { dims } = state.board;
    const h = cellToLocalXY(dims, state.phase.held.row, state.phase.held.col);
    const fb = state.phase.lastValidHoverCell ?? state.phase.hoverAnchor ?? state.phase.held;
    const f = cellToLocalXY(dims, fb.row, fb.col);
    const r = 0.3;
    const z = 0.65;
    const pts = [
      h.x - r,
      h.y - r,
      z,
      h.x + r,
      h.y + r,
      z,
      h.x + r,
      h.y - r,
      z,
      h.x - r,
      h.y + r,
      z,
      h.x,
      h.y,
      z - 0.1,
      f.x,
      f.y,
      z - 0.1,
    ];
    this.hoverTapeLines.geometry.dispose();
    this.hoverTapeLines.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(pts, 3),
    );
    this.hoverTapeLines.visible = true;
  }

  dispose(): void {
    this.wireArcLines.geometry.dispose();
    this.telegraphLines.geometry.dispose();
    this.hoverTapeLines.geometry.dispose();
  }
}
