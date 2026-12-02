/** Bounds-checked binary writer/reader with LEB128 varints. */
import { CodecError } from './errors';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export class ByteWriter {
  private buf = new Uint8Array(256);
  private len = 0;

  private ensure(extra: number): void {
    if (this.len + extra <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.len + extra) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  u8(v: number): this {
    this.ensure(1);
    this.buf[this.len++] = v & 0xff;
    return this;
  }

  u16(v: number): this {
    this.ensure(2);
    this.buf[this.len++] = v & 0xff;
    this.buf[this.len++] = (v >>> 8) & 0xff;
    return this;
  }

  u32(v: number): this {
    this.ensure(4);
    for (let i = 0; i < 4; i++) this.buf[this.len++] = (v >>> (i * 8)) & 0xff;
    return this;
  }

  /** Unsigned LEB128, up to 2^35. */
  varint(v: number): this {
    let n = Math.max(0, Math.floor(v));
    if (n > 2 ** 35) throw new CodecError('invalid-data', 'varint overflow');
    do {
      let byte = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) byte |= 0x80;
      this.u8(byte);
    } while (n > 0);
    return this;
  }

  bytes(b: Uint8Array): this {
    this.ensure(b.length);
    this.buf.set(b, this.len);
    this.len += b.length;
    return this;
  }

  str(s: string): this {
    const b = encoder.encode(s);
    this.varint(b.length);
    return this.bytes(b);
  }

  finish(): Uint8Array {
    return this.buf.slice(0, this.len);
  }
}

export class ByteReader {
  private pos = 0;
  constructor(private readonly buf: Uint8Array) {}

  get offset(): number {
    return this.pos;
  }

  get remaining(): number {
    return this.buf.length - this.pos;
  }

  private need(n: number): void {
    if (this.pos + n > this.buf.length) throw new CodecError('truncated');
  }

  u8(): number {
    this.need(1);
    return this.buf[this.pos++] as number;
  }

  u16(): number {
    this.need(2);
    const v = (this.buf[this.pos] as number) | ((this.buf[this.pos + 1] as number) << 8);
    this.pos += 2;
    return v;
  }

  u32(): number {
    this.need(4);
    let v = 0;
    for (let i = 0; i < 4; i++) v += (this.buf[this.pos + i] as number) * 2 ** (i * 8);
    this.pos += 4;
    return v;
  }

  varint(max = 2 ** 35): number {
    let result = 0;
    let mul = 1;
    for (let i = 0; i < 6; i++) {
      const byte = this.u8();
      result += (byte & 0x7f) * mul;
      if ((byte & 0x80) === 0) {
        if (result > max) throw new CodecError('invalid-data', 'value out of range');
        return result;
      }
      mul *= 128;
    }
    throw new CodecError('invalid-data', 'varint too long');
  }

  bytes(n: number): Uint8Array {
    this.need(n);
    const out = this.buf.slice(this.pos, this.pos + n);
    this.pos += n;
    return out;
  }

  /** UTF-8 string with a byte-length prefix, rejecting invalid UTF-8. */
  str(maxBytes: number): string {
    const n = this.varint(maxBytes);
    try {
      return decoder.decode(this.bytes(n));
    } catch (e) {
      if (e instanceof CodecError) throw e;
      throw new CodecError('invalid-data', 'invalid utf-8');
    }
  }
}
