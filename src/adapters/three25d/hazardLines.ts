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
  roulette: 0x22d3ee,
  wire: 0xf87171,
};

const MAX_SPARKS = 24;

function segmentsToRibbon(pts: readonly number[], halfWidth: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + 5 < pts.length; i += 6) {
    const x1 = pts[i] ?? 0;
    const y1 = pts[i + 1] ?? 0;
    const z1 = pts[i + 2] ?? 0;
    const x2 = pts[i + 3] ?? 0;
    const y2 = pts[i + 4] ?? 0;
    const z2 = pts[i + 5] ?? 0;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * halfWidth;
    const ny = (dx / len) * halfWidth;
    out.push(
      x1 + nx,
      y1 + ny,
      z1,
      x1 - nx,
      y1 - ny,
      z1,
      x2 + nx,
      y2 + ny,
      z2,
      x2 + nx,
      y2 + ny,
      z2,
      x1 - nx,
      y1 - ny,
      z1,
      x2 - nx,
      y2 - ny,
      z2,
    );
  }
  return out;
}

export class HazardLines3D {
  readonly root = new THREE.Group();
  private readonly wireArcMesh: THREE.Mesh;
  private readonly wireGlowMesh: THREE.Mesh;
  private readonly wireArcMat: THREE.MeshBasicMaterial;
  private readonly wireGlowMat: THREE.MeshBasicMaterial;
  private readonly telegraphLines: THREE.LineSegments;
  private readonly hoverTapeLines: THREE.LineSegments;
  private readonly sparkPool: THREE.Mesh[] = [];
  private readonly sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
  private readonly sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.95,
  });

  constructor() {
    this.wireArcMat = new THREE.MeshBasicMaterial({ color: 0xe8c56a, side: THREE.DoubleSide });
    this.wireGlowMat = new THREE.MeshBasicMaterial({
      color: 0xc45a52,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    this.wireArcMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.wireArcMat);
    this.wireGlowMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.wireGlowMat);
    this.telegraphLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88 }),
    );
    this.hoverTapeLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xef4444 }),
    );
    this.wireArcMesh.renderOrder = 16;
    this.wireGlowMesh.renderOrder = 15;
    this.root.add(this.wireGlowMesh, this.wireArcMesh, this.telegraphLines, this.hoverTapeLines);

    for (let i = 0; i < MAX_SPARKS; i += 1) {
      const m = new THREE.Mesh(this.sparkGeo, this.sparkMat);
      m.visible = false;
      m.renderOrder = 22;
      this.root.add(m);
      this.sparkPool.push(m);
    }
  }

  updateWires(state: GameState, elapsedSec: number, wireZapFlash: number): void {
    const wires = Object.values(state.hazards.wireByEdge);
    const arcPts: number[] = [];
    const glowPts: number[] = [];
    const { dims } = state.board;
    let sparkIdx = 0;
    const zapBoost = wireZapFlash > 0 ? 1.85 : 1.0;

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

      const steps = 8;
      const phase = elapsedSec * 28 + wire.a.row * 3.1 + wire.a.col * 2.3;
      let lx = x1;
      let ly = y1;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const jitter = i === steps ? 0 : Math.sin(phase + i * 2.9) * 0.078 * zapBoost;
        const jitter2 = i === steps ? 0 : Math.cos(phase * 1.4 + i * 3.3) * 0.055 * zapBoost;
        const nx = x1 + (x2 - x1) * t + (vertical ? jitter : 0);
        const ny = y1 + (y2 - y1) * t + (vertical ? 0 : jitter);
        arcPts.push(lx, ly, 0.44, nx, ny, 0.44);
        glowPts.push(
          lx + (vertical ? jitter2 : 0),
          ly + (vertical ? 0 : jitter2),
          0.42,
          nx + (vertical ? jitter2 : 0),
          ny + (vertical ? 0 : jitter2),
          0.42,
        );
        lx = nx;
        ly = ny;
      }

      // Snap pooled sparks along each active wire edge.
      for (let k = 0; k < 2 && sparkIdx < MAX_SPARKS; k += 1) {
        const sMesh = this.sparkPool[sparkIdx];
        sparkIdx += 1;
        if (!sMesh) continue;
        const st = (elapsedSec * (1.8 + k * 0.9) + wire.a.row * 0.37 + wire.a.col * 0.61) % 1;
        const j = Math.sin(phase * 1.7 + k * 4.2) * 0.09 * zapBoost;
        sMesh.position.set(
          x1 + (x2 - x1) * st + (vertical ? j : 0),
          y1 + (y2 - y1) * st + (vertical ? 0 : j),
          0.48,
        );
        const scale = (0.65 + 0.55 * Math.abs(Math.sin(phase + k * 2.5))) * zapBoost;
        sMesh.scale.setScalar(scale);
        sMesh.rotation.z = elapsedSec * 11 + k;
        sMesh.visible = true;
      }
    }

    for (let i = sparkIdx; i < MAX_SPARKS; i += 1) {
      const m = this.sparkPool[i];
      if (m) m.visible = false;
    }

    this.wireArcMesh.geometry.dispose();
    this.wireArcMesh.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(segmentsToRibbon(arcPts, 0.038), 3),
    );
    this.wireArcMesh.visible = arcPts.length > 0;

    this.wireGlowMesh.geometry.dispose();
    this.wireGlowMesh.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(segmentsToRibbon(glowPts, 0.062), 3),
    );
    this.wireGlowMesh.visible = glowPts.length > 0;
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
    const r = 0.32;
    const z = 0.68;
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
    this.wireArcMesh.geometry.dispose();
    this.wireGlowMesh.geometry.dispose();
    this.wireArcMat.dispose();
    this.wireGlowMat.dispose();
    this.telegraphLines.geometry.dispose();
    this.hoverTapeLines.geometry.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
  }
}
