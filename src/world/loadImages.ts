import { Assets } from "pixi.js";

/** Which file each image id uses, such as `{ "furn.stove.main": { "file": "stove.svg" } }`. */
type Manifest = Record<string, { file: string }>;

/**
 * Loads every image in a manifest. After that, `Assets.get(id)` returns the image.
 * SVGs are turned into pixels as they load, so `maxScale` is the largest they'll be
 * shown. At 4, an 80 pixel wide SVG becomes 320 pixels wide, and stays sharp up to that size.
 */
export async function loadImages(manifestUrl: string, maxScale: number): Promise<void> {
  const response = await fetch(manifestUrl);
  if (!response.ok) throw new Error(`Couldn't load ${manifestUrl} (${response.status})`);
  const manifest: Manifest = await response.json();

  for (const [id, { file }] of Object.entries(manifest)) {
    // Files sit next to the manifest.
    const fileUrl = new URL(file, response.url).href;
    const isSvg = file.endsWith(".svg");
    // Mipmaps are smaller copies of the image, which keep it smooth when zoomed out.
    const svgOptions = { resolution: maxScale, autoGenerateMipmaps: true };
    Assets.add({ alias: id, src: fileUrl, data: isSvg ? svgOptions : undefined });
  }
  await Assets.load(Object.keys(manifest));
}
