declare module 'gifenc' {
  export interface GifPaletteEntry extends Array<number> {}
  export interface GifEncoderInstance {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      options?: { palette?: GifPaletteEntry[]; delay?: number; repeat?: number; transparent?: boolean }
    ): void;
    finish(): void;
    bytes(): Uint8Array;
  }
  export function GIFEncoder(): GifEncoderInstance;
  export function quantize(rgba: Uint8ClampedArray | Uint8Array, maxColors: number): GifPaletteEntry[];
  export function applyPalette(rgba: Uint8ClampedArray | Uint8Array, palette: GifPaletteEntry[]): Uint8Array;
}
