import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { Check, Copy, Download, Mic, Square } from 'lucide-react';
import {
  DropZone,
  InlineAlert,
  ProgressBar,
  accentBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import {
  copyToClipboard,
  downloadBlob,
  downloadText,
  formatBytes,
  loadImageElement,
  readFileAsDataUrl,
  stripExtension,
  validateFile,
} from '../../lib/fileUtils';
import { canvasToBlobSafe, getCryptoBytes, releaseCanvas } from '../../lib/compatibility';
import {
  concatAudioBuffers,
  decodeAudioFile,
  detectSilences,
  encodeAudioBufferToWav,
  getWaveformPeaks,
  sliceAudioBuffer,
} from '../../lib/mediaAudioUtils';
import { pdfjsLib } from '../../lib/pdfEngine';

const panelClass =
  'rounded-xl border border-stone-line bg-paper p-5 sm:p-6 dark:border-night-line dark:bg-night-surface';

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        }
      }}
      className={secondaryBtnClass}
      disabled={!text}
    >
      {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function bufferToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function pickRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? '';
}

function waitVideoReady(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 1) return Promise.resolve();
  return new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Your browser could not decode this video format.'));
  });
}

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve) => {
    video.onseeked = () => resolve();
    video.currentTime = Math.max(0, Math.min(video.duration || 0, timeSec));
  });
}

// ---------------------------------------------------------------------------
// 1. VIDEO TOOLS (12) — HTML5 <video>, Canvas, MediaRecorder, gifenc (MIT)
// ---------------------------------------------------------------------------

export function VideoToolRouter({ toolId }: { toolId: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{ w: number; h: number; dur: number; type: string; size: number } | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(5);
  const [scale, setScale] = useState(0.75);
  const [bitrateKbps, setBitrateKbps] = useState(1200);
  const [speed, setSpeed] = useState(1.5);
  const [rotation, setRotation] = useState(90);
  const [cropRatio, setCropRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1');
  const [gifFps, setGifFps] = useState(8);
  const [gifWidth, setGifWidth] = useState(360);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [frameUrl, setFrameUrl] = useState('');
  const [frameTime, setFrameTime] = useState(0);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const onFiles = async (list: File[]) => {
    const file = list[0];
    const invalid = validateFile(file, { maxMB: 200, allowedTypes: ['video/*'], allowedExtensions: ['.mp4', '.webm', '.mov', '.m4v', '.ogg'] });
    if (invalid) { setError(invalid); return; }
    setError('');
    setFrameUrl('');
    setFiles(toolId === 'video-merger' ? list.slice(0, 6) : [file]);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.src = url;
    try {
      await waitVideoReady(v);
      setMeta({ w: v.videoWidth, h: v.videoHeight, dur: v.duration, type: file.type || 'video/*', size: file.size });
      setStartSec(0);
      setEndSec(Math.min(10, Number(v.duration.toFixed(1))));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read video metadata.');
    }
  };

  const extractAudio = async () => {
    if (!files[0]) return;
    setBusy(true); setError(''); setProgress(20); setStatusMsg('Decoding video audio track locally...');
    try {
      const buf = await decodeAudioFile(files[0]);
      setProgress(80); setStatusMsg('Encoding lossless 16-bit PCM WAV...');
      const wav = encodeAudioBufferToWav(buf);
      downloadBlob(wav, `${stripExtension(files[0].name)}-audio.wav`);
      setProgress(100); setStatusMsg('Audio extracted and downloaded as WAV.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not decode an audio track from this video.');
    } finally {
      setBusy(false);
    }
  };

  const grabFrame = async () => {
    if (!videoUrl || !files[0]) return;
    setError('');
    const v = document.createElement('video');
    v.src = videoUrl;
    v.muted = true;
    await waitVideoReady(v);
    await seekVideo(v, frameTime);
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    const { blob } = await canvasToBlobSafe(canvas, 'image/png');
    const url = URL.createObjectURL(blob);
    setFrameUrl(url);
    downloadBlob(blob, `${stripExtension(files[0].name)}-frame-${frameTime.toFixed(1)}s.png`);
    releaseCanvas(canvas);
  };

  const exportGif = async () => {
    if (!videoUrl || !meta || !files[0]) return;
    setBusy(true); setError(''); setProgress(0); setStatusMsg('Sampling frames for GIF...');
    const canvas = document.createElement('canvas');
    try {
      const v = document.createElement('video');
      v.src = videoUrl;
      v.muted = true;
      await waitVideoReady(v);
      const tStart = Math.max(0, startSec);
      const tEnd = Math.min(meta.dur, Math.max(tStart + 0.5, endSec));
      const clipDur = Math.min(12, tEnd - tStart);
      const outW = Math.min(640, Math.max(120, gifWidth));
      const outH = Math.max(1, Math.round((meta.h / Math.max(1, meta.w)) * outW));
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable.');
      const totalFrames = Math.max(2, Math.round(clipDur * gifFps));
      const gif = GIFEncoder();
      const delayMs = Math.round(1000 / gifFps);

      for (let i = 0; i < totalFrames; i++) {
        await seekVideo(v, tStart + (i / totalFrames) * clipDur);
        ctx.drawImage(v, 0, 0, outW, outH);
        const { data } = ctx.getImageData(0, 0, outW, outH);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, outW, outH, { palette, delay: delayMs });
        setProgress(Math.round(((i + 1) / totalFrames) * 100));
        setStatusMsg(`Encoding GIF frame ${i + 1} / ${totalFrames}...`);
      }
      gif.finish();
      const bytes = gif.bytes();
      const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: 'image/gif' });
      downloadBlob(blob, `${stripExtension(files[0].name)}.gif`);
      setStatusMsg(`Animated GIF ready (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'GIF conversion failed.');
    } finally {
      releaseCanvas(canvas);
      setBusy(false);
    }
  };

  const recordTransform = async () => {
    if (files.length === 0 || !meta) return;
    const mime = pickRecorderMime();
    if (!mime) {
      setError('MediaRecorder is not supported for video recording in this browser.');
      return;
    }
    setBusy(true); setError(''); setProgress(5); setStatusMsg('Recording processed WebM in real time...');
    const canvas = document.createElement('canvas');
    try {
      const queue = toolId === 'video-merger' ? files : [files[0]];
      const baseScale = toolId === 'video-compressor' || toolId === 'video-resizer' ? scale : 1;
      let sx = 0, sy = 0, sw = meta.w, sh = meta.h;
      if (toolId === 'video-cropper') {
        const targetRatio = cropRatio === '1:1' ? 1 : cropRatio === '16:9' ? 16 / 9 : 9 / 16;
        if (sw / sh > targetRatio) { sw = Math.round(sh * targetRatio); sx = Math.round((meta.w - sw) / 2); }
        else { sh = Math.round(sw / targetRatio); sy = Math.round((meta.h - sh) / 2); }
      }
      const rotSwap = toolId === 'video-rotator' && (rotation === 90 || rotation === 270);
      const cw = Math.max(2, Math.round((rotSwap ? sh : sw) * baseScale));
      const ch = Math.max(2, Math.round((rotSwap ? sw : sh) * baseScale));
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D unavailable.');

      const stream = canvas.captureStream(30);
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: bitrateKbps * 1000,
      });
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime.split(';')[0] }));
      });
      recorder.start(250);

      for (let qIdx = 0; qIdx < queue.length; qIdx++) {
        const u = URL.createObjectURL(queue[qIdx]);
        const v = document.createElement('video');
        v.src = u;
        v.muted = true;
        v.playsInline = true;
        await waitVideoReady(v);
        const sT = toolId === 'video-trimmer' ? Math.max(0, startSec) : 0;
        const eT = toolId === 'video-trimmer' ? Math.min(v.duration, Math.max(sT + 0.5, endSec)) : Math.min(v.duration, 45);
        await seekVideo(v, sT);
        v.playbackRate = toolId === 'video-speed-changer' ? speed : 1;
        await v.play();
        await new Promise<void>((res) => {
          const draw = () => {
            if (v.paused || v.ended || v.currentTime >= eT) { v.pause(); res(); return; }
            ctx.save();
            ctx.clearRect(0, 0, cw, ch);
            if (toolId === 'video-rotator') {
              ctx.translate(cw / 2, ch / 2);
              ctx.rotate((rotation * Math.PI) / 180);
              ctx.drawImage(v, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
            } else {
              ctx.drawImage(v, sx, sy, sw, sh, 0, 0, cw, ch);
            }
            ctx.restore();
            const frac = (v.currentTime - sT) / Math.max(0.1, eT - sT);
            setProgress(Math.round(((qIdx + Math.min(1, frac)) / queue.length) * 100));
            requestAnimationFrame(draw);
          };
          draw();
        });
        URL.revokeObjectURL(u);
      }

      recorder.stop();
      const outBlob = await done;
      const ext = outBlob.type.includes('mp4') ? 'mp4' : 'webm';
      downloadBlob(outBlob, `${stripExtension(files[0].name)}-${toolId}.${ext}`);
      setStatusMsg(`Exported ${formatBytes(outBlob.size)} (${ext.toUpperCase()}, muted canvas stream).`);
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Video export failed.');
    } finally {
      releaseCanvas(canvas);
      setBusy(false);
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <InlineAlert tone="info">
        Runs locally with HTML5 Canvas + MediaRecorder (real-time export; no server FFmpeg/LGPL binaries). WebM export keeps video streams silent except <strong>Video to Audio</strong>, which exports lossless WAV.
      </InlineAlert>
      <DropZone
        accept="video/*"
        multiple={toolId === 'video-merger'}
        label={toolId === 'video-merger' ? 'Drop 2–6 short video clips to merge' : 'Drop a browser-playable video file (MP4, WebM, MOV)'}
        hint="Recommended under 120 MB and 45 seconds for smooth browser memory usage."
        onFiles={onFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {meta && (
        <div className="space-y-4">
          <video src={videoUrl} controls className="max-h-72 w-full rounded-xl bg-black" />
          <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono">
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Resolution: {meta.w}×{meta.h}</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Duration: {meta.dur.toFixed(1)}s</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Size: {formatBytes(meta.size)}</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Type: {meta.type}</div>
          </div>

          {(toolId === 'video-trimmer' || toolId === 'video-to-gif') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelClass}>Start (sec)</label><input type="number" step="0.5" min={0} max={meta.dur} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className={inputClass} /></div>
              <div><label className={labelClass}>End (sec)</label><input type="number" step="0.5" min={0.5} max={meta.dur} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className={inputClass} /></div>
            </div>
          )}
          {toolId === 'video-to-gif' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelClass}>GIF width (px)</label><input type="number" min={160} max={640} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className={inputClass} /></div>
              <div><label className={labelClass}>Frame rate ({gifFps} FPS)</label><input type="range" min={4} max={15} value={gifFps} onChange={(e) => setGifFps(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" /></div>
            </div>
          )}
          {(toolId === 'video-compressor' || toolId === 'video-resizer') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelClass}>Scale ({Math.round(scale * 100)}%)</label><input type="range" min={0.25} max={1} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" /></div>
              <div><label className={labelClass}>Video bitrate ({bitrateKbps} kbps)</label><input type="range" min={300} max={4000} step={100} value={bitrateKbps} onChange={(e) => setBitrateKbps(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" /></div>
            </div>
          )}
          {toolId === 'video-cropper' && (
            <div className="max-w-xs"><label className={labelClass}>Target crop aspect ratio</label><select value={cropRatio} onChange={(e) => setCropRatio(e.target.value as typeof cropRatio)} className={inputClass}><option value="1:1">1:1 Square</option><option value="16:9">16:9 Landscape</option><option value="9:16">9:16 Vertical</option></select></div>
          )}
          {toolId === 'video-speed-changer' && (
            <div className="max-w-xs"><label className={labelClass}>Playback speed</label><select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={inputClass}><option value={0.5}>0.5× (slow)</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option><option value={2}>2×</option></select></div>
          )}
          {toolId === 'video-rotator' && (
            <div className="max-w-xs"><label className={labelClass}>Rotation angle</label><select value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className={inputClass}><option value={90}>90° clockwise</option><option value={180}>180° flip</option><option value={270}>270° counter-clockwise</option></select></div>
          )}
          {toolId === 'video-frame-extractor' && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]"><label className={labelClass}>Timestamp ({frameTime.toFixed(1)}s / {meta.dur.toFixed(1)}s)</label><input type="range" min={0} max={meta.dur} step={0.1} value={frameTime} onChange={(e) => setFrameTime(Number(e.target.value))} className="w-full accent-vermilion" /></div>
              <button type="button" onClick={grabFrame} className={accentBtnClass}><Download className="h-4 w-4" /> Capture PNG frame</button>
            </div>
          )}

          {busy && <ProgressBar percent={progress} message={statusMsg} />}
          {!busy && statusMsg && <InlineAlert tone="success">{statusMsg}</InlineAlert>}

          {toolId !== 'video-metadata-viewer' && toolId !== 'video-frame-extractor' && (
            <button
              type="button"
              disabled={busy}
              onClick={toolId === 'video-to-audio' ? extractAudio : toolId === 'video-to-gif' ? exportGif : recordTransform}
              className={accentBtnClass}
            >
              <Download className="h-4 w-4" />
              {toolId === 'video-to-audio' ? 'Extract Audio (.wav)' : toolId === 'video-to-gif' ? 'Convert to Animated GIF' : 'Process & Export WebM'}
            </button>
          )}
          {frameUrl && <img src={frameUrl} alt="Extracted frame" className="max-h-60 rounded-lg border border-stone-line" />}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. AUDIO TOOLS (10) — Web Audio API & pure-TS WAV (zero LGPL lamejs)
// ---------------------------------------------------------------------------

export function AudioToolRouter({ toolId }: { toolId: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [bufs, setBufs] = useState<AudioBuffer[]>([]);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [gainPct, setGainPct] = useState(120);
  const [rate, setRate] = useState(1.25);
  const [silDb, setSilDb] = useState(-40);
  const [silMin, setSilMin] = useState(0.5);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (toolId === 'audio-recorder') {
    const startRec = async () => {
      setError('');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunksRef.current = [];
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        mr.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
          setRecUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recRef.current = mr;
        mr.start();
        setRecording(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Microphone access denied or unavailable.');
      }
    };
    const stopRec = () => {
      recRef.current?.stop();
      setRecording(false);
    };
    return (
      <div className={`${panelClass} space-y-5 text-center`}>
        <InlineAlert tone="info">Records directly inside your browser via MediaRecorder. No audio leaves your device.</InlineAlert>
        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        <div className="flex justify-center gap-3">
          {!recording ? (
            <button type="button" onClick={startRec} className={accentBtnClass}><Mic className="h-4 w-4" /> Start recording</button>
          ) : (
            <button type="button" onClick={stopRec} className={primaryBtnClass}><Square className="h-4 w-4" /> Stop recording</button>
          )}
        </div>
        {recUrl && (
          <div className="space-y-3">
            <audio src={recUrl} controls className="mx-auto w-full max-w-md" />
            <a href={recUrl} download="toolslibrary-recording.webm" className={primaryBtnClass}><Download className="h-4 w-4" /> Download recording</a>
          </div>
        )}
      </div>
    );
  }

  const onFiles = async (list: File[]) => {
    setError(''); setStatus('');
    try {
      const selected = toolId === 'audio-merger' ? list.slice(0, 6) : [list[0]];
      const decoded = await Promise.all(selected.map((f) => decodeAudioFile(f)));
      setFiles(selected);
      setBufs(decoded);
      setStartSec(0);
      setEndSec(Number(decoded[0].duration.toFixed(1)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not decode this audio/video file in your browser.');
    }
  };

  const mainBuf = bufs[0];
  const peaks = useMemo(() => (mainBuf ? getWaveformPeaks(mainBuf, 100) : []), [mainBuf]);
  const silences = useMemo(
    () => (mainBuf && toolId === 'audio-silence-detector' ? detectSilences(mainBuf, silDb, silMin) : []),
    [mainBuf, toolId, silDb, silMin]
  );

  const exportWav = async () => {
    if (!mainBuf) return;
    setError('');
    try {
      let out = mainBuf;
      if (toolId === 'audio-cutter') out = sliceAudioBuffer(mainBuf, startSec, endSec);
      else if (toolId === 'audio-merger' && bufs.length > 1) out = concatAudioBuffers(bufs);
      else if (toolId === 'audio-volume-changer') {
        const gain = gainPct / 100;
        const copy = new AudioBuffer({ length: mainBuf.length, numberOfChannels: mainBuf.numberOfChannels, sampleRate: mainBuf.sampleRate });
        for (let ch = 0; ch < mainBuf.numberOfChannels; ch++) {
          const src = mainBuf.getChannelData(ch);
          const dst = copy.getChannelData(ch);
          for (let i = 0; i < src.length; i++) dst[i] = Math.max(-1, Math.min(1, src[i] * gain));
        }
        out = copy;
      } else if (toolId === 'audio-speed-changer') {
        const newLen = Math.max(1, Math.floor(mainBuf.length / rate));
        const off = new OfflineAudioContext(mainBuf.numberOfChannels, newLen, mainBuf.sampleRate);
        const src = off.createBufferSource();
        src.buffer = mainBuf;
        src.playbackRate.value = rate;
        src.connect(off.destination);
        src.start(0);
        out = await off.startRendering();
      }
      const wav = encodeAudioBufferToWav(out);
      downloadBlob(wav, `${stripExtension(files[0].name)}-${toolId}.wav`);
      setStatus(`Exported lossless 16-bit PCM WAV (${formatBytes(wav.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio export failed.');
    }
  };

  const downloadWaveformSvg = () => {
    if (!peaks.length) return;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 200">${peaks
      .map((p, i) => {
        const h = Math.max(4, p * 180);
        return `<rect x="${i * 10 + 2}" y="${(200 - h) / 2}" width="6" height="${h}" rx="3" fill="#d95738"/>`;
      })
      .join('')}</svg>`;
    downloadText(svg, 'waveform.svg', 'image/svg+xml;charset=utf-8');
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <InlineAlert tone="info">
        Exports lossless 16-bit PCM WAV directly via Web Audio API. MP3 encoding via LGPL libraries (lamejs) is intentionally excluded to keep ToolsLibrary 100% permissive and zero-cost.
      </InlineAlert>
      <DropZone
        accept={toolId === 'audio-extractor' ? 'video/*,audio/*' : 'audio/*,video/*'}
        multiple={toolId === 'audio-merger'}
        label={toolId === 'audio-merger' ? 'Drop 2–6 audio files to merge' : 'Drop an audio (or video) file to decode locally'}
        hint="Supports MP3, WAV, OGG, M4A, WebM, FLAC (whatever your browser decodes)."
        onFiles={onFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {status && <InlineAlert tone="success">{status}</InlineAlert>}
      {mainBuf && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono">
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Duration: {mainBuf.duration.toFixed(2)}s</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Sample rate: {mainBuf.sampleRate} Hz</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">Channels: {mainBuf.numberOfChannels}</div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">File size: {formatBytes(files[0].size)}</div>
          </div>

          <svg viewBox="0 0 1000 120" className="h-24 w-full rounded-lg border border-stone-line bg-ivory/60 p-2 dark:border-night-line dark:bg-night-raised">
            {peaks.map((p, i) => {
              const h = Math.max(3, p * 100);
              return <rect key={i} x={i * 10 + 2} y={(120 - h) / 2} width={6} height={h} rx={2} fill="#d95738" />;
            })}
          </svg>

          {toolId === 'audio-cutter' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelClass}>Start (sec)</label><input type="number" step="0.1" value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className={inputClass} /></div>
              <div><label className={labelClass}>End (sec)</label><input type="number" step="0.1" value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className={inputClass} /></div>
            </div>
          )}
          {toolId === 'audio-volume-changer' && (
            <div className="max-w-sm"><label className={labelClass}>Gain ({gainPct}%)</label><input type="range" min={10} max={300} step={5} value={gainPct} onChange={(e) => setGainPct(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          )}
          {toolId === 'audio-speed-changer' && (
            <div className="max-w-sm"><label className={labelClass}>Speed ({rate}×)</label><input type="range" min={0.5} max={2.5} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          )}
          {toolId === 'audio-silence-detector' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className={labelClass}>Silence threshold ({silDb} dB)</label><input type="range" min={-60} max={-15} value={silDb} onChange={(e) => setSilDb(Number(e.target.value))} className="w-full accent-vermilion" /></div>
                <div><label className={labelClass}>Min duration ({silMin}s)</label><input type="number" step="0.1" value={silMin} onChange={(e) => setSilMin(Number(e.target.value))} className={inputClass} /></div>
              </div>
              <div className="rounded-lg border border-stone-line p-4 text-xs font-mono dark:border-night-line">
                {silences.length === 0 ? 'No silent intervals matched these thresholds.' : silences.map((s, i) => <div key={i}>{s.start.toFixed(2)}s → {s.end.toFixed(2)}s ({s.duration.toFixed(2)}s)</div>)}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {toolId === 'audio-waveform-generator' && (
              <button type="button" onClick={downloadWaveformSvg} className={accentBtnClass}><Download className="h-4 w-4" /> Download Waveform SVG</button>
            )}
            {!['audio-metadata-viewer', 'audio-waveform-generator', 'audio-silence-detector'].includes(toolId) && (
              <button type="button" onClick={exportWav} className={accentBtnClass}><Download className="h-4 w-4" /> Export WAV</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. SECURITY & PRIVACY TOOLS (8) — Web Crypto API & Canvas EXIF removal
// ---------------------------------------------------------------------------

export function SecurityToolRouter({ toolId }: { toolId: string }) {
  const [text, setText] = useState('');
  const [digest, setDigest] = useState('');
  const [algo, setAlgo] = useState<'SHA-256' | 'SHA-384' | 'SHA-512'>(
    toolId === 'sha384-hash-generator' ? 'SHA-384' : toolId === 'sha512-hash-generator' ? 'SHA-512' : 'SHA-256'
  );
  const [tokLen, setTokLen] = useState(32);
  const [tokFmt, setTokFmt] = useState<'hex' | 'base64url'>('hex');
  const [token, setToken] = useState('');
  const [minInt, setMinInt] = useState(1);
  const [maxInt, setMaxInt] = useState(1000000);
  const [secNum, setSecNum] = useState<number | null>(null);
  const [exifMsg, setExifMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!['sha256-hash-generator', 'sha384-hash-generator', 'sha512-hash-generator'].includes(toolId)) return;
    const selected = toolId === 'sha384-hash-generator' ? 'SHA-384' : toolId === 'sha512-hash-generator' ? 'SHA-512' : 'SHA-256';
    if (!text) { setDigest(''); return; }
    crypto.subtle.digest(selected, new TextEncoder().encode(text)).then((h) => setDigest(bufferToHex(h))).catch(() => setErr('Web Crypto requires HTTPS or localhost.'));
  }, [text, toolId]);

  if (toolId === 'password-strength-checker') {
    const len = text.length;
    let pool = 0;
    if (/[a-z]/.test(text)) pool += 26;
    if (/[A-Z]/.test(text)) pool += 26;
    if (/\d/.test(text)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(text)) pool += 32;
    const entropy = len > 0 && pool > 0 ? len * Math.log2(pool) : 0;
    const common = /(password|123456|qwerty|admin|letmein)/i.test(text);
    const label = !text ? 'Enter a password' : common ? 'Weak (common pattern)' : entropy < 45 ? 'Weak' : entropy < 65 ? 'Moderate' : entropy < 85 ? 'Strong' : 'Very strong';
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Entropy estimates are heuristic guides — never a formal guarantee against targeted attacks. Input never leaves memory.</InlineAlert>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a sample password to test locally..." className={`${inputClass} font-mono`} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Rating</p><p className="mt-1 font-display text-xl font-bold text-vermilion">{label}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Estimated entropy</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums">{entropy.toFixed(1)} bits</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Length</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums">{len}</p></div>
        </div>
      </div>
    );
  }

  if (toolId === 'file-hash-calculator') {
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Cryptographic hashing is ONE-WAY integrity verification — NOT encryption.</InlineAlert>
        <div className="max-w-xs"><label className={labelClass}>Algorithm</label><select value={algo} onChange={(e) => setAlgo(e.target.value as typeof algo)} className={inputClass}><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option></select></div>
        <DropZone
          accept="*/*"
          label="Drop any local file to compute checksum"
          hint="Hashed locally with crypto.subtle.digest() (max 150 MB)."
          onFiles={async (fs) => {
            setErr('');
            const ab = await fs[0].arrayBuffer();
            const h = await crypto.subtle.digest(algo, ab);
            setDigest(bufferToHex(h));
          }}
        />
        {digest && <div className="space-y-2 rounded-lg border border-stone-line bg-ivory p-4 dark:border-night-line dark:bg-night-raised"><p className="break-all font-mono text-xs">{digest}</p><CopyBtn text={digest} /></div>}
      </div>
    );
  }

  if (toolId === 'random-token-generator') {
    const gen = () => {
      const bytes = getCryptoBytes(Math.max(8, Math.min(128, tokLen)));
      if (tokFmt === 'hex') setToken(Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(''));
      else {
        const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        setToken(b64);
      }
    };
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Random bytes ({tokLen})</label><input type="range" min={8} max={64} value={tokLen} onChange={(e) => setTokLen(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" /></div>
          <div><label className={labelClass}>Encoding</label><select value={tokFmt} onChange={(e) => setTokFmt(e.target.value as typeof tokFmt)} className={inputClass}><option value="hex">Hexadecimal</option><option value="base64url">Base64URL</option></select></div>
        </div>
        <button type="button" onClick={gen} className={accentBtnClass}>Generate secure token</button>
        {token && <div className="space-y-2 rounded-lg border border-stone-line bg-ivory p-4 dark:border-night-line dark:bg-night-raised"><p className="break-all font-mono text-xs">{token}</p><CopyBtn text={token} /></div>}
      </div>
    );
  }

  if (toolId === 'secure-random-number') {
    const gen = () => {
      const lo = Math.ceil(Math.min(minInt, maxInt));
      const hi = Math.floor(Math.max(minInt, maxInt));
      const range = hi - lo + 1;
      const maxValid = Math.floor(0x100000000 / range) * range;
      while (true) {
        const buf = getCryptoBytes(4);
        const val = ((buf[0] << 24) | (buf[1] << 16) | (buf[2] << 8) | buf[3]) >>> 0;
        if (val < maxValid) { setSecNum(lo + (val % range)); break; }
      }
    };
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Minimum</label><input type="number" value={minInt} onChange={(e) => setMinInt(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Maximum</label><input type="number" value={maxInt} onChange={(e) => setMaxInt(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <button type="button" onClick={gen} className={accentBtnClass}>Draw CSPRNG integer</button>
        {secNum !== null && <p className="font-mono text-5xl font-bold tabular-nums text-vermilion">{secNum}</p>}
      </div>
    );
  }

  if (toolId === 'exif-remover') {
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Re-encodes the image via HTML5 Canvas, stripping GPS coordinates, camera serials, and EXIF/XMP metadata segments locally.</InlineAlert>
        <DropZone
          accept="image/jpeg,image/png,image/webp"
          label="Drop a photo to strip metadata"
          hint="JPG, PNG, or WebP up to 25 MB."
          onFiles={async (fs) => {
            const f = fs[0];
            const url = await readFileAsDataUrl(f);
            const img = await loadImageElement(url);
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            c.getContext('2d')?.drawImage(img, 0, 0);
            const mime = f.type === 'image/png' ? 'image/png' : 'image/jpeg';
            const { blob } = await canvasToBlobSafe(c, mime, 0.94);
            releaseCanvas(c);
            downloadBlob(blob, `${stripExtension(f.name)}-clean.${mime === 'image/png' ? 'png' : 'jpg'}`);
            setExifMsg(`Clean copy exported (${formatBytes(blob.size)}) with metadata stripped.`);
          }}
        />
        {exifMsg && <InlineAlert tone="success">{exifMsg}</InlineAlert>}
      </div>
    );
  }

  return (
    <div className={`${panelClass} space-y-4`}>
      <InlineAlert tone="info">One-way cryptographic hash (NOT encryption). Generated locally using window.crypto.subtle.digest().</InlineAlert>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste UTF-8 text to hash..." className={inputClass} />
      {err && <InlineAlert tone="error">{err}</InlineAlert>}
      {digest && <div className="space-y-2 rounded-lg border border-stone-line bg-ivory p-4 dark:border-night-line dark:bg-night-raised"><p className="break-all font-mono text-xs">{digest}</p><CopyBtn text={digest} /></div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. LOCAL DETERMINISTIC TEXT ANALYSIS (6 — honestly NOT LLMs or paid AI)
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set(['the','a','an','and','or','but','in','on','at','to','for','of','with','by','is','are','was','were','be','been','this','that','it','as','from','have','has','had','not','can','will','your','our','we','you','they']);
const POS_WORDS = new Set(['good','great','excellent','fast','free','clean','love','happy','helpful','reliable','best','secure','easy','clear','awesome','wonderful','strong','positive']);
const NEG_WORDS = new Set(['bad','slow','broken','error','fail','hard','difficult','hate','sad','poor','worst','unsafe','expensive','confusing','weak','negative','problem','issue']);
const TOPIC_RULES: Record<string, string[]> = {
  Technology: ['code', 'software', 'api', 'browser', 'server', 'data', 'web', 'algorithm', 'computer'],
  Business: ['revenue', 'profit', 'market', 'customer', 'sales', 'budget', 'invoice', 'company'],
  Education: ['study', 'student', 'exam', 'grade', 'university', 'learn', 'course', 'research'],
  Health: ['health', 'diet', 'exercise', 'sleep', 'medical', 'water', 'calories', 'heart'],
};

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = trimmed.match(/[aeiouy]{1,2}/g);
  return m ? Math.max(1, m.length) : 1;
}

export function LocalAnalysisToolRouter({ toolId }: { toolId: string }) {
  const [text, setText] = useState(
    'Open-source browser tools run reliably on your device without expensive servers or private uploads. Students and engineers love fast, clean, free software that keeps documents secure. Local processing eliminates waiting queues and protects sensitive work every day.'
  );
  const [sentCount, setSentCount] = useState(2);

  const analysis = useMemo(() => {
    const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
    const rawSentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    const freq = new Map<string, number>();
    words.filter((w) => w.length > 2 && !STOP_WORDS.has(w)).forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
    const keywords = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const syllables = words.reduce((s, w) => s + countSyllables(w), 0);
    const sCount = Math.max(1, rawSentences.length);
    const wCount = Math.max(1, words.length);
    const flesch = 206.835 - 1.015 * (wCount / sCount) - 84.6 * (syllables / wCount);
    const fkGrade = 0.39 * (wCount / sCount) + 11.8 * (syllables / wCount) - 15.59;
    const pos = words.filter((w) => POS_WORDS.has(w)).length;
    const neg = words.filter((w) => NEG_WORDS.has(w)).length;
    const topics = Object.entries(TOPIC_RULES)
      .map(([name, keys]) => ({ name, score: words.filter((w) => keys.includes(w)).length }))
      .sort((a, b) => b.score - a.score);
    const ranked = rawSentences
      .map((s, idx) => {
        const sw = s.toLowerCase().match(/[a-z']+/g) ?? [];
        const score = sw.reduce((sum, w) => sum + (freq.get(w) ?? 0), 0) / Math.max(1, sw.length);
        return { s, idx, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(1, Math.min(rawSentences.length, sentCount)))
      .sort((a, b) => a.idx - b.idx)
      .map((x) => x.s);
    const unique = new Set(words).size;
    return { words, rawSentences, keywords, flesch, fkGrade, pos, neg, topics, ranked, unique };
  }, [text, sentCount]);

  return (
    <div className={`${panelClass} space-y-5`}>
      <InlineAlert tone="info">
        <strong>Honest local analysis (NOT an LLM / NOT paid AI):</strong> Runs transparent deterministic word-frequency, readability, and lexicon rules inside your browser tab.
      </InlineAlert>
      <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />

      {toolId === 'local-text-summarizer' && (
        <div className="space-y-3">
          <div className="max-w-xs"><label className={labelClass}>Sentences to extract ({sentCount})</label><input type="range" min={1} max={Math.max(1, analysis.rawSentences.length)} value={sentCount} onChange={(e) => setSentCount(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          <div className="rounded-lg border border-stone-line bg-ivory p-4 text-sm leading-relaxed dark:border-night-line dark:bg-night-raised">{analysis.ranked.join(' ')}</div>
        </div>
      )}
      {toolId === 'local-text-classifier' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {analysis.topics.map((t) => (
            <div key={t.name} className="flex justify-between rounded-lg border border-stone-line p-3 text-sm dark:border-night-line"><span>{t.name}</span><span className="font-mono font-bold text-vermilion">{t.score} rule hits</span></div>
          ))}
        </div>
      )}
      {toolId === 'readability-analyzer' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Flesch Reading Ease</p><p className="mt-1 font-mono text-2xl font-bold text-vermilion">{analysis.flesch.toFixed(1)}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Flesch-Kincaid Grade</p><p className="mt-1 font-mono text-2xl font-bold">{Math.max(0, analysis.fkGrade).toFixed(1)}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Avg words / sentence</p><p className="mt-1 font-mono text-2xl font-bold">{(analysis.words.length / Math.max(1, analysis.rawSentences.length)).toFixed(1)}</p></div>
        </div>
      )}
      {toolId === 'sentiment-analyzer' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Positive hits</p><p className="mt-1 font-mono text-2xl font-bold text-olive">{analysis.pos}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Negative hits</p><p className="mt-1 font-mono text-2xl font-bold text-vermilion">{analysis.neg}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Lexicon polarity</p><p className="mt-1 font-display text-xl font-bold">{analysis.pos > analysis.neg ? 'Positive' : analysis.neg > analysis.pos ? 'Negative' : 'Neutral'}</p></div>
        </div>
      )}
      {(toolId === 'keyword-extractor' || toolId === 'text-statistics-analyzer') && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Total words</p><p className="font-mono text-xl font-bold">{analysis.words.length}</p></div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Unique words</p><p className="font-mono text-xl font-bold">{analysis.unique}</p></div>
            <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Lexical diversity</p><p className="font-mono text-xl font-bold text-vermilion">{analysis.words.length ? ((analysis.unique / analysis.words.length) * 100).toFixed(1) : 0}%</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {analysis.keywords.map(([k, n]) => (
              <span key={k} className="rounded border border-stone-line bg-ivory px-3 py-1 font-mono text-xs dark:border-night-line dark:bg-night-raised">{k} ({n})</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. OCR & SCANNING TOOLS (8) — Tesseract.js (Apache-2.0) + Canvas
// ---------------------------------------------------------------------------

export function OcrToolRouter({ toolId }: { toolId: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [lang, setLang] = useState('eng');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');
  const [angle, setAngle] = useState(0);
  const [thresh, setThresh] = useState(145);
  const [previewUrl, setPreviewUrl] = useState('');

  const handleFile = async (fs: File[]) => {
    const f = fs[0];
    setFile(f);
    setText('');
    setErr('');
    if (!f.type.includes('pdf')) {
      setPreviewUrl(await readFileAsDataUrl(f));
    } else {
      setPreviewUrl('');
    }
  };

  const applyImageCleanAndDownload = async (mode: 'deskew' | 'threshold') => {
    if (!previewUrl || !file) return;
    const img = await loadImageElement(previewUrl);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    if (mode === 'deskew') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    } else {
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < id.data.length; i += 4) {
        const g = 0.299 * id.data[i] + 0.587 * id.data[i + 1] + 0.114 * id.data[i + 2];
        const v = g >= thresh ? 255 : 0;
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      }
      ctx.putImageData(id, 0, 0);
    }
    const { blob } = await canvasToBlobSafe(c, 'image/png');
    releaseCanvas(c);
    downloadBlob(blob, `${stripExtension(file.name)}-${mode}.png`);
  };

  const runOcr = async () => {
    if (!file) return;
    setBusy(true); setErr(''); setPct(5); setStatus('Initializing local Tesseract.js worker...');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker(lang, 1, {
        logger: (m) => {
          if (typeof m.progress === 'number') {
            setPct(Math.round(m.progress * 100));
            setStatus(m.status || 'Recognizing text...');
          }
        },
      });
      if (toolId === 'ocr-pdf-pages' && file.type.includes('pdf')) {
        const ab = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: ab }).promise;
        const maxPages = Math.min(pdf.numPages, 5);
        const parts: string[] = [];
        for (let p = 1; p <= maxPages; p++) {
          const page = await pdf.getPage(p);
          const vp = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp, canvas }).promise;
          const res = await worker.recognize(canvas);
          parts.push(`--- Page ${p} ---\n${res.data.text}`);
          releaseCanvas(canvas);
        }
        pdf.cleanup();
        setText(parts.join('\n\n'));
      } else {
        let source: File | HTMLCanvasElement = file;
        if (toolId === 'scanned-image-ocr' && previewUrl) {
          const img = await loadImageElement(previewUrl);
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d')!;
          ctx.filter = 'grayscale(100%) contrast(150%)';
          ctx.drawImage(img, 0, 0);
          source = c;
        }
        const res = await worker.recognize(source);
        setText(res.data.text);
      }
      await worker.terminate();
      setPct(100); setStatus('OCR completed locally.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'OCR failed. Language pack downloads require internet access the first time.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <InlineAlert tone="info">
        Images and PDFs are <strong>never uploaded</strong> — Tesseract.js (Apache-2.0) runs inside a local Web Worker. Clicking &ldquo;Run OCR&rdquo; downloads the selected open-source <code>.traineddata</code> pack (~2–15 MB) on demand.
      </InlineAlert>
      <DropZone
        accept={toolId === 'ocr-pdf-pages' ? 'application/pdf,.pdf' : toolId === 'ocr-png' ? 'image/png' : toolId === 'ocr-jpg' ? 'image/jpeg' : 'image/*,application/pdf'}
        label={toolId === 'ocr-pdf-pages' ? 'Drop a scanned PDF (up to 5 pages per run)' : 'Drop an image or scan'}
        hint="Processed inside your browser tab."
        onFiles={handleFile}
      />
      {err && <InlineAlert tone="error">{err}</InlineAlert>}

      {toolId === 'document-deskew' && previewUrl && (
        <div className="space-y-4">
          <div className="max-w-md"><label className={labelClass}>Rotation angle ({angle}°)</label><input type="range" min={-15} max={15} step={0.5} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          <div className="overflow-hidden rounded-xl border border-stone-line bg-stone-soft/40 p-6 flex justify-center"><img src={previewUrl} alt="Deskew preview" className="max-h-72 transition-transform" style={{ transform: `rotate(${angle}deg)` }} /></div>
          <button type="button" onClick={() => applyImageCleanAndDownload('deskew')} className={accentBtnClass}><Download className="h-4 w-4" /> Download straightened PNG</button>
        </div>
      )}

      {toolId === 'image-threshold-ocr' && previewUrl && (
        <div className="space-y-4">
          <div className="max-w-md"><label className={labelClass}>Black/white threshold ({thresh})</label><input type="range" min={50} max={220} value={thresh} onChange={(e) => setThresh(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          <img src={previewUrl} alt="Scan preview" className="max-h-64 rounded-lg border border-stone-line" />
          <button type="button" onClick={() => applyImageCleanAndDownload('threshold')} className={accentBtnClass}><Download className="h-4 w-4" /> Download high-contrast PNG</button>
        </div>
      )}

      {toolId !== 'document-deskew' && toolId !== 'image-threshold-ocr' && file && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-52">
              <label className={labelClass}>Language pack</label>
              <select value={lang} onChange={(e) => setLang(e.target.value)} className={inputClass}>
                <option value="eng">English (eng)</option>
                <option value="ara">Arabic (ara)</option>
                <option value="fra">French (fra)</option>
                <option value="spa">Spanish (spa)</option>
                <option value="deu">German (deu)</option>
                <option value="por">Portuguese (por)</option>
              </select>
            </div>
            <button type="button" onClick={runOcr} disabled={busy} className={accentBtnClass}>Run OCR locally</button>
          </div>
          {busy && <ProgressBar percent={pct} message={status} />}
          {text && (
            <div className="space-y-3">
              <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} font-mono text-xs`} />
              <div className="flex flex-wrap gap-2">
                <CopyBtn text={text} label="Copy extracted text" />
                <button type="button" onClick={() => downloadText(text, `${stripExtension(file.name)}-ocr.txt`)} className={primaryBtnClass}><Download className="h-4 w-4" /> Download .txt</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
