import * as Phaser from "phaser";

import { footprintOf, isRoad } from "@/config/buildings";
import { gridToScreen } from "@/lib/city/iso";
import type { CityLayout } from "@/lib/city/types";

// Bichinhos que dão vida à cidade. São só enfeite: não recebem toque e não
// ocupam lugar. Galinhas e vacas andam perto das fazendas (só por células
// livres), patos nadam no laguinho e borboletas voam por cima de tudo.

type Kind = "chicken" | "cow" | "duck" | "butterfly";

interface Critter {
  kind: Kind;
  gfx: Phaser.GameObjects.Graphics;
  /** Posição atual no grid (células, pode ser fracionada). */
  u: number;
  v: number;
  home: { u: number; v: number };
  timer: Phaser.Time.TimerEvent | null;
}

export interface Pond {
  u: number;
  v: number;
  ru: number;
  rv: number;
}

const MAX_WALKERS = 14;

export class Critters {
  private walkers = new Map<string, Critter>();
  private flyers: {
    gfx: Phaser.GameObjects.Graphics;
    t: number;
    a: number;
    cu: number;
    cv: number;
    r: number;
  }[] = [];
  private occupied = new Set<string>();
  private size = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    pond: Pond,
  ) {
    for (let i = 0; i < 3; i++) this.spawnDuck(pond, i);
  }

  /** Recalcula quem mora na cidade quando as construções mudam. */
  sync(layout: CityLayout): void {
    this.size = layout.size;
    this.occupied.clear();
    for (const b of layout.buildings) {
      if (isRoad(b.type)) continue;
      const fp = footprintOf(b.type);
      for (let x = b.x; x < b.x + fp.w; x++)
        for (let y = b.y; y < b.y + fp.h; y++) this.occupied.add(`${x},${y}`);
    }

    const wanted = new Map<string, { kind: Kind; u: number; v: number }>();
    for (const b of layout.buildings) {
      const fp = footprintOf(b.type);
      // célula logo à frente da construção (onde os bichos ficam)
      const u = b.x + fp.w;
      const v = b.y + fp.h / 2;
      if (b.type === "garden") {
        wanted.set(`${b.id}:c1`, { kind: "chicken", u, v });
        if (b.level >= 2)
          wanted.set(`${b.id}:c2`, { kind: "chicken", u, v: v + 1 });
        if (b.level >= 4)
          wanted.set(`${b.id}:cow`, { kind: "cow", u: u + 1, v });
      } else if (b.type === "house" && b.level >= 3) {
        wanted.set(`${b.id}:c1`, { kind: "chicken", u, v });
      }
    }
    const keys = [...wanted.keys()].slice(0, MAX_WALKERS);
    for (const [key, c] of this.walkers) {
      if (!keys.includes(key)) {
        c.timer?.remove();
        this.scene.tweens.killTweensOf(c.gfx);
        c.gfx.destroy();
        this.walkers.delete(key);
      }
    }
    for (const key of keys) {
      if (this.walkers.has(key)) continue;
      const w = wanted.get(key)!;
      const start = this.nearestFree(Math.floor(w.u), Math.floor(w.v));
      if (!start) continue;
      const gfx = this.scene.add.graphics();
      if (w.kind === "cow") drawCow(gfx);
      else drawChicken(gfx);
      const critter: Critter = {
        kind: w.kind,
        gfx,
        u: start.x + 0.5,
        v: start.y + 0.5,
        home: { u: start.x + 0.5, v: start.y + 0.5 },
        timer: null,
      };
      this.place(critter);
      this.walkers.set(key, critter);
      this.schedule(critter);
    }

    // borboletas: uma para cada 4 construções, até 5
    const flyers = Math.min(5, Math.ceil(layout.buildings.length / 4));
    while (this.flyers.length < flyers) this.spawnButterfly();
  }

  update(deltaMs: number): void {
    for (const f of this.flyers) {
      f.t += deltaMs / 1000;
      const u = f.cu + Math.cos(f.t * 0.35 + f.a) * f.r;
      const v = f.cv + Math.sin(f.t * 0.5 + f.a) * f.r * 0.8;
      const pos = gridToScreen(u, v);
      f.gfx.setPosition(pos.x, pos.y - 26 - Math.sin(f.t * 3 + f.a) * 6);
      f.gfx.scaleX = 0.35 + Math.abs(Math.sin(f.t * 14 + f.a)) * 0.65;
    }
  }

  private free(x: number, y: number): boolean {
    return (
      x >= 0 &&
      y >= 0 &&
      x < this.size &&
      y < this.size &&
      !this.occupied.has(`${x},${y}`)
    );
  }

  private nearestFree(x: number, y: number) {
    for (let r = 0; r < 4; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++)
          if (this.free(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return null;
  }

  /** Posiciona e ajusta a profundidade (quem está mais à frente fica por cima). */
  private place(c: Critter): void {
    const pos = gridToScreen(c.u, c.v);
    c.gfx.setPosition(pos.x, pos.y);
    c.gfx.setDepth(10 + Math.floor(c.u) + Math.floor(c.v) + 2.01);
  }

  private schedule(c: Critter): void {
    c.timer = this.scene.time.delayedCall(1500 + Math.random() * 3500, () =>
      this.step(c),
    );
  }

  /** Anda até uma célula vizinha livre, sem se afastar muito de casa. */
  private step(c: Critter): void {
    if (!c.gfx.active) return;
    const x = Math.floor(c.u);
    const y = Math.floor(c.v);
    const options: { x: number; y: number }[] = [];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (
          this.free(nx, ny) &&
          Math.abs(nx + 0.5 - c.home.u) <= 2 &&
          Math.abs(ny + 0.5 - c.home.v) <= 2
        )
          options.push({ x: nx, y: ny });
      }
    const next = options[Math.floor(Math.random() * options.length)];
    if (!next || Math.random() < 0.3) {
      // fica parado bicando o chão
      this.scene.tweens.add({
        targets: c.gfx,
        angle: c.gfx.scaleX > 0 ? 18 : -18,
        duration: 160,
        yoyo: true,
        repeat: 2,
      });
      this.schedule(c);
      return;
    }
    const tu = next.x + 0.3 + Math.random() * 0.4;
    const tv = next.y + 0.3 + Math.random() * 0.4;
    const from = gridToScreen(c.u, c.v);
    const to = gridToScreen(tu, tv);
    c.gfx.scaleX = to.x < from.x ? -1 : 1;
    const state = { t: 0 };
    const u0 = c.u;
    const v0 = c.v;
    this.scene.tweens.add({
      targets: state,
      t: 1,
      duration: c.kind === "cow" ? 2600 : 1100,
      ease: "Sine.InOut",
      onUpdate: () => {
        c.u = u0 + (tu - u0) * state.t;
        c.v = v0 + (tv - v0) * state.t;
        this.place(c);
        c.gfx.y -= Math.abs(Math.sin(state.t * Math.PI * 4)) * 1.5;
      },
      onComplete: () => this.schedule(c),
    });
  }

  private spawnDuck(pond: Pond, i: number): void {
    const gfx = this.scene.add.graphics().setDepth(0.7);
    drawDuck(gfx, i === 2);
    const state = { a: (i / 3) * Math.PI * 2 };
    const move = () => {
      const pos = gridToScreen(
        pond.u + Math.cos(state.a) * pond.ru * 0.55,
        pond.v + Math.sin(state.a) * pond.rv * 0.5,
      );
      gfx.setPosition(pos.x, pos.y);
      gfx.scaleX = Math.sin(state.a) > 0 ? -1 : 1;
    };
    move();
    this.scene.tweens.add({
      targets: state,
      a: state.a + Math.PI * 2,
      duration: 26_000 + i * 5000,
      repeat: -1,
      onUpdate: move,
    });
  }

  private spawnButterfly(): void {
    const gfx = this.scene.add.graphics().setDepth(44_000);
    const colors = [0xffb74d, 0xf48fb1, 0x81d4fa, 0xfff176];
    const color = colors[this.flyers.length % colors.length]!;
    gfx.fillStyle(color, 1);
    gfx.fillEllipse(-3, -1.5, 6, 5);
    gfx.fillEllipse(3, -1.5, 6, 5);
    gfx.fillEllipse(-2.5, 2, 4, 3.5);
    gfx.fillEllipse(2.5, 2, 4, 3.5);
    gfx.fillStyle(0x3e2723, 1);
    gfx.fillRect(-0.6, -3, 1.2, 6);
    this.flyers.push({
      gfx,
      t: Math.random() * 100,
      a: Math.random() * 6,
      cu: 2 + Math.random() * (Math.max(this.size, 6) - 4),
      cv: 2 + Math.random() * (Math.max(this.size, 6) - 4),
      r: 1.5 + Math.random() * 2.5,
    });
  }
}

// ======================= desenhos =======================

function drawChicken(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x1b3a1f, 0.18);
  g.fillEllipse(0, 0, 12, 4);
  g.lineStyle(1, 0xf59e0b, 1);
  g.lineBetween(-1.5, -3, -1.5, 0);
  g.lineBetween(1.5, -3, 1.5, 0);
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(-1, -6, 10, 7);
  g.fillStyle(0xeceff1, 1);
  g.fillTriangle(-6, -8, -3.5, -5, -6.5, -4);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(3.5, -10, 2.8);
  g.fillStyle(0xe53935, 1);
  g.fillCircle(3.5, -13, 1.3);
  g.fillCircle(4.5, -8, 0.9);
  g.fillStyle(0xf59e0b, 1);
  g.fillTriangle(6, -10.5, 8, -9.5, 6, -8.8);
  g.fillStyle(0x263238, 1);
  g.fillCircle(4.4, -10.5, 0.6);
}

function drawCow(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x1b3a1f, 0.18);
  g.fillEllipse(0, 0, 24, 6);
  g.fillStyle(0x5d4037, 1);
  for (const x of [-7, -3, 4, 8]) g.fillRect(x - 1, -5, 2.2, 5);
  g.fillStyle(0xfafafa, 1);
  g.fillEllipse(0, -9, 20, 10);
  g.fillStyle(0x37474f, 1);
  g.fillEllipse(-4, -10, 6, 4);
  g.fillEllipse(3, -7.5, 5, 3);
  g.fillStyle(0xfafafa, 1);
  g.fillEllipse(11, -12, 7, 6);
  g.fillStyle(0xf8bbd0, 1);
  g.fillEllipse(13.5, -10.5, 4, 3);
  g.fillStyle(0x263238, 1);
  g.fillCircle(11.5, -13.5, 0.7);
  g.fillStyle(0xd7ccc8, 1);
  g.fillTriangle(9, -15, 8.5, -18, 10.5, -15.5);
  g.fillStyle(0xf8bbd0, 1);
  g.fillEllipse(-1, -4, 4, 2);
}

function drawDuck(g: Phaser.GameObjects.Graphics, duckling: boolean): void {
  const s = duckling ? 0.65 : 1;
  g.fillStyle(0xffffff, 0.35);
  g.fillEllipse(0, 1, 16 * s, 4 * s);
  g.fillStyle(duckling ? 0xffe082 : 0xf5f5f5, 1);
  g.fillEllipse(0, -2 * s, 12 * s, 6 * s);
  g.fillStyle(duckling ? 0xffe082 : 0x2e7d32, 1);
  g.fillCircle(-4.5 * s, -6 * s, 2.8 * s);
  g.fillStyle(0xff9800, 1);
  g.fillTriangle(-7 * s, -6.5 * s, -10 * s, -5.5 * s, -7 * s, -4.8 * s);
  g.fillStyle(0x263238, 1);
  g.fillCircle(-5 * s, -6.8 * s, 0.6);
}
