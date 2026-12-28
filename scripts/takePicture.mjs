// Takes a picture of the running game for the progress book, always at the same size and angle.
// Start the game with `npm run dev` first. Needs Google Chrome.
//
//   npm run picture -- <file> [steps...]
//
// Each step is a place to click (360,110), a time to wait (10s) or the text of a button to press:
//
//   npm run picture -- docs/progress/04-stove-timers.png 360,110 "Grilled Cheese" 10s
import { chromium } from "playwright-core";

const GAME_URL = "http://localhost:5173";

const [file, ...steps] = process.argv.slice(2);
if (!file) {
  throw new Error("Say where to save the picture, such as docs/progress/06-coins.png");
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  // Twice the pixels, so the picture is 1280x840.
  const page = await browser.newPage({ viewport: { width: 640, height: 420 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(10_000);
  await page.goto(GAME_URL);
  await page.locator("canvas").waitFor();
  // Gives the images time to appear.
  await page.waitForTimeout(1000);

  for (const step of steps) {
    await doStep(page, step);
  }
  await page.screenshot({ path: file });
} finally {
  await browser.close();
}

async function doStep(page, step) {
  const place = step.match(/^(\d+),(\d+)$/);
  const wait = step.match(/^(\d+)s$/);

  if (place) {
    await page.mouse.click(Number(place[1]), Number(place[2]));
  } else if (wait) {
    await page.waitForTimeout(Number(wait[1]) * 1000);
  } else {
    await page.getByRole("button", { name: step }).click();
  }
}
