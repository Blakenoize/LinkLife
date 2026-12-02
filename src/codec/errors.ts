export type CodecErrorCode =
  | 'empty'
  | 'too-large'
  | 'bad-encoding'
  | 'truncated'
  | 'bad-checksum'
  | 'unsupported-version'
  | 'decompress-failed'
  | 'unsupported-browser'
  | 'invalid-data'
  | 'not-linklife';

/** Every decoding failure surfaces as a CodecError with a stable code (for i18n). */
export class CodecError extends Error {
  readonly code: CodecErrorCode;
  constructor(code: CodecErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'CodecError';
    this.code = code;
  }
}

export function isCodecError(e: unknown): e is CodecError {
  return e instanceof CodecError;
}
