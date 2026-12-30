// Turns the pictures taken for one frame into that frame: cuts the 9:16 window out of each and
// averages them, which is the blur a real camera would have. Runs in worker threads (see film.mjs).
import { createRequire } from "node:module";
import { parentPort } from "node:worker_threads";

const sharp = createRequire(new URL("../../../package.json", import.meta.url))("sharp");
sharp.concurrency(1);
const W = 1080;
const H = 1920;

/** Where each pixel of a line comes from, between which four, and how much of each (Catmull-Rom). */
function weights(n, from, scale, size) {
  const at = new Int32Array(n * 4);
  const by = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = from + (i + 0.5) * scale - 0.5;
    const o = Math.floor(p);
    const t = p - o;
    by[i * 4] = -0.5 * t + t * t - 0.5 * t ** 3;
    by[i * 4 + 1] = 1 - 2.5 * t * t + 1.5 * t ** 3;
    by[i * 4 + 2] = 0.5 * t + 2 * t * t - 1.5 * t ** 3;
    by[i * 4 + 3] = -0.5 * t * t + 0.5 * t ** 3;
    for (let k = 0; k < 4; k++) at[i * 4 + k] = Math.min(size - 1, Math.max(0, o - 1 + k));
  }
  return { at, by };
}

parentPort.on("message", async ({ job, pictures, file }) => {
  const sum = new Float32Array(W * H * 3);
  for (const { jpeg, from, view } of pictures) {
    const { data, info } = await sharp(jpeg).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const [x, y, w] = view;
    // It's already the size of the film, so this only slides it into place. Going by how wide the picture came out
    // instead would be a rounded number, and make a slow move shake.
    const k = W / w;
    const across = weights(W, (x - from[0]) * k, 1, info.width);
    const down = weights(H, (y - from[1]) * k, 1, info.height);
    const first = down.at[0];
    const rows = down.at[H * 4 - 1] - first + 1;
    const mid = new Float32Array(W * rows * 3);
    for (let r = 0; r < rows; r++) {
      const line = (r + first) * info.width * 3;
      for (let i = 0; i < W; i++) {
        const k = i * 4;
        const [a, b, c, d] = [line + across.at[k] * 3, line + across.at[k + 1] * 3, line + across.at[k + 2] * 3, line + across.at[k + 3] * 3];
        const [p, q, s, t] = [across.by[k], across.by[k + 1], across.by[k + 2], across.by[k + 3]];
        const o = (r * W + i) * 3;
        mid[o] = data[a] * p + data[b] * q + data[c] * s + data[d] * t;
        mid[o + 1] = data[a + 1] * p + data[b + 1] * q + data[c + 1] * s + data[d + 1] * t;
        mid[o + 2] = data[a + 2] * p + data[b + 2] * q + data[c + 2] * s + data[d + 2] * t;
      }
    }
    for (let j = 0; j < H; j++) {
      const k = j * 4;
      const [a, b, c, d] = [0, 1, 2, 3].map((n) => (down.at[k + n] - first) * W * 3);
      const [p, q, s, t] = [down.by[k], down.by[k + 1], down.by[k + 2], down.by[k + 3]];
      const o = j * W * 3;
      for (let i = 0; i < W * 3; i++) sum[o + i] += mid[a + i] * p + mid[b + i] * q + mid[c + i] * s + mid[d + i] * t;
    }
  }
  const out = new Uint8ClampedArray(sum.length);
  for (let i = 0; i < sum.length; i++) out[i] = sum[i] / pictures.length;
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 96, chromaSubsampling: "4:4:4" }).toFile(file);
  parentPort.postMessage(job);
});
