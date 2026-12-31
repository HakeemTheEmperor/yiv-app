// Client-side export of the wrapped share card (v2, p-904; decisions/0021).
// The card is painted onto a canvas with the Canvas 2D API — using the fonts
// already loaded on the page and the live theme tokens — then downloaded as a
// PNG. Nothing is uploaded and no network request is made for the export: the
// web fonts rasterize straight into the pixels, so the download is never
// missing Fraunces. There is no public shareable URL in v2.

export interface ShareCardData {
  done: number;
  prs: number;
  projects: number;
  moments: number;
  topTheme: string;
}

/** Render the share card for `year` to a PNG and trigger its download. */
export async function downloadWrappedCard(data: ShareCardData, year: number): Promise<void> {
  const W = 540;
  const H = 675;
  const scale = 2; // 2× for a crisp retina export

  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Wait for any in-flight web-font loads (they arrive with the page — this
  // starts no new request) so the glyphs rasterize in Fraunces / Libre Franklin.
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fall back to whatever is available */
    }
  }

  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const paper = token("--surface-page", "#ebe5d8");
  const ink = token("--ink", "#201c17");
  const inkSecondary = token("--ink-secondary", "#5c5349");
  const inkMuted = token("--ink-muted", "#675d50");
  const accent = token("--accent", "#8a2432");
  const display = `"Fraunces", Georgia, serif`;
  const text = `"Libre Franklin", system-ui, sans-serif`;

  // letterSpacing is modern-canvas only; set it behind a feature check.
  const setLS = (px: number) => {
    if ("letterSpacing" in ctx) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
    }
  };

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  const P = 56;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Brand lockup: the framed "YIV" wordmark (Fraunces + four oxblood crop
  // corners) — the same mark as on screen, hand-painted so the shared PNG
  // carries it (decisions/0022). Geometry mirrors design/reference/brand-mark.
  const cap = 30;
  ctx.font = `500 ${cap}px ${display}`;
  setLS(cap * 0.02);
  const m = ctx.measureText("YIV");
  const capH = m.actualBoundingBoxAscent || cap * 0.7;
  const padX = cap * 0.45;
  const padY = cap * 0.3;
  const boxW = m.width + padX * 2;
  const boxH = capH + padY * 2;
  // The letters.
  ctx.fillStyle = ink;
  ctx.fillText("YIV", P + padX, P + padY + capH);
  setLS(0);
  // The four crop corners, oxblood, 2px, arm ≈ .16× cap.
  const arm = cap * 0.16;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.lineCap = "butt";
  const corner = (cx: number, cy: number, dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * arm, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * arm);
    ctx.stroke();
  };
  corner(P, P, 1, 1); // top-left
  corner(P + boxW, P, -1, 1); // top-right
  corner(P, P + boxH, 1, -1); // bottom-left
  corner(P + boxW, P + boxH, -1, -1); // bottom-right

  // Year.
  ctx.fillStyle = ink;
  ctx.font = `360 120px ${display}`;
  ctx.fillText(String(year), P - 2, P + 150);

  // Subtitle: the leading theme.
  let y = P + 192;
  if (data.topTheme) {
    ctx.fillStyle = inkSecondary;
    ctx.font = `italic 300 26px ${display}`;
    ctx.fillText(`Mostly ${data.topTheme}`, P, y);
    y += 16;
  }

  // Oxblood rule (the accent).
  y += 26;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(P, y);
  ctx.lineTo(P + 48, y);
  ctx.stroke();
  y += 44;

  // Stat grid — only cells that have a number (no bare zeros).
  const cells = [
    { label: "Items done", value: data.done },
    { label: "PRs merged", value: data.prs },
    { label: "Projects", value: data.projects },
    { label: "Moments", value: data.moments },
  ].filter((c) => c.value > 0);

  const colX = [P, P + 232];
  const rowH = 112;
  cells.forEach((c, i) => {
    const x = colX[i % 2];
    const ry = y + Math.floor(i / 2) * rowH;
    ctx.fillStyle = inkMuted;
    ctx.font = `500 13px ${text}`;
    setLS(1.5);
    ctx.fillText(c.label.toUpperCase(), x, ry);
    setLS(0);
    ctx.fillStyle = ink;
    ctx.font = `380 58px ${display}`;
    ctx.fillText(String(c.value), x, ry + 54);
  });

  // Footer.
  ctx.fillStyle = inkMuted;
  ctx.font = `500 13px ${text}`;
  setLS(1);
  ctx.fillText(`SEE YOU IN ${year + 1}`, P, H - P);
  setLS(0);

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yiv-${year}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      resolve();
    }, "image/png");
  });
}
