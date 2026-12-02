/** QR codes rendered as a single SVG path (via the small `qrcode-generator` library). */
import qrcode from 'qrcode-generator';

/** Links longer than this are not offered as QR codes (too dense to scan reliably). */
export const QR_MAX_CHARS = 1400;

export interface QrMatrix {
  size: number;
  path: string;
}

export function qrMatrix(text: string): QrMatrix | null {
  if (text.length > QR_MAX_CHARS) return null;
  try {
    const qr = qrcode(0, text.length > 600 ? 'L' : 'M');
    qr.addData(text, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    let path = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { size: n, path };
  } catch {
    return null;
  }
}
