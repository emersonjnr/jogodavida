import * as Phaser from "phaser";

import { mix, shade } from "@/lib/city/color";
import { TILE_HEIGHT, TILE_WIDTH, type Point } from "@/lib/city/iso";

const HW = TILE_WIDTH / 2;
const HH = TILE_HEIGHT / 2;

export interface PenOptions {
  /** Transparência geral (ex.: prédio sendo movido fica "fantasma"). */
  alpha?: number;
  /** Cor misturada a tudo (ex.: vermelho na prévia de lugar inválido). */
  tint?: number | undefined;
}

/**
 * "Caneta isométrica": desenha formas 3D simples (caixas, telhados, cilindros)
 * num Graphics do Phaser, como um desenho técnico.
 *
 * Coordenadas locais: `u` e `v` em células do grid (0,0 = canto de trás da
 * construção) e `z` em pixels para cima. O sol vem da esquerda: a face da
 * esquerda é mais clara que a da direita.
 */
export class IsoPen {
  private readonly alpha: number;
  private readonly tint: number | undefined;

  constructor(
    readonly g: Phaser.GameObjects.Graphics,
    /** Ponto (em células) que fica na origem do Graphics. */
    private readonly au: number,
    private readonly av: number,
    opts: PenOptions = {},
  ) {
    this.alpha = opts.alpha ?? 1;
    this.tint = opts.tint;
  }

  /** Ponto da tela (relativo ao Graphics) para a posição (u, v, z). */
  p(u: number, v: number, z = 0): Point {
    const du = u - this.au;
    const dv = v - this.av;
    return { x: (du - dv) * HW, y: (du + dv) * HH - z };
  }

  private c(color: number): number {
    return this.tint === undefined ? color : mix(color, this.tint, 0.55);
  }

  // ---------- primitivas 2D ----------

  poly(color: number, pts: readonly Point[], alpha = 1): void {
    this.g.fillStyle(this.c(color), this.alpha * alpha);
    this.g.fillPoints(
      pts.map((q) => new Phaser.Math.Vector2(q.x, q.y)),
      true,
    );
  }

  outline(color: number, pts: readonly Point[], width = 1, alpha = 1): void {
    this.g.lineStyle(width, this.c(color), this.alpha * alpha);
    this.g.strokePoints(
      pts.map((q) => new Phaser.Math.Vector2(q.x, q.y)),
      true,
    );
  }

  line(color: number, a: Point, b: Point, width = 1, alpha = 1): void {
    this.g.lineStyle(width, this.c(color), this.alpha * alpha);
    this.g.lineBetween(a.x, a.y, b.x, b.y);
  }

  tri(color: number, a: Point, b: Point, c: Point, alpha = 1): void {
    this.g.fillStyle(this.c(color), this.alpha * alpha);
    this.g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
  }

  circle(color: number, center: Point, radius: number, alpha = 1): void {
    this.g.fillStyle(this.c(color), this.alpha * alpha);
    this.g.fillCircle(center.x, center.y, radius);
  }

  ellipse(color: number, center: Point, w: number, h: number, alpha = 1): void {
    this.g.fillStyle(this.c(color), this.alpha * alpha);
    this.g.fillEllipse(center.x, center.y, w, h);
  }

  rect(
    color: number,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha = 1,
  ): void {
    this.g.fillStyle(this.c(color), this.alpha * alpha);
    this.g.fillRect(x, y, w, h);
  }

  // ---------- formas 3D ----------

  /** Sombra suave no chão, puxada para a direita (sol vindo da esquerda). */
  shadow(u: number, v: number, w: number, d: number): void {
    const s = 0.18;
    this.poly(
      0x1b3a1f,
      [
        this.p(u + s * 0.4, v),
        this.p(u + w + s, v),
        this.p(u + w + s, v + d + s * 0.4),
        this.p(u + s * 0.4, v + d + s * 0.4),
      ],
      0.16,
    );
  }

  /** Caixa (prisma): faces esquerda, direita e topo. */
  box(
    u: number,
    v: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
    opts: { top?: number; edges?: boolean } = {},
  ): void {
    const u1 = u + w;
    const v1 = v + d;
    const z1 = z + h;
    const p = (a: number, b: number, c: number) => this.p(a, b, c);
    this.poly(shade(color, 0.86), [
      p(u, v1, z),
      p(u1, v1, z),
      p(u1, v1, z1),
      p(u, v1, z1),
    ]);
    this.poly(shade(color, 0.66), [
      p(u1, v1, z),
      p(u1, v, z),
      p(u1, v, z1),
      p(u1, v1, z1),
    ]);
    this.poly(opts.top ?? shade(color, 1.1), [
      p(u, v, z1),
      p(u1, v, z1),
      p(u1, v1, z1),
      p(u, v1, z1),
    ]);
    if (opts.edges !== false && h > 1) {
      const edge = shade(color, 0.5);
      this.line(edge, p(u1, v1, z), p(u1, v1, z1), 1, 0.35);
      this.outline(
        shade(color, 1.25),
        [p(u, v, z1), p(u1, v, z1), p(u1, v1, z1), p(u, v1, z1)],
        1,
        0.35,
      );
    }
  }

  /** Retângulo pintado na face da esquerda (plano v), de u0 a u1 e de z0 a z1. */
  onLeft(
    color: number,
    v: number,
    u0: number,
    u1: number,
    z0: number,
    z1: number,
    alpha = 1,
  ): void {
    this.poly(
      color,
      [
        this.p(u0, v, z0),
        this.p(u1, v, z0),
        this.p(u1, v, z1),
        this.p(u0, v, z1),
      ],
      alpha,
    );
  }

  /** Retângulo pintado na face da direita (plano u), de v0 a v1 e de z0 a z1. */
  onRight(
    color: number,
    u: number,
    v0: number,
    v1: number,
    z0: number,
    z1: number,
    alpha = 1,
  ): void {
    this.poly(
      color,
      [
        this.p(u, v1, z0),
        this.p(u, v0, z0),
        this.p(u, v0, z1),
        this.p(u, v1, z1),
      ],
      alpha,
    );
  }

  /** Grade de janelas nas duas faces visíveis de uma caixa (com brilho no vidro). */
  windows(
    box: { u: number; v: number; z: number; w: number; d: number; h: number },
    opts: {
      floors: number;
      left: number;
      right: number;
      color: number;
      from?: number;
    },
  ): void {
    const { u, v, z, w, d, h } = box;
    const fh = h / opts.floors;
    for (let f = opts.from ?? 0; f < opts.floors; f++) {
      const z0 = z + f * fh + fh * 0.28;
      const z1 = z + f * fh + fh * 0.8;
      for (let c = 0; c < opts.left; c++) {
        const seg = w / opts.left;
        const a = u + c * seg + seg * 0.2;
        const b = a + seg * 0.6;
        this.onLeft(shade(opts.color, 0.95), v + d, a, b, z0, z1);
        this.onLeft(
          0xffffff,
          v + d,
          a,
          a + (b - a) * 0.35,
          z0 + (z1 - z0) * 0.5,
          z1,
          0.35,
        );
      }
      for (let c = 0; c < opts.right; c++) {
        const seg = d / opts.right;
        const a = v + c * seg + seg * 0.2;
        const b = a + seg * 0.6;
        this.onRight(shade(opts.color, 0.72), u + w, a, b, z0, z1);
      }
    }
  }

  /**
   * Telhado de duas águas. `axis` diz para onde corre a cumeeira:
   * "u" = oitão (triângulo) na face da direita; "v" = oitão na face da esquerda.
   */
  gableRoof(
    u: number,
    v: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
    wall: number,
    axis: "u" | "v",
  ): void {
    const o = 0.06;
    const zr = z + h;
    const ze = z - 1.5;
    const p = (a: number, b: number, c: number) => this.p(a, b, c);
    if (axis === "u") {
      const vm = v + d / 2;
      this.poly(shade(color, 0.72), [
        p(u - o, v - o, ze),
        p(u + w + o, v - o, ze),
        p(u + w + o, vm, zr),
        p(u - o, vm, zr),
      ]);
      this.poly(shade(wall, 0.66), [
        p(u + w, v, z),
        p(u + w, v + d, z),
        p(u + w, vm, zr),
      ]);
      this.poly(color, [
        p(u - o, v + d + o, ze),
        p(u + w + o, v + d + o, ze),
        p(u + w + o, vm, zr),
        p(u - o, vm, zr),
      ]);
      this.line(
        shade(color, 1.3),
        p(u - o, vm, zr),
        p(u + w + o, vm, zr),
        1.5,
        0.8,
      );
      this.line(
        shade(color, 0.55),
        p(u - o, v + d + o, ze),
        p(u + w + o, v + d + o, ze),
        1.5,
        0.6,
      );
    } else {
      const um = u + w / 2;
      this.poly(shade(color, 0.95), [
        p(u - o, v - o, ze),
        p(u - o, v + d + o, ze),
        p(um, v + d + o, zr),
        p(um, v - o, zr),
      ]);
      this.poly(shade(color, 0.7), [
        p(u + w + o, v - o, ze),
        p(u + w + o, v + d + o, ze),
        p(um, v + d + o, zr),
        p(um, v - o, zr),
      ]);
      this.poly(shade(wall, 0.86), [
        p(u, v + d, z),
        p(u + w, v + d, z),
        p(um, v + d, zr),
      ]);
      this.line(
        shade(color, 1.3),
        p(um, v - o, zr),
        p(um, v + d + o, zr),
        1.5,
        0.8,
      );
    }
  }

  /** Telhado de quatro águas (pirâmide). */
  hipRoof(
    u: number,
    v: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ): void {
    const o = 0.05;
    const top = this.p(u + w / 2, v + d / 2, z + h);
    const a = this.p(u - o, v - o, z - 1);
    const b = this.p(u + w + o, v - o, z - 1);
    const c = this.p(u + w + o, v + d + o, z - 1);
    const e = this.p(u - o, v + d + o, z - 1);
    this.poly(shade(color, 0.75), [a, b, top]);
    this.poly(shade(color, 0.85), [a, e, top]);
    this.poly(color, [e, c, top]);
    this.poly(shade(color, 0.7), [c, b, top]);
  }

  /** Cilindro em pé (silo, caixa d'água, pilha de moedas). `r` em pixels. */
  cylinder(
    cu: number,
    cv: number,
    z: number,
    r: number,
    h: number,
    color: number,
  ): void {
    const base = this.p(cu, cv, z);
    const topY = base.y - h;
    this.ellipse(shade(color, 0.66), base, r * 2, r);
    this.rect(shade(color, 0.92), base.x - r, topY, r, h);
    this.rect(shade(color, 0.7), base.x, topY, r, h);
    this.ellipse(shade(color, 1.12), { x: base.x, y: topY }, r * 2, r);
  }

  /** Cúpula (meia esfera) apoiada em (cu, cv, z). */
  dome(cu: number, cv: number, z: number, r: number, color: number): void {
    const base = this.p(cu, cv, z);
    this.ellipse(shade(color, 0.7), base, r * 2, r);
    this.g.fillStyle(this.c(color), this.alpha);
    this.g.beginPath();
    this.g.arc(base.x, base.y, r, Math.PI, Math.PI * 2, false);
    this.g.closePath();
    this.g.fillPath();
    this.g.fillStyle(this.c(shade(color, 0.72)), this.alpha);
    this.g.beginPath();
    this.g.arc(base.x, base.y, r, Math.PI * 1.62, Math.PI * 2, false);
    this.g.lineTo(base.x, base.y);
    this.g.closePath();
    this.g.fillPath();
    this.circle(
      0xffffff,
      { x: base.x - r * 0.4, y: base.y - r * 0.55 },
      r * 0.22,
      0.45,
    );
  }
}
