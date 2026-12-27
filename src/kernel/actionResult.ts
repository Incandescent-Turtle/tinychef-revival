/** Whether a module did what was asked. If not, the message tells the player why. */
export type ActionResult = { ok: true } | { ok: false; message: string };
