import { describe, expect, it } from "vitest";

import {
  MAX_ZOOM,
  screenToWorld,
  zoomAround,
  type CameraState,
} from "./camera";

const cam: CameraState = {
  scrollX: 100,
  scrollY: 50,
  zoom: 1,
  width: 400,
  height: 300,
};

describe("camera math", () => {
  it("maps the screen center to scroll + half size", () => {
    expect(screenToWorld(cam, 200, 150)).toEqual({ x: 300, y: 200 });
  });

  it("keeps the point under the pointer fixed while zooming", () => {
    const before = screenToWorld(cam, 50, 40);
    const next = zoomAround(cam, 50, 40, 2);
    const after = screenToWorld({ ...cam, ...next }, 50, 40);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("clamps the zoom", () => {
    expect(zoomAround(cam, 0, 0, 99).zoom).toBe(MAX_ZOOM);
  });
});
