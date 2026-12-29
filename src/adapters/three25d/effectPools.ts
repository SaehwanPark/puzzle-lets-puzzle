import * as THREE from 'three';
import type { AttackOutcome } from '../../domain/types';

export interface Particle3D {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
}

export interface Projectile3D {
  active: boolean;
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Mesh;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  delay: number;
  progress: number;
  duration: number;
  trailTimer: number;
  outcome: AttackOutcome | 'combo';
  colorCss: string;
  label: string;
}

export interface Shockwave3D {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

export interface FloatingSprite {
  active: boolean;
  sprite: THREE.Sprite;
  life: number;
  maxLife: number;
  vy: number;
}

const PARTICLE_POOL = 112;
const SHARD_POOL = 36;
const PROJECTILE_POOL = 24;
const SHOCKWAVE_POOL = 12;
const TEXT_POOL = 20;

export class EffectPools3D {
  readonly particles: Particle3D[] = [];
  readonly shards: Particle3D[] = [];
  readonly projectiles: Projectile3D[] = [];
  readonly shockwaves: Shockwave3D[] = [];
  readonly texts: FloatingSprite[] = [];

  private readonly particleGeo = new THREE.SphereGeometry(5.5, 6, 5);
  private readonly shardGeo = new THREE.OctahedronGeometry(7.5, 0);
  private readonly projCoreGeo = new THREE.SphereGeometry(10.5, 10, 8);
  private readonly projHaloGeo = new THREE.RingGeometry(12, 18, 16);
  private readonly shockGeo = new THREE.RingGeometry(10, 16, 28);

  constructor(parent: THREE.Group) {
    for (let i = 0; i < PARTICLE_POOL; i += 1) {
      const m = new THREE.Mesh(
        this.particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
      );
      m.visible = false;
      parent.add(m);
      this.particles.push({
        active: false,
        mesh: m,
        vx: 0,
        vy: 0,
        vz: 0,
        rotSpeed: 0,
        life: 0,
        maxLife: 1,
      });
    }
    for (let i = 0; i < SHARD_POOL; i += 1) {
      const m = new THREE.Mesh(
        this.shardGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true }),
      );
      m.scale.set(1.2, 0.55, 0.5);
      m.visible = false;
      parent.add(m);
      this.shards.push({
        active: false,
        mesh: m,
        vx: 0,
        vy: 0,
        vz: 0,
        rotSpeed: 8,
        life: 0,
        maxLife: 1,
      });
    }
    for (let i = 0; i < PROJECTILE_POOL; i += 1) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        this.projCoreGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      const halo = new THREE.Mesh(
        this.projHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        }),
      );
      group.add(halo, core);
      group.visible = false;
      group.renderOrder = 21;
      parent.add(group);
      this.projectiles.push({
        active: false,
        group,
        core,
        halo,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        targetX: 0,
        targetY: 0,
        delay: 0,
        progress: 0,
        duration: 0.3,
        trailTimer: 0,
        outcome: 'combo',
        colorCss: '#facc15',
        label: '',
      });
    }
    for (let i = 0; i < SHOCKWAVE_POOL; i += 1) {
      const m = new THREE.Mesh(
        this.shockGeo,
        new THREE.MeshBasicMaterial({
          color: 0x52e5f5,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
        }),
      );
      m.visible = false;
      m.renderOrder = 19;
      parent.add(m);
      this.shockwaves.push({ active: false, mesh: m, life: 0, maxLife: 0.35, maxScale: 4 });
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
    for (const s of this.shards) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const pr of this.projectiles) {
      pr.active = false;
      pr.group.visible = false;
    }
    for (const sw of this.shockwaves) {
      sw.active = false;
      sw.mesh.visible = false;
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
      const spd = 80 + Math.random() * 145;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      const mat = p.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.color.setHex(colorHex);
        mat.opacity = 1;
      }
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd + 20;
      p.vz = 60 + Math.random() * 80;
      p.life = 0.34 + Math.random() * 0.24;
      p.maxLife = p.life;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  spawnTrailDot(x: number, y: number, z: number, colorHex: number): void {
    const p = this.particles.find((it) => !it.active);
    if (!p) return;
    p.active = true;
    p.mesh.visible = true;
    p.mesh.position.set(x, y, z);
    const mat = p.mesh.material;
    if (mat instanceof THREE.MeshBasicMaterial) {
      mat.color.setHex(colorHex);
      mat.opacity = 0.9;
    }
    p.vx = (Math.random() - 0.5) * 18;
    p.vy = (Math.random() - 0.5) * 18;
    p.vz = 10;
    p.life = 0.22;
    p.maxLife = 0.22;
  }

  spawnShards(x: number, y: number, z: number, colorHex: number, count: number): void {
    let spawned = 0;
    for (const s of this.shards) {
      if (s.active) continue;
      const ang = (Math.PI * 2 * spawned) / count + Math.random() * 0.5;
      const spd = 110 + Math.random() * 170;
      s.active = true;
      s.mesh.visible = true;
      s.mesh.position.set(x, y, z);
      const mat = s.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.color.setHex(colorHex);
        mat.opacity = 1;
      }
      s.vx = Math.cos(ang) * spd;
      s.vy = Math.sin(ang) * spd + 70;
      s.vz = 80 + Math.random() * 90;
      s.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 8);
      s.life = 0.48 + Math.random() * 0.24;
      s.maxLife = s.life;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  spawnShockwave(x: number, y: number, z: number, colorHex: number, maxScale = 4.2): void {
    const sw = this.shockwaves.find((it) => !it.active);
    if (!sw) return;
    sw.active = true;
    sw.mesh.visible = true;
    sw.mesh.position.set(x, y, z);
    sw.mesh.scale.setScalar(0.4);
    const mat = sw.mesh.material;
    if (mat instanceof THREE.MeshBasicMaterial) {
      mat.color.setHex(colorHex);
      mat.opacity = 0.9;
    }
    sw.life = 0.34;
    sw.maxLife = 0.34;
    sw.maxScale = maxScale;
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
    this.shardGeo.dispose();
    this.projCoreGeo.dispose();
    this.projHaloGeo.dispose();
    this.shockGeo.dispose();
    for (const ft of this.texts) ft.sprite.material.map?.dispose();
  }
}
