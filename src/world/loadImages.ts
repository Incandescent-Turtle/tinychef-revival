import { Assets } from "pixi.js";
import { loadJson } from "../kernel/loadJson";

/** Which file each image id uses, such as `{ "furn.stove.main": { "file": "stove.svg" } }`. */
type Manifest = Record<string, { file: string }>;

/**
 * Loads every image in a manifest. After that, `Assets.get(id)` returns the image.
 * SVGs are turned into pixels as they load, so `maxScale` is the largest they'll be
 * shown. At 4, an 80 pixel wide SVG becomes 320 pixels wide, and stays sharp up to that size.
 */
export async function loadImages(manifestUrl: string, maxScale: number): Promise<void> {
  const manifest = await loadJson<Manifest>(manifestUrl);
  const folderUrl = manifestUrl.replace("manifest.json", "");

  for (const [id, { file }] of Object.entries(manifest)) {
    const isSvg = file.endsWith(".svg");
    // Mipmaps are smaller copies of the image, which keep it smooth when zoomed out.
    const svgOptions = { resolution: maxScale, autoGenerateMipmaps: true };
    Assets.add({ alias: id, src: folderUrl + file, data: isSvg ? svgOptions : undefined });
  }
  await Assets.load(Object.keys(manifest));
}
