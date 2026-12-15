/*! @license
 * Liquid glass for the island, adapted from two open-source recreations of Apple's Liquid Glass:
 *
 * - liquid-glass by Shu Ding: https://github.com/shuding/liquid-glass
 *   The displacement map is drawn from a signed distance field with smoothstep falloff, after
 *   its fragment shader (roundedRectSDF, smoothStep).
 *   Copyright (c) 2025 Shu Ding
 *
 * - liquid-glass-react by Max Rovensky: https://github.com/rdev/liquid-glass-react
 *   Chromatic aberration as three displacement passes, one per colour channel, recombined with
 *   screen blends (used for the drop); refraction through SVG filters in backdrop-filter; a
 *   specular edge that follows the pointer.
 *   Copyright 2025 MAX ROVENSKY
 *
 * Both are released under the MIT License:
 *
 *   Permission is hereby granted, free of charge, to any person obtaining a copy of this
 *   software and associated documentation files (the "Software"), to deal in the Software
 *   without restriction, including without limitation the rights to use, copy, modify, merge,
 *   publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons
 *   to whom the Software is furnished to do so, subject to the following conditions:
 *
 *   The above copyright notice and this permission notice shall be included in all copies or
 *   substantial portions of the Software.
 *
 *   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 *   INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
 *   PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE
 *   FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 *   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 *   DEALINGS IN THE SOFTWARE.
 *
 * Changes here: the field is a capsule measured in pixels (so the rim is the same thickness
 * all round, however wide the bar is), and the light is bent along the rim's normal (strongest
 * at the edge, nothing in the flat middle), like the bevel of a thick pane.
 */

/** From liquid-glass (Shu Ding). */
export function smoothStep(a: number, b: number, t: number): number {
  t = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** From liquid-glass (Shu Ding): signed distance to a rounded rectangle centred on 0, 0. */
export function roundedRectSDF(x: number, y: number, width: number, height: number, radius: number): number {
  const qx = Math.abs(x) - width + radius;
  const qy = Math.abs(y) - height + radius;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.min(Math.max(qx, qy), 0) + Math.sqrt(ox * ox + oy * oy) - radius;
}

export interface GlassMap {
  /** A PNG data URL: red is horizontal displacement, green vertical (0.5 = none). */
  url: string;
  /** The largest displacement encoded, in pixels: use 2 × this as the filter's scale. */
  depth: number;
}

/**
 * A displacement map for a capsule `width` × `height` pixels. Within `band` pixels of the rim
 * each point looks a little further in (up to `depth` pixels at the very edge), which is what
 * a convex edge does to what is behind it: the middle stays true and the rim magnifies.
 */
export function capsuleMap(width: number, height: number, band: number, depth: number): GlassMap {
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  // The island is the same size in every room: a map is drawn once per visit and remembered
  // for the tab, so a new room has its glass at once instead of drawing it while it arrives.
  const key = `glass-map:${w}x${h}:${band.toFixed(2)}:${depth}`;
  try {
    const kept = sessionStorage.getItem(key);
    if (kept) return { url: kept, depth };
  } catch {
    /* storage unavailable: draw it */
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) return { url: '', depth: 0 };
  const image = context.createImageData(w, h);
  const data = image.data;
  // For a capsule, roundedRectSDF(x, y, w/2, h/2, h/2) is the distance to its centre line less
  // the radius; computed directly, it also gives the rim's normal for free.
  const r = h / 2;
  const reach = Math.max(0, w / 2 - r);
  for (let y = 0; y < h; y++) {
    const vy = y + 0.5 - r;
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const vx = px - Math.max(-reach, Math.min(reach, px));
      const len = Math.sqrt(vx * vx + vy * vy);
      const inside = r - len; // how far in from the rim
      let dx = 0;
      let dy = 0;
      if (inside > 0 && inside < band && len > 0) {
        // 1 at the rim, easing to 0 at the band's inner edge (smoothstep, as in the original);
        // look inwards along the rim's normal.
        const t = smoothStep(band, 0, inside);
        const m = (depth * t * t) / len;
        dx = -vx * m;
        dy = -vy * m;
      }
      const i = (y * w + x) * 4;
      data[i] = Math.round(255 * (0.5 + dx / (2 * depth)));
      data[i + 1] = Math.round(255 * (0.5 + dy / (2 * depth)));
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL('image/png');
  try {
    sessionStorage.setItem(key, url);
  } catch {
    /* full or unavailable: it is drawn again next time */
  }
  return { url, depth };
}

/** Whether a capsule's map is already remembered (see capsuleMap), so applying it costs nothing. */
export function hasCapsuleMap(width: number, height: number, band: number, depth: number): boolean {
  try {
    return sessionStorage.getItem(`glass-map:${Math.max(2, Math.round(width))}x${Math.max(2, Math.round(height))}:${band.toFixed(2)}:${depth}`) !== null;
  } catch {
    return false;
  }
}

/**
 * Point a glass filter (Island.astro) at a map. `scale` is the displacement for the red pass;
 * green and blue are bent a little less, which splits colour at the rim (after liquid-glass-react).
 */
export function aimFilter(
  filter: SVGFilterElement,
  map: GlassMap,
  scale: number,
  size?: { width: number; height: number },
  spread?: number[],
) {
  const image = filter.querySelector('feImage');
  if (image) {
    image.setAttribute('href', map.url);
    if (size) {
      image.setAttribute('width', String(size.width));
      image.setAttribute('height', String(size.height));
    }
  }
  setRefraction(filter, scale, spread);
}

/** How much less green and blue are bent than red (the colour split at the rim). */
const SPREAD = [1, 0.94, 0.88];

/** Bend more or less (e.g. as the lens lifts), keeping the colour split proportional. */
export function setRefraction(filter: SVGFilterElement, scale: number, spread = SPREAD) {
  const passes = filter.querySelectorAll('feDisplacementMap');
  passes.forEach((pass, i) => pass.setAttribute('scale', (scale * (spread[i] ?? 1)).toFixed(3)));
}

/** A damped spring, integrated per frame (semi-implicit Euler, small fixed steps). */
export class Spring {
  value: number;
  velocity = 0;
  target: number;
  constructor(
    value: number,
    public stiffness: number,
    public damping: number,
  ) {
    this.value = value;
    this.target = value;
  }
  step(dt: number) {
    let left = Math.min(dt, 0.064);
    while (left > 0) {
      const h = Math.min(left, 1 / 240);
      const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity += force * h;
      this.value += this.velocity * h;
      left -= h;
    }
  }
  get settled() {
    return Math.abs(this.value - this.target) < 0.02 && Math.abs(this.velocity) < 0.02;
  }
  snap(to = this.target) {
    this.value = this.target = to;
    this.velocity = 0;
  }
}
