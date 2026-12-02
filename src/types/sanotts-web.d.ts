declare module 'sanotts-web' {
  export interface SanoTtsResult {
    samples: Float32Array;
    sampleRate: number;
    phonemeCount: number;
    elapsedMs: number;
  }

  export interface SanoTtsSynthesizeOptions {
    voice?: string;
    voiceBase?: string;
    lengthScale?: number;
    maxSeconds?: number;
  }

  export interface SanoTtsInstance {
    synthesize(text: string, options?: SanoTtsSynthesizeOptions): Promise<SanoTtsResult>;
    loadVoice(key: string, options?: { voiceBase?: string }): Promise<unknown>;
  }

  export interface SanoTtsVoice {
    key: string;
    label?: string;
    language?: string;
    flag?: string;
  }

  export const SanoTTS: {
    load(options?: { assetBase?: string }): Promise<SanoTtsInstance>;
  };

  export function playAudio(result: SanoTtsResult, options?: { audioContext?: AudioContext }): void;
  export const KNOWN_VOICES: SanoTtsVoice[];
  export const DEFAULT_ASSET_BASE: string;
}
