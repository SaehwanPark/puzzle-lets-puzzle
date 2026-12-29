import * as THREE from 'three';
import type { AttackOutcome } from '../../domain/types';

export interface Particle3D {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface Projectile3D {
  active: boolean;
  mesh: THREE.Mesh;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  delay: number;
  progress: number;
  duration: number;
  outcome: AttackOutcome | 'combo';
  colorCss: string;
  label: string;
}

export interface FloatingSprite {
  active: boolean;
  sprite: THREE.Sprite;
  life: number;
  maxLife: number;
  vy: number;
}

const PARTICLE_POOL = 96;
const PROJECTILE_POOL = 24;
const TEXT_POOL = 20;

export class EffectPools3D {
  readonly particles: Particle3D[] = [];
  readonly projectiles: Projectile3D[] = [];
  readonly texts: FloatingSprite[] = [];
  private readonly particleGeo = new THREE.SphereGeometry(5.5, 6, 5);
  private readonly projGeo = new THREE.SphereGeometry(10, 10, 8);

  constructor(parent: THREE.Group) {
    for (let i = 0; i < PARTICLE_POOL; i += 1) {
      const m = new THREE.Mesh(
        this.particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
      );
      m.visible = false;
      parent.add(m);
      this.particles.push({ active: false, mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    for (let i = 0; i < PROJECTILE_POOL; i += 1) {
      const m = new THREE.Mesh(this.projGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      m.visible = false;
      parent.add(m);
      this.projectiles.push({
        active: false,
        mesh: m,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        delay: 0,
        progress: 0,
        duration: 0.3,
        outcome: 'combo',
        colorCss: '#facc15',
        label: '',
      });
    }
    for (let i = 0; i < TEXT_POOL; i += 1) {
      const mat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      s.renderOrder = 30;
      parent.add(s);
      this.texts.push({ active: false, sprite: s, life: 0, maxLife: 1, vy: 48 });
    }
  }

  reset(): void {
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const pr of this.projectiles) {
      pr.active = false;
      pr.mesh.visible = false;
    }
    for (const t of this.texts) {
      t.active = false;
      t.sprite.visible = false;
    }
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      const ang = (Math.PI * 2 * spawned) / count + Math.random() * 0.4;
      const spd = 80 + Math.random() * 140;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      const mat = p.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) mat.color.setHex(colorHex);
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd + 20;
      p.vz = 60 + Math.random() * 80;
      p.life = 0.34 + Math.random() * 0.24;
      p.maxLife = p.life;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  spawnText(x: number, y: number, text: string, colorCss: string, fontSize = 26): void {
    for (const ft of this.texts) {
      if (ft.active) continue;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(text, 128, 32);
        ctx.fillStyle = colorCss;
        ctx.fillText(text, 128, 32);
      }
      const prev = ft.sprite.material.map;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      ft.sprite.material.map = tex;
      ft.sprite.material.needsUpdate = true;
      if (prev) prev.dispose();

      ft.active = true;
      ft.sprite.visible = true;
      ft.sprite.position.set(x, y, 220);
      ft.sprite.scale.set(220, 55, 1);
      ft.life = 0.85;
      ft.maxLife = 0.85;
      ft.vy = 52;
      break;
    }
  }

  dispose(): void {
    this.particleGeo.dispose();
    this.projGeo.dispose();
    for (const ft of this.texts) {
      ft.sprite.material.map?.dispose();
    }
  }
}
