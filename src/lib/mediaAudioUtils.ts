/**
 * Pure-TypeScript RIFF/WAVE 16-bit PCM encoder & audio analysis utilities.
 * Zero external dependencies — intentionally replaces LGPL-3.0 MP3 encoders (lamejs).
 */

export function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk length
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) channels.push(buffer.getChannelData(ch));

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) throw new Error('Web Audio API is unavailable in this browser.');
  const ctx = new Ctx();
  try {
    const ab = await file.arrayBuffer();
    return await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function sliceAudioBuffer(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const sr = buffer.sampleRate;
  const s = Math.max(0, Math.floor(startSec * sr));
  const e = Math.min(buffer.length, Math.floor(endSec * sr));
  const len = Math.max(1, e - s);
  const out = new AudioBuffer({ length: len, numberOfChannels: buffer.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    out.copyToChannel(buffer.getChannelData(ch).subarray(s, s + len), ch);
  }
  return out;
}

export function concatAudioBuffers(buffers: AudioBuffer[]): AudioBuffer {
  const sampleRate = buffers[0].sampleRate;
  const channels = Math.max(...buffers.map((b) => b.numberOfChannels));
  const totalLen = buffers.reduce((sum, b) => sum + b.length, 0);
  const out = new AudioBuffer({ length: Math.max(1, totalLen), numberOfChannels: channels, sampleRate });
  let offset = 0;
  for (const buf of buffers) {
    for (let ch = 0; ch < channels; ch++) {
      const src = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
      out.getChannelData(ch).set(src, offset);
    }
    offset += buf.length;
  }
  return out;
}

export function detectSilences(
  buffer: AudioBuffer,
  thresholdDb: number,
  minDurationSec: number
): { start: number; end: number; duration: number }[] {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const winSize = Math.max(256, Math.floor(sr * 0.05));
  const thresholdAmp = Math.pow(10, thresholdDb / 20);
  const results: { start: number; end: number; duration: number }[] = [];
  let silenceStart: number | null = null;

  for (let i = 0; i < data.length; i += winSize) {
    const end = Math.min(data.length, i + winSize);
    let sumSq = 0;
    for (let j = i; j < end; j++) sumSq += data[j] * data[j];
    const rms = Math.sqrt(sumSq / (end - i));
    const t = i / sr;

    if (rms < thresholdAmp) {
      if (silenceStart === null) silenceStart = t;
    } else if (silenceStart !== null) {
      const dur = t - silenceStart;
      if (dur >= minDurationSec) {
        results.push({ start: silenceStart, end: t, duration: dur });
      }
      silenceStart = null;
    }
  }
  if (silenceStart !== null) {
    const total = buffer.duration;
    if (total - silenceStart >= minDurationSec) {
      results.push({ start: silenceStart, end: total, duration: total - silenceStart });
    }
  }
  return results;
}

export function getWaveformPeaks(buffer: AudioBuffer, bars = 120): number[] {
  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / bars));
  const peaks: number[] = [];
  for (let i = 0; i < bars; i++) {
    let max = 0;
    const start = i * step;
    const end = Math.min(data.length, start + step);
    for (let j = start; j < end; j++) {
      const abs = Math.abs(data[j]);
      if (abs > max) max = abs;
    }
    peaks.push(max);
  }
  return peaks;
}
