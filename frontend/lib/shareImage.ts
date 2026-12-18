/**
 * Draws today's verdict as a square PNG for sharing (PRD S4), using only the Canvas API.
 */

export interface ShareCardContent {
  place: string;
  headline: string;
  levelLabel: string;
  verdictText: string;
  nowLabel: string;
  aqi: number;
  category: string;
  categoryToken: string; // CSS colour variable name, e.g. "very-poor"
  bestLabel: string;
  bestWindow: string;
  bestAqi: number | null;
  bestCategory: string;
  bestToken: string | null;
  confidence: string;
  updated: string;
  footer: string;
}

const SIZE = 1080;

function cssColor(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** Wraps text into lines that fit maxWidth; returns the y after the last line. */
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export async function drawShareCard(c: ShareCardContent): Promise<Blob> {
  await document.fonts.ready;
  const font = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const ink = cssColor("--color-ink", "#1c2430");
  const muted = cssColor("--color-muted", "#5b6573");
  const brand = cssColor("--color-brand", "#1f5f8b");

  ctx.fillStyle = cssColor("--color-canvas", "#f4f6f8");
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 48, 48, SIZE - 96, SIZE - 96, 40);

  const left = 100;
  const width = SIZE - 200;
  ctx.textBaseline = "top";

  ctx.fillStyle = brand;
  ctx.font = `700 56px ${font}`;
  ctx.fillText("Saans साँस", left, 100);
  ctx.fillStyle = muted;
  ctx.font = `400 34px ${font}`;
  ctx.fillText(`${c.headline} · ${c.place}`, left, 172, width);

  ctx.fillStyle = ink;
  ctx.font = `700 76px ${font}`;
  ctx.fillText(c.levelLabel, left, 250, width);
  ctx.font = `400 40px ${font}`;
  let y = wrap(ctx, c.verdictText, left, 350, width, 54);

  y = Math.max(y + 30, 520);
  const boxW = (width - 40) / 2;
  const boxes: [string, number | null, string, string | null, string][] = [
    [c.nowLabel, c.aqi, c.category, c.categoryToken, ""],
    [c.bestLabel, c.bestAqi, c.bestCategory, c.bestToken, c.bestWindow],
  ];
  boxes.forEach(([label, aqi, cat, token, sub], i) => {
    const x = left + i * (boxW + 40);
    ctx.fillStyle = token ? cssColor(`--color-aqi-${token}`, "#cbd5e1") : "#e2e8f0";
    roundRect(ctx, x, y, boxW, 280, 28);
    ctx.fillStyle = token ? cssColor(`--color-aqi-${token}-fg`, ink) : ink;
    ctx.font = `600 32px ${font}`;
    ctx.fillText(label, x + 32, y + 28, boxW - 64);
    ctx.font = `700 100px ${font}`;
    ctx.fillText(aqi === null ? "–" : String(Math.round(aqi)), x + 32, y + 72);
    ctx.font = `600 38px ${font}`;
    ctx.fillText(cat, x + 32, y + 186, boxW - 64);
    if (sub) {
      ctx.font = `400 30px ${font}`;
      ctx.fillText(sub, x + 32, y + 232, boxW - 64);
    }
  });

  y += 320;
  ctx.fillStyle = ink;
  ctx.font = `600 34px ${font}`;
  ctx.fillText(c.confidence, left, y, width);
  ctx.fillStyle = muted;
  ctx.font = `400 30px ${font}`;
  ctx.fillText(c.updated, left, y + 50, width);
  ctx.fillText(c.footer, left, SIZE - 140, width);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png"),
  );
}
