import { Assets } from "pixi.js";
import { loadJson } from "../kernel/loadJson";

/** Which file each image id uses, such as `{ "furn.stove.main": { "file": "stove.svg" } }`. */
type Manifest = Record<string, { file: string }>;

/**
 * Loads every image in the manifests. After that, `Assets.get(id)` returns the image.
 * If two manifests have the same id, the later one is used.
 * SVGs are turned into pixels as they load, so `maxScale` is the largest they'll be
 * shown. At 4, an 80 pixel wide SVG becomes 320 pixels wide, and stays sharp up to that size.
 */
export async function loadImages(manifestUrls: string[], maxScale: number): Promise<void> {
  const urlById = new Map<string, string>();
  for (const manifestUrl of manifestUrls) {
    const manifest = await loadJson<Manifest>(manifestUrl);
    const folderUrl = manifestUrl.replace("manifest.json", "");
    for (const [id, { file }] of Object.entries(manifest)) {
      urlById.set(id, folderUrl + file);
    }
  }

  for (const [id, url] of urlById) {
    const isSvg = url.endsWith(".svg");
    // Mipmaps are smaller copies of the image, which keep it smooth when zoomed out.
    const svgOptions = { resolution: maxScale, autoGenerateMipmaps: true };
    Assets.add({ alias: id, src: url, data: isSvg ? svgOptions : undefined });
  }
  await Assets.load([...urlById.keys()]);
}
