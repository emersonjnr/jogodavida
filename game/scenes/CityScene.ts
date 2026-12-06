import * as Phaser from "phaser";

import { CITY_SIZE, footprintOf, isRoad } from "@/config/buildings";
import { hashString } from "@/lib/city/hash";
import {
  boxOutline,
  footprintCorners,
  gridToScreen,
  pointInPolygon,
  screenToGrid,
  TILE_HEIGHT,
  TILE_WIDTH,
  type Point,
} from "@/lib/city/iso";
import { canPlace, drawOrder } from "@/lib/city/placement";
import { linksKey, roadLinks } from "@/lib/city/roads";
import type { PlacedBuilding } from "@/lib/city/types";

import { drawBuilding, type ArtResult } from "../art/buildings";
import { WILD_MARGIN, type Environment } from "../art/environment";
import { IsoPen } from "../art/pen";
import { createScenery } from "../art/scenery";
import { type CityTheme, DEFAULT_THEME, THEME_BACKGROUND } from "../art/themes";
import { clampZoom, screenToWorld, zoomAround } from "../camera";
import { Critters } from "../systems/critters";
import type { CityGameCallbacks, CityPulse, CityView } from "../types";

// Cena principal. Cada construção tem o próprio Graphics (desenho), ordenado
// por profundidade para quem está mais à frente ficar por cima.
// Só redesenhamos uma construção quando algo dela muda (tipo, nível, posição...).

const VALID = 0x22c55e;
const INVALID = 0xef4444;
const SELECT = 0xffe066;
/** Movimento mínimo (px) para considerar "arrastar" em vez de "tocar". */
const DRAG_THRESHOLD = 8;

interface Sprite {
  gfx: Phaser.GameObjects.Graphics;
  /** Resumo do que foi desenhado: se mudar, redesenha. */
  key: string;
  art: ArtResult;
  /** Posição do Graphics no mundo (centro do chão da construção). */
  anchor: Point;
  building: PlacedBuilding;
  /** true = só enfeite gerado pelo jogo (não recebe toque). */
  extra: boolean;
}

function anchorOf(type: string, x: number, y: number): Point {
  const fp = footprintOf(type);
  return gridToScreen(x + fp.w / 2, y + fp.h / 2);
}

export class CityScene extends Phaser.Scene {
  private view: CityView | null = null;
  private hoverTile: Point | null = null;
  private sprites = new Map<string, Sprite>();
  private env!: Environment;
  private critters!: Critters;
  /** A câmera já enquadrou as construções (só na primeira vez). */
  private framed = false;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private selectionGfx!: Phaser.GameObjects.Graphics;
  private footprintGfx!: Phaser.GameObjects.Graphics;
  private ghostGfx!: Phaser.GameObjects.Graphics;
  private pointerStart: Point | null = null;
  private dragging = false;
  private pinchDistance: number | null = null;

  constructor(
    private readonly callbacks: CityGameCallbacks,
    private readonly fontFamily: string,
    private readonly theme: CityTheme = DEFAULT_THEME,
  ) {
    super("city");
  }

  setView(view: CityView): void {
    this.view = view;
    if (this.gridGfx) this.redraw();
  }

  /** Mostra textos subindo das construções (ex.: variação do pregão simulado). */
  pulse(events: readonly CityPulse[]): void {
    for (const e of events) {
      const s = this.sprites.get(e.id);
      if (!s) continue;
      const text = this.add
        .text(s.anchor.x, s.anchor.y - s.art.height - 6, e.text, {
          fontFamily: this.fontFamily,
          fontSize: "15px",
          fontStyle: "bold",
          color: e.positive ? "#15803d" : "#dc2626",
          stroke: "#ffffff",
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setDepth(45_000);
      this.tweens.add({
        targets: text,
        y: text.y - 30,
        alpha: { from: 1, to: 0 },
        duration: 1800,
        ease: "Cubic.Out",
        onComplete: () => text.destroy(),
      });
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(THEME_BACKGROUND[this.theme]);
    this.env = createScenery(this, CITY_SIZE, this.theme);
    this.critters = new Critters(this, this.env.pond);
    this.gridGfx = this.drawGrid();
    this.selectionGfx = this.add.graphics().setDepth(0.8);
    this.footprintGfx = this.add.graphics().setDepth(0.9);
    this.ghostGfx = this.add.graphics().setDepth(40_000);
    this.tweens.add({
      targets: this.selectionGfx,
      alpha: { from: 0.45, to: 1 },
      duration: 700,
      yoyo: true,
      repeat: -1,
    });

    // Câmera: começa no centro do mapa; frameBuildings() aproxima depois.
    const cam = this.cameras.main;
    const center = gridToScreen(CITY_SIZE / 2 + 0.5, CITY_SIZE / 2 + 0.5);
    cam.setZoom(1.4);
    cam.centerOn(center.x, center.y);

    this.input.addPointer(1); // segundo dedo, para o gesto de pinça
    this.input.on("pointerdown", this.handlePointerDown, this);
    this.input.on("pointermove", this.handlePointerMove, this);
    this.input.on("pointerup", this.handlePointerUp, this);
    this.input.on("wheel", this.handleWheel, this);
    this.scale.on("resize", (size: Phaser.Structs.Size) => {
      this.cameras.main.setSize(size.width, size.height);
    });

    // Fumaça das chaminés e brilho do ouro.
    this.time.addEvent({
      delay: 700,
      loop: true,
      callback: () => this.emitSmoke(),
    });
    this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => this.emitSparkle(),
    });

    this.redraw();
    this.callbacks.onReady();
  }

  override update(_time: number, delta: number): void {
    this.env.update(delta);
    this.critters.update(delta);
  }

  // ---------- desenho ----------

  /** Linhas do grid: só aparecem ao construir ou mover. */
  private drawGrid(): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setDepth(0.5).setVisible(false);
    g.lineStyle(1, 0xffffff, 0.28);
    for (let i = 0; i <= CITY_SIZE; i++) {
      const a = gridToScreen(i, 0);
      const b = gridToScreen(i, CITY_SIZE);
      const c = gridToScreen(0, i);
      const d = gridToScreen(CITY_SIZE, i);
      g.lineBetween(a.x, a.y, b.x, b.y);
      g.lineBetween(c.x, c.y, d.x, d.y);
    }
    return g;
  }

  private redraw(): void {
    if (!this.view) return;
    const { layout, mode, selectedId } = this.view;
    this.gridGfx.setVisible(mode.kind !== "view");

    const alive = new Set<string>();
    // Extras (ex.: mudas de aporte) são desenhados, mas não dá para tocar neles.
    const extras = this.view.extras ?? [];
    const extraIds = new Set(extras.map((e) => e.id));
    for (const b of [...layout.buildings, ...extras]) {
      alive.add(b.id);
      const links = isRoad(b.type) ? roadLinks(layout, b.x, b.y, isRoad) : null;
      const moving = mode.kind === "move" && mode.id === b.id;
      const key = [
        b.type,
        b.level,
        b.x,
        b.y,
        links ? linksKey(links) : "",
        moving,
        b.variety ?? "",
        b.density ?? "",
      ].join("|");
      const previous = this.sprites.get(b.id);
      if (previous?.key === key) continue;

      const gfx = previous?.gfx ?? this.add.graphics();
      gfx.clear();
      const fp = footprintOf(b.type);
      const anchor = anchorOf(b.type, b.x, b.y);
      gfx.setPosition(anchor.x, anchor.y);
      gfx.setDepth(isRoad(b.type) ? 1 : 10 + drawOrder(b, fp));
      const pen = new IsoPen(gfx, fp.w / 2, fp.h / 2, {
        alpha: moving ? 0.35 : 1,
      });
      const art = drawBuilding(pen, b.type, b.level, {
        seed: hashString(b.id),
        links,
        variety: b.variety,
        density: b.density,
      });
      this.sprites.set(b.id, {
        gfx,
        key,
        art,
        anchor,
        building: b,
        extra: extraIds.has(b.id),
      });

      if (!previous) this.popIn(gfx);
      else if (previous.building.level !== b.level) this.bounce(gfx);
    }
    for (const [id, s] of this.sprites) {
      if (!alive.has(id)) {
        s.gfx.destroy();
        this.sprites.delete(id);
      }
    }

    this.selectionGfx.clear();
    const selected = layout.buildings.find((b) => b.id === selectedId);
    if (selected && !(mode.kind === "move" && mode.id === selected.id)) {
      const fp = footprintOf(selected.type);
      const corners = footprintCorners(selected.x, selected.y, fp.w, fp.h);
      this.selectionGfx.fillStyle(SELECT, 0.25);
      this.selectionGfx.fillPoints(toVec(corners), true);
      this.selectionGfx.lineStyle(3, SELECT, 1);
      this.selectionGfx.strokePoints(toVec(corners), true);
    }
    this.drawGhost();
    this.critters.sync(layout);
    if (!this.framed) this.frameBuildings();
  }

  /**
   * Primeira vez: aproxima a câmera das construções (como nos jogos de
   * fazenda), em vez de mostrar a ilha inteira com tudo pequenininho.
   */
  private frameBuildings(): void {
    if (!this.view) return;
    this.framed = true;
    const cam = this.cameras.main;
    const points = this.view.layout.buildings.flatMap((b) => {
      const fp = footprintOf(b.type);
      return [gridToScreen(b.x, b.y), gridToScreen(b.x + fp.w, b.y + fp.h)];
    });
    if (points.length === 0) {
      const c = gridToScreen(CITY_SIZE / 2, CITY_SIZE / 2);
      cam.setZoom(clampZoom(1.6)).centerOn(c.x, c.y);
      return;
    }
    const xs = points.map((q) => q.x);
    const ys = points.map((q) => q.y);
    const minX = Math.min(...xs) - 60;
    const maxX = Math.max(...xs) + 60;
    const minY = Math.min(...ys) - 110;
    const maxY = Math.max(...ys) + 40;
    // deixa espaço para os painéis do topo e de baixo
    const zoom = Math.min(
      cam.width / (maxX - minX),
      (cam.height * 0.62) / (maxY - minY),
    );
    cam.setZoom(Math.min(1.9, Math.max(1, zoom)));
    cam.centerOn((minX + maxX) / 2, (minY + maxY) / 2 + 20 / cam.zoom);
    this.clampCamera();
  }

  /** Construção nova "brota" do chão. */
  private popIn(gfx: Phaser.GameObjects.Graphics): void {
    gfx.setScale(0.6, 0.1);
    this.tweens.add({
      targets: gfx,
      scaleX: 1,
      scaleY: 1,
      duration: 450,
      ease: "Back.Out",
    });
  }

  /** Mudou de nível: dá um pulinho. */
  private bounce(gfx: Phaser.GameObjects.Graphics): void {
    gfx.setScale(1.08, 0.85);
    this.tweens.add({
      targets: gfx,
      scaleX: 1,
      scaleY: 1,
      duration: 500,
      ease: "Elastic.Out",
    });
  }

  /** Prévia ao construir ou mover: chão verde (pode) ou vermelho (não pode) + o prédio "fantasma". */
  private drawGhost(): void {
    this.footprintGfx.clear();
    this.ghostGfx.clear();
    if (!this.view || !this.hoverTile) return;
    const { layout, mode } = this.view;
    const { x, y } = this.hoverTile;

    if (mode.kind === "view") {
      if (x >= 0 && y >= 0 && x < layout.size && y < layout.size) {
        this.footprintGfx.lineStyle(2, 0xffffff, 0.7);
        this.footprintGfx.strokePoints(
          toVec(footprintCorners(x, y, 1, 1)),
          true,
        );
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
    const fp = footprintOf(type);
    this.footprintGfx.fillStyle(ok ? VALID : INVALID, 0.4);
    this.footprintGfx.fillPoints(
      toVec(footprintCorners(x, y, fp.w, fp.h)),
      true,
    );
    const anchor = anchorOf(type, x, y);
    this.ghostGfx.setPosition(anchor.x, anchor.y);
    const pen = new IsoPen(this.ghostGfx, fp.w / 2, fp.h / 2, {
      alpha: 0.75,
      tint: ok ? undefined : INVALID,
    });
    drawBuilding(pen, type, moving?.level ?? 1, {
      seed: hashString(moving?.id ?? "ghost"),
      links: null,
    });
  }

  // ---------- efeitos ----------

  private emitSmoke(): void {
    for (const s of this.sprites.values()) {
      for (const point of s.art.smoke) {
        const puff = this.add
          .circle(s.anchor.x + point.x, s.anchor.y + point.y, 3, 0xffffff, 0.75)
          .setDepth(s.gfx.depth + 0.5);
        this.tweens.add({
          targets: puff,
          x: puff.x + 10,
          y: puff.y - 28,
          scale: 2.4,
          alpha: 0,
          duration: 2200,
          ease: "Sine.Out",
          onComplete: () => puff.destroy(),
        });
      }
    }
  }

  private emitSparkle(): void {
    const shiny = [...this.sprites.values()].filter(
      (s) => s.art.sparkle.length > 0,
    );
    const s = shiny[Math.floor(Math.random() * shiny.length)];
    if (!s) return;
    const point =
      s.art.sparkle[Math.floor(Math.random() * s.art.sparkle.length)]!;
    const star = this.add
      .star(s.anchor.x + point.x, s.anchor.y + point.y, 4, 1.5, 6, 0xfffbe0)
      .setDepth(s.gfx.depth + 0.5)
      .setScale(0);
    this.tweens.add({
      targets: star,
      scale: 1.3,
      angle: 45,
      duration: 350,
      yoyo: true,
      onComplete: () => star.destroy(),
    });
  }

  // ---------- entrada (mouse e toque) ----------

  private worldPoint(pointer: Phaser.Input.Pointer): Point {
    return screenToWorld(this.cameras.main, pointer.x, pointer.y);
  }

  /** Não deixa a câmera fugir para longe da ilha. */
  private clampCamera(): void {
    const cam = this.cameras.main;
    const center = gridToScreen(CITY_SIZE / 2, CITY_SIZE / 2);
    const span = CITY_SIZE + WILD_MARGIN * 2;
    const halfW = (span * TILE_WIDTH) / 2 + 100;
    const halfH = (span * TILE_HEIGHT) / 2 + 100;
    const midX = Phaser.Math.Clamp(
      cam.scrollX + cam.width / 2,
      center.x - halfW,
      center.x + halfW,
    );
    const midY = Phaser.Math.Clamp(
      cam.scrollY + cam.height / 2,
      center.y - halfH,
      center.y + halfH,
    );
    cam.setScroll(midX - cam.width / 2, midY - cam.height / 2);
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
        const next = zoomAround(
          cam,
          (p1.x + p2.x) / 2,
          (p1.y + p2.y) / 2,
          cam.zoom * (distance / this.pinchDistance),
        );
        cam.setZoom(next.zoom).setScroll(next.scrollX, next.scrollY);
        this.clampCamera();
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
        this.clampCamera();
      }
      return;
    }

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
    this.clampCamera();
  }

  private updateHover(pointer: Phaser.Input.Pointer): void {
    const world = this.worldPoint(pointer);
    const tile = screenToGrid(world.x, world.y);
    if (this.hoverTile?.x === tile.x && this.hoverTile?.y === tile.y) return;
    this.hoverTile = tile;
    this.drawGhost();
  }

  /** O que foi tocado: o prédio mais "à frente" que contém o ponto, ou a célula do chão. */
  private hitTest(world: Point) {
    const tile = screenToGrid(world.x, world.y);
    const front = [...this.sprites.values()].sort(
      (a, b) => b.gfx.depth - a.gfx.depth,
    );
    const hit = front.find(({ building: b, art, extra }) => {
      if (extra) return false;
      const fp = footprintOf(b.type);
      return pointInPolygon(
        world,
        boxOutline(b.x, b.y, fp.w, fp.h, art.height),
      );
    });
    return { tile, buildingId: hit?.building.id ?? null };
  }
}

/** O Phaser 4 desenha polígonos a partir de Vector2; nossa lógica usa pontos simples {x, y}. */
function toVec(points: readonly Point[]): Phaser.Math.Vector2[] {
  return points.map((p) => new Phaser.Math.Vector2(p.x, p.y));
}
