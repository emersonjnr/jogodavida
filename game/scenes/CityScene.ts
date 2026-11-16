import * as Phaser from "phaser";

import { CITY_SIZE, footprintOf, getBuildingType } from "@/config/buildings";
import { shade } from "@/lib/city/color";
import {
  boxOutline,
  footprintCorners,
  gridToScreen,
  pointInPolygon,
  raise,
  screenToGrid,
  type Point,
} from "@/lib/city/iso";
import { buildingHeight, MAX_LEVEL } from "@/lib/city/levels";
import { canPlace, drawOrder } from "@/lib/city/placement";
import type { PlacedBuilding } from "@/lib/city/types";

import { screenToWorld, zoomAround } from "../camera";
import type { CityGameCallbacks, CityView } from "../types";

// Cena principal: desenha o chão, as construções e a prévia de construção,
// e transforma toques/cliques em eventos para o React.
// Toda a arte é geométrica (desenhada por código): nenhum asset de terceiros.

const SKY = 0xbfe6ff;
const GRASS_A = 0x8fd694;
const GRASS_B = 0x84cc8a;
const VALID = 0x22c55e;
const INVALID = 0xef4444;
/** Movimento mínimo (px) para considerar "arrastar" em vez de "tocar". */
const DRAG_THRESHOLD = 8;

export class CityScene extends Phaser.Scene {
  private view: CityView | null = null;
  private hoverTile: Point | null = null;
  private buildingsGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private pointerStart: Point | null = null;
  private dragging = false;
  private pinchDistance: number | null = null;

  constructor(private readonly callbacks: CityGameCallbacks) {
    super("city");
  }

  setView(view: CityView): void {
    this.view = view;
    if (this.buildingsGfx) this.redraw();
  }

  create(): void {
    this.cameras.main.setBackgroundColor(SKY);
    this.drawGround();
    this.buildingsGfx = this.add.graphics();
    this.overlayGfx = this.add.graphics();

    // Começa olhando para o centro do mapa.
    const center = gridToScreen(CITY_SIZE / 2 + 0.5, CITY_SIZE / 2 + 0.5);
    this.cameras.main.centerOn(center.x, center.y);

    this.input.addPointer(1); // segundo dedo, para o gesto de pinça
    this.input.on("pointerdown", this.handlePointerDown, this);
    this.input.on("pointermove", this.handlePointerMove, this);
    this.input.on("pointerup", this.handlePointerUp, this);
    this.input.on("wheel", this.handleWheel, this);
    this.scale.on("resize", (size: Phaser.Structs.Size) => {
      this.cameras.main.setSize(size.width, size.height);
    });

    this.redraw();
    this.callbacks.onReady();
  }

  // ---------- desenho ----------

  private drawGround(): void {
    const g = this.add.graphics();
    for (let x = 0; x < CITY_SIZE; x++) {
      for (let y = 0; y < CITY_SIZE; y++) {
        const corners = footprintCorners(x, y, 1, 1);
        g.fillStyle((x + y) % 2 === 0 ? GRASS_A : GRASS_B, 1);
        g.fillPoints(toVec(corners), true);
        g.lineStyle(1, 0x6fb07a, 0.35);
        g.strokePoints(toVec(corners), true);
      }
    }
    g.lineStyle(2, 0x4d8a57, 0.8);
    g.strokePoints(toVec(footprintCorners(0, 0, CITY_SIZE, CITY_SIZE)), true);
  }

  private redraw(): void {
    if (!this.view) return;
    const { layout, mode, selectedId } = this.view;
    const g = this.buildingsGfx;
    g.clear();

    const sorted = [...layout.buildings].sort(
      (a, b) =>
        drawOrder(a, footprintOf(a.type)) - drawOrder(b, footprintOf(b.type)),
    );
    for (const b of sorted) {
      const moving = mode.kind === "move" && mode.id === b.id;
      drawBox(g, b, {
        alpha: moving ? 0.35 : 1,
        selected: b.id === selectedId && !moving,
      });
    }
    this.drawOverlay();
  }

  /** Prévia (verde = pode, vermelho = não pode) ao construir ou mover. */
  private drawOverlay(): void {
    const g = this.overlayGfx;
    g.clear();
    if (!this.view || !this.hoverTile) return;
    const { layout, mode } = this.view;
    const { x, y } = this.hoverTile;

    if (mode.kind === "view") {
      if (x >= 0 && y >= 0 && x < layout.size && y < layout.size) {
        g.lineStyle(2, 0xffffff, 0.7);
        g.strokePoints(toVec(footprintCorners(x, y, 1, 1)), true);
      }
      return;
    }

    const moving =
      mode.kind === "move"
        ? layout.buildings.find((b) => b.id === mode.id)
        : undefined;
    const type = mode.kind === "build" ? mode.type : moving?.type;
    if (!type) return;
    const ok = canPlace(layout, footprintOf, type, x, y, moving?.id).ok;
    const { footprint } = getBuildingType(type);
    g.fillStyle(ok ? VALID : INVALID, 0.35);
    g.fillPoints(toVec(footprintCorners(x, y, footprint.w, footprint.h)), true);
    drawBox(
      g,
      { id: "ghost", type, x, y, level: moving?.level ?? 1 },
      { alpha: 0.6, tint: ok ? undefined : INVALID },
    );
  }

  // ---------- entrada (mouse e toque) ----------

  private worldPoint(pointer: Phaser.Input.Pointer): Point {
    const cam = this.cameras.main;
    return screenToWorld(cam, pointer.x, pointer.y);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
      this.dragging = true; // dois dedos: é pinça, não toque
      this.pinchDistance = null;
      return;
    }
    this.pointerStart = { x: pointer.x, y: pointer.y };
    this.dragging = false;
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    const cam = this.cameras.main;
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;

    if (p1.isDown && p2.isDown) {
      const distance = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
      if (this.pinchDistance) {
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const next = zoomAround(
          cam,
          midX,
          midY,
          cam.zoom * (distance / this.pinchDistance),
        );
        cam.setZoom(next.zoom).setScroll(next.scrollX, next.scrollY);
      }
      this.pinchDistance = distance;
      return;
    }

    if (pointer.isDown && this.pointerStart) {
      const moved = Phaser.Math.Distance.Between(
        pointer.x,
        pointer.y,
        this.pointerStart.x,
        this.pointerStart.y,
      );
      if (moved > DRAG_THRESHOLD) this.dragging = true;
      if (this.dragging) {
        cam.scrollX -= (pointer.x - pointer.prevPosition.x) / cam.zoom;
        cam.scrollY -= (pointer.y - pointer.prevPosition.y) / cam.zoom;
      }
      return;
    }

    // Só passando o mouse por cima: atualiza a prévia.
    this.updateHover(pointer);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const anyStillDown =
      this.input.pointer1.isDown || this.input.pointer2.isDown;
    if (!this.dragging && this.pointerStart && !anyStillDown) {
      this.updateHover(pointer);
      this.callbacks.onTap(this.hitTest(this.worldPoint(pointer)));
    }
    if (!anyStillDown) {
      this.pointerStart = null;
      this.dragging = false;
      this.pinchDistance = null;
    }
  }

  private handleWheel(
    pointer: Phaser.Input.Pointer,
    _objects: unknown,
    _dx: number,
    dy: number,
  ): void {
    const cam = this.cameras.main;
    const next = zoomAround(
      cam,
      pointer.x,
      pointer.y,
      cam.zoom * (dy > 0 ? 0.9 : 1.1),
    );
    cam.setZoom(next.zoom).setScroll(next.scrollX, next.scrollY);
  }

  private updateHover(pointer: Phaser.Input.Pointer): void {
    const world = this.worldPoint(pointer);
    const tile = screenToGrid(world.x, world.y);
    if (this.hoverTile?.x === tile.x && this.hoverTile?.y === tile.y) return;
    this.hoverTile = tile;
    this.drawOverlay();
  }

  /** Descobre o que foi tocado: o prédio mais "à frente" que contém o ponto, ou a célula do chão. */
  private hitTest(world: Point) {
    const tile = screenToGrid(world.x, world.y);
    const buildings = this.view?.layout.buildings ?? [];
    const front = [...buildings].sort(
      (a, b) =>
        drawOrder(b, footprintOf(b.type)) - drawOrder(a, footprintOf(a.type)),
    );
    const hit = front.find((b) => {
      const t = getBuildingType(b.type);
      const outline = boxOutline(
        b.x,
        b.y,
        t.footprint.w,
        t.footprint.h,
        buildingHeight(t.baseHeight, b.level),
      );
      return pointInPolygon(world, outline);
    });
    return { tile, buildingId: hit?.id ?? null };
  }
}

/** O Phaser 4 desenha polígonos a partir de Vector2; nossa lógica usa pontos simples {x, y}. */
function toVec(points: readonly Point[]): Phaser.Math.Vector2[] {
  return points.map((p) => new Phaser.Math.Vector2(p.x, p.y));
}

/** Desenha uma construção como caixa isométrica: topo claro, laterais escuras, "janelas" = nível. */
function drawBox(
  g: Phaser.GameObjects.Graphics,
  b: PlacedBuilding,
  opts: { alpha: number; selected?: boolean; tint?: number | undefined },
): void {
  const type = getBuildingType(b.type);
  const color = opts.tint ?? type.color;
  const height = buildingHeight(type.baseHeight, b.level);
  const [top, right, bottom, left] = footprintCorners(
    b.x,
    b.y,
    type.footprint.w,
    type.footprint.h,
  );
  const up = (p: Point) => raise(p, height);

  g.fillStyle(shade(color, 0.75), opts.alpha);
  g.fillPoints(toVec([left, bottom, up(bottom), up(left)]), true);
  g.fillStyle(shade(color, 0.6), opts.alpha);
  g.fillPoints(toVec([bottom, right, up(right), up(bottom)]), true);
  g.fillStyle(shade(color, 1.15), opts.alpha);
  g.fillPoints(toVec([up(top), up(right), up(bottom), up(left)]), true);

  // Uma "janela" por nível na face esquerda: mostra o nível de longe.
  g.fillStyle(0xffffff, 0.85 * opts.alpha);
  for (let i = 1; i <= b.level; i++) {
    const t = i / (b.level + 1);
    const px = left.x + (bottom.x - left.x) * t;
    const py = left.y + (bottom.y - left.y) * t - height * 0.5;
    g.fillRect(px - 2, py - 2, 4, 4);
  }

  // Nível máximo ganha uma bandeirinha no topo.
  if (b.level >= MAX_LEVEL) {
    const c = up({ x: (top.x + bottom.x) / 2, y: (top.y + bottom.y) / 2 });
    g.lineStyle(2, 0x374151, opts.alpha);
    g.lineBetween(c.x, c.y, c.x, c.y - 18);
    g.fillStyle(0xfacc15, opts.alpha);
    g.fillTriangle(c.x, c.y - 18, c.x + 12, c.y - 14, c.x, c.y - 10);
  }

  g.lineStyle(
    opts.selected ? 3 : 1,
    opts.selected ? 0xffffff : shade(color, 0.45),
    opts.alpha,
  );
  g.strokePoints(
    toVec(boxOutline(b.x, b.y, type.footprint.w, type.footprint.h, height)),
    true,
  );
}
