/**
 * Short animated clip of a creature, recorded entirely on the device with
 * <canvas>.captureStream + MediaRecorder. Offered only where the browser
 * supports it; nothing is uploaded.
 */
import { svgToImage } from './card';

const TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

export function clipSupport(): { mime: string; ext: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) return null;
  for (const mime of TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return { mime, ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
    } catch {
      // keep trying
    }
  }
  return null;
}

export async function recordClip(svg: SVGSVGElement, habitat: SVGSVGElement | null, title: string, footer: string, seconds = 4): Promise<{ blob: Blob; ext: string }> {
  const support = clipSupport();
  if (!support) throw new Error('unsupported');
  const W = 720;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  const creature = await svgToImage(svg, 640);
  const hab = habitat ? await svgToImage(habitat, 720, 960) : null;
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: support.mime, videoBitsPerSecond: 2_500_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  recorder.start(250);
  const start = performance.now();
  await new Promise<void>((resolve) => {
    const frame = (now: number): void => {
      const t = (now - start) / 1000;
      ctx.fillStyle = '#0b0c24';
      ctx.fillRect(0, 0, W, H);
      if (hab) ctx.drawImage(hab, 0, 120, W, 960);
      const bob = Math.sin(t * Math.PI) * 18;
      const squash = 1 + Math.sin(t * Math.PI * 2) * 0.025;
      ctx.save();
      ctx.translate(W / 2, 1000);
      ctx.scale(1 / squash, squash);
      ctx.drawImage(creature, -320, -640 - bob, 640, 640);
      ctx.restore();
      for (let i = 0; i < 14; i++) {
        const a = i * 0.45 + t * 0.6;
        const r = 260 + Math.sin(t * 2 + i) * 30;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(W / 2 + Math.cos(a) * r, 680 + Math.sin(a) * r * 0.7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = '700 64px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.fillText(title, W / 2, 1150);
      ctx.font = '600 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.fillStyle = 'rgba(210,200,255,0.85)';
      ctx.fillText(footer, W / 2, 1220);
      ctx.globalAlpha = 1;
      if (t < seconds) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
  recorder.stop();
  await done;
  stream.getTracks().forEach((track) => track.stop());
  return { blob: new Blob(chunks, { type: support.mime.split(';')[0] }), ext: support.ext };
}
