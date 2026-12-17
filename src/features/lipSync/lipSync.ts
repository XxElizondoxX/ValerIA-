import { LipSyncAnalyzeResult } from "./lipSyncAnalyzeResult";

const TIME_DOMAIN_DATA_LENGTH = 2048;

export class LipSync {
  public readonly audio: AudioContext;
  public readonly analyser: AnalyserNode;
  public readonly timeDomainData: Float32Array;
  private playing = false;

  public constructor(audio: AudioContext) {
    this.audio = audio;

    this.analyser = audio.createAnalyser();
    this.timeDomainData = new Float32Array(TIME_DOMAIN_DATA_LENGTH);
  }

  public update(): LipSyncAnalyzeResult {
    if (!this.playing) return { volume: 0 };
    this.analyser.getFloatTimeDomainData(this.timeDomainData);

    let volume = 0.0;
    for (let i = 0; i < TIME_DOMAIN_DATA_LENGTH; i++) {
      volume = Math.max(volume, Math.abs(this.timeDomainData[i]));
    }

    // cook
    // cook
volume = 1 / (1 + Math.exp(-45 * volume + 5));
if (volume < 0.1) volume = 0;
volume *= 0.60;

    return {
      volume,
    };
  }

  public async playFromArrayBuffer(buffer: ArrayBuffer, onEnded?: () => void) {
    if (this.audio.state === "suspended") await this.audio.resume();
    const audioBuffer = await this.audio.decodeAudioData(buffer);
    const bufferSource = this.audio.createBufferSource();
    bufferSource.buffer = audioBuffer;
    bufferSource.connect(this.audio.destination);
    bufferSource.connect(this.analyser);
    this.playing = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        bufferSource.addEventListener("ended", () => resolve(), { once: true });
        timer = setTimeout(() => reject(new Error("Audio playback timeout")), audioBuffer.duration * 1000 + 5000);
        bufferSource.start();
      });
      onEnded?.();
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      this.playing = false;
      try { bufferSource.stop(); } catch { /* already ended */ }
      bufferSource.disconnect();
    }
  }

  public async playFromURL(url: string, onEnded?: () => void) {
    const res = await fetch(url);
    const buffer = await res.arrayBuffer();
    await this.playFromArrayBuffer(buffer, onEnded);
  }
}
