/**
 * PNG cards drawn locally on a <canvas>. The creature is the live SVG,
 * serialised and rasterised — the exact same procedural rendering.
 */
import { createRng } from '../core/random';

export interface CardText {
  title: string;
  subtitle: string;
  badge?: string;
  badgeColor?: string;
  lines?: string[];
  footer: string;
  /** Short DNA fingerprint, e.g. "LL·3F9A·0C21·B77E". */
  fingerprint?: string;
  /** Official website shown on the card. */
  website?: string;
}

export interface JourneyRow {
  title: string;
  detail: string;
  quote?: string;
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const W = 1080;

export async function svgToImage(svg: SVGSVGElement, size: number, height?: number): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(height ?? size));
  clone.removeAttribute('class');
  clone.removeAttribute('style');
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg render failed'));
      img.src = url;
    });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

function background(ctx: CanvasRenderingContext2D, h: number, accent: string, seed: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#070816');
  g.addColorStop(0.55, '#0e0c2b');
  g.addColorStop(1, '#170f3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
  const glow = ctx.createRadialGradient(W / 2, 470, 40, W / 2, 470, 520);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, h);
  ctx.globalAlpha = 1;
  const rng = createRng(seed);
  for (let i = 0; i < 140; i++) {
    ctx.globalAlpha = 0.15 + rng.next() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rng.next() * W, rng.next() * h, rng.next() * 1.8 + 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function pill(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, color: string): void {
  ctx.font = `600 30px ${FONT}`;
  const w = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, 54, 27);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 28);
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png failed'))), 'image/png'));
}

/** Creature / evolution card, 1080×1350 (4:5, friendly for social apps). */
export async function renderCreatureCard(svg: SVGSVGElement, text: CardText, accent: string, seed: number): Promise<Blob> {
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  background(ctx, H, accent, seed);
  const img = await svgToImage(svg, 760);
  ctx.drawImage(img, (W - 760) / 2, 90, 760, 760);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 84px ${FONT}`;
  ctx.fillText(text.title, W / 2, 930);
  ctx.font = `400 36px ${FONT}`;
  ctx.fillStyle = 'rgba(225,222,255,0.82)';
  ctx.fillText(text.subtitle, W / 2, 990);
  let y = 1025;
  if (text.badge) {
    pill(ctx, text.badge, W / 2, y, text.badgeColor ?? '#c9b8ff');
    y += 90;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 32px ${FONT}`;
  ctx.fillStyle = 'rgba(225,222,255,0.75)';
  for (const raw of text.lines ?? []) {
    for (const line of wrap(ctx, raw, 860).slice(0, 2)) {
      ctx.fillText(line, W / 2, y + 26);
      y += 44;
    }
  }
  footerLines(ctx, text, H);
  return toBlob(canvas);
}

function footerLines(ctx: CanvasRenderingContext2D, text: CardText, H: number): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (text.fingerprint) {
    ctx.font = `500 26px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillStyle = 'rgba(126,240,255,0.75)';
    ctx.fillText(text.fingerprint, W / 2, H - 132);
  }
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = 'rgba(190,175,255,0.75)';
  ctx.fillText(text.footer, W / 2, H - 88);
  if (text.website) {
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text.website, W / 2, H - 48);
  }
}

/** Vertical social story card, 1080×1920, with the creature in its habitat. */
export async function renderStoryCard(svg: SVGSVGElement, habitat: SVGSVGElement | null, text: CardText, accent: string, seed: number): Promise<Blob> {
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  background(ctx, H, accent, seed);
  if (habitat) {
    const hab = await svgToImage(habitat, 1080, 1300);
    ctx.drawImage(hab, 0, 160, 1080, 1300);
    const fade = ctx.createLinearGradient(0, 160, 0, 1460);
    fade.addColorStop(0, 'rgba(7,8,22,1)');
    fade.addColorStop(0.12, 'rgba(7,8,22,0)');
    fade.addColorStop(0.8, 'rgba(7,8,22,0)');
    fade.addColorStop(1, 'rgba(14,12,43,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 160, 1080, 1300);
  }
  const img = await svgToImage(svg, 960);
  ctx.drawImage(img, 60, 420, 960, 960);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(225,222,255,0.85)';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText('LINKLIFE', W / 2, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 96px ${FONT}`;
  ctx.fillText(text.title, W / 2, 1520);
  ctx.font = `400 40px ${FONT}`;
  ctx.fillStyle = 'rgba(225,222,255,0.85)';
  ctx.fillText(text.subtitle, W / 2, 1585);
  let y = 1625;
  if (text.badge) {
    pill(ctx, text.badge, W / 2, y, text.badgeColor ?? '#c9b8ff');
    y += 92;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 32px ${FONT}`;
  ctx.fillStyle = 'rgba(225,222,255,0.75)';
  for (const raw of (text.lines ?? []).slice(0, 1)) for (const line of wrap(ctx, raw, 900).slice(0, 2)) {
    ctx.fillText(line, W / 2, y + 20);
    y += 42;
  }
  footerLines(ctx, text, H);
  return toBlob(canvas);
}

/** Journey overview card: creature header + timeline of recent entries. */
export async function renderJourneyCard(svg: SVGSVGElement, title: string, subtitle: string, rows: JourneyRow[], footer: string, accent: string, seed: number): Promise<Blob> {
  const shown = rows.slice(-8);
  const H = 420 + shown.length * 120 + 120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  background(ctx, H, accent, seed);
  const img = await svgToImage(svg, 300);
  ctx.drawImage(img, 60, 60, 300, 300);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = `700 72px ${FONT}`;
  ctx.fillText(title, 390, 190);
  ctx.font = `400 34px ${FONT}`;
  ctx.fillStyle = 'rgba(225,222,255,0.8)';
  ctx.fillText(subtitle, 390, 250);

  const x = 120;
  let y = 430;
  ctx.strokeStyle = 'rgba(190,175,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y + (shown.length - 1) * 120 + 10);
  ctx.stroke();
  for (const row of shown) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `600 36px ${FONT}`;
    ctx.fillText(row.title, x + 44, y + 4);
    ctx.font = `400 28px ${FONT}`;
    ctx.fillStyle = 'rgba(225,222,255,0.7)';
    const detail = row.quote ? `${row.detail} — “${row.quote}”` : row.detail;
    ctx.fillText(wrap(ctx, detail, W - x - 120)[0] ?? '', x + 44, y + 46);
    y += 120;
  }
  ctx.textAlign = 'center';
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = 'rgba(190,175,255,0.7)';
  ctx.fillText(footer, W / 2, H - 56);
  return toBlob(canvas);
}
