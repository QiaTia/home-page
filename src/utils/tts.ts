import notify from './notify';
import type { SanoTtsInstance } from 'sanotts-web';

/** 朗读方式：系统内置 / 服务端接口 / 浏览器本地离线引擎 */
export type TtsMode = 'native' | 'api' | 'local';

export interface VoiceOption {
  id: string;
  name: string;
  hint?: string;
}

/** 已部署的 Node.js 版 TTS 服务（构建期可用 VITE_TTS_API_BASE 覆盖） */
const API_BASE = (import.meta.env.VITE_TTS_API_BASE || 'https://37mtjgmjr6aom913hhd.traesite.cn').replace(/\/+$/, '');
/** 接口取不到发音人时留空，由服务端优先选择 en-US 音色 */
const FALLBACK_VOICE = import.meta.env.VITE_TTS_FALLBACK_VOICE || '';
const MODE_KEY = 'tia-tts-mode';
const VOICE_KEYS: Record<TtsMode, string> = {
  native: 'tia-tts-native-voice',
  api: 'tia-tts-voice',
  local: 'tia-tts-local-voice',
};
const MAX_CACHE = 120;

/** SanoTTS 运行时与英文语音，托管在站点 public/sanotts 下 */
const SANO_BASE = `${import.meta.env.BASE_URL}sanotts/`;
const SANO_VOICE = 'heartnano';

/** 离线引擎内置的英文音色（SanoTTS，仅保留英文轻量语音） */
export const LOCAL_VOICES: VoiceOption[] = [
  { id: SANO_VOICE, name: 'SanoTTS · 美音（轻量）' },
];

function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式下写入失败时忽略
  }
}

export function getTtsMode(): TtsMode | null {
  const value = readStorage(MODE_KEY);
  return value === 'native' || value === 'api' || value === 'local' ? value : null;
}

export function setTtsMode(mode: TtsMode) {
  writeStorage(MODE_KEY, mode);
}

/** 读取某种朗读方式下用户选择的音色 */
export function getSavedVoice(mode: TtsMode) {
  return readStorage(VOICE_KEYS[mode]) || '';
}

export function saveVoice(mode: TtsMode, id: string) {
  if (id) writeStorage(VOICE_KEYS[mode], id);
}

/** 浏览器是否存在可用的英文语音（部分浏览器没有内置语音引擎） */
export function hasNativeVoice(timeout = 1500): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve(false);
  const synth = window.speechSynthesis;
  const ready = () => synth.getVoices().some((voice) => /^en/i.test(voice.lang || ''));
  if (ready()) return Promise.resolve(true);
  return new Promise((resolve) => {
    let done = false;
    const finish = (value: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      synth.removeEventListener('voiceschanged', onChange);
      resolve(value);
    };
    const onChange = () => finish(ready());
    const timer = window.setTimeout(() => finish(ready()), timeout);
    synth.addEventListener('voiceschanged', onChange);
    // 某些浏览器只有主动调用一次 getVoices 才会触发 voiceschanged
    synth.getVoices();
  });
}

/** 进入页面时确定朗读方式；返回 null 表示浏览器不支持，需要用户选择 */
export async function ensureTtsMode(): Promise<TtsMode | null> {
  const saved = getTtsMode();
  if (saved) return saved;
  if (await hasNativeVoice()) {
    setTtsMode('native');
    return 'native';
  }
  return null;
}

/** 系统语音的英文音色列表 */
export function getNativeVoices(): VoiceOption[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((voice) => /^en/i.test(voice.lang || ''))
    .map((voice) => ({ id: voice.voiceURI, name: voice.name, hint: voice.lang }));
}

/** 接口发音人优先级：美式 > 女声 */
function voiceScore(voice: { lang?: string; sex?: number }) {
  return (/^en-US$/i.test(voice.lang || '') ? 2 : 0) + (Number(voice.sex) === 0 ? 1 : 0);
}

let apiVoicePromise: Promise<VoiceOption[]> | null = null;

/** 拉取接口的英文发音人列表（失败返回空数组，不影响页面） */
export function getApiVoices(): Promise<VoiceOption[]> {
  if (apiVoicePromise) return apiVoicePromise;
  apiVoicePromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${API_BASE}/tia/getVoiceList`, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const json = (await response.json()) as {
        data?: Array<{ id?: number | string; lang?: string; name?: string; extra?: string; sex?: number }>;
      };
      return (Array.isArray(json?.data) ? json.data : [])
        .filter((voice) => /^en/i.test(voice.lang || ''))
        .sort((a, b) => voiceScore(b) - voiceScore(a))
        .map((voice) => ({
          id: String(voice.id),
          name: voice.name || String(voice.id),
          hint: [voice.lang, voice.extra].filter(Boolean).join(' · '),
        }));
    } catch {
      return [];
    } finally {
      window.clearTimeout(timer);
    }
  })().then((list) => {
    // 空结果不长期缓存，下次打开弹窗时会重新请求
    if (!list.length) apiVoicePromise = null;
    return list;
  });
  apiVoicePromise.catch(() => {
    apiVoicePromise = null;
  });
  return apiVoicePromise;
}

async function resolveApiVoice(): Promise<string> {
  const saved = getSavedVoice('api');
  if (saved) return saved;
  const list = await getApiVoices();
  const id = list[0]?.id || FALLBACK_VOICE;
  if (list[0]) saveVoice('api', id);
  return id;
}

let activeAudio: HTMLAudioElement | null = null;
let settleAudio: (() => void) | null = null;
let settleNative: (() => void) | null = null;

/** 停止上一段音频，并结束它对应的 Promise，避免调用方一直等待 */
function stopAudio() {
  if (activeAudio) {
    try {
      activeAudio.pause();
    } catch {
      // 忽略暂停失败
    }
    activeAudio = null;
  }
  const settle = settleAudio;
  settleAudio = null;
  settle?.();
}

/** 停止浏览器内置语音，并结束它对应的 Promise */
function stopNative() {
  const settle = settleNative;
  settleNative = null;
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // 忽略取消失败
  }
  settle?.();
}

/** 新朗读开始前结束上一段播放，避免重叠与悬挂 Promise */
function stopAll() {
  stopAudio();
  stopNative();
}

function playUrl(url: string): Promise<void> {
  stopAll();
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    activeAudio = audio;
    settleAudio = resolve;
    const finish = (callback: () => void) => () => {
      if (activeAudio === audio) {
        activeAudio = null;
        settleAudio = null;
      }
      callback();
    };
    audio.onended = finish(resolve);
    audio.onerror = finish(() => reject(new Error('音频播放失败')));
    const playing = audio.play();
    if (playing && typeof playing.catch === 'function') {
      playing.catch(finish(() => reject(new Error('音频播放失败'))));
    }
  });
}

function remember(cache: Map<string, string>, key: string, url: string) {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {
      const stale = cache.get(oldest);
      cache.delete(oldest);
      if (stale) URL.revokeObjectURL(stale);
    }
  }
  cache.set(key, url);
}

const apiCache = new Map<string, string>();

async function speakApi(text: string, voiceId?: string): Promise<void> {
  const voice = voiceId || (await resolveApiVoice());
  const key = `${voice}|${text}`;
  let url = apiCache.get(key);
  if (!url) {
    const response = await fetch(
      `${API_BASE}/tia/tts?tex=${encodeURIComponent(text)}&per=${encodeURIComponent(voice)}`
    );
    if (!response.ok) throw new Error('在线语音请求失败');
    const type = response.headers.get('content-type') || '';
    if (!type.includes('audio')) throw new Error('在线语音返回异常');
    url = URL.createObjectURL(await response.blob());
    remember(apiCache, key, url);
  }
  return playUrl(url);
}

let sanoTask: Promise<SanoTtsInstance> | null = null;
const localCache = new Map<string, string>();
let localQueue: Promise<unknown> = Promise.resolve();

/** 懒加载 SanoTTS 运行时（wasm 从站点自身加载） */
function loadSano(): Promise<SanoTtsInstance> {
  if (!sanoTask) {
    sanoTask = import('sanotts-web').then(({ SanoTTS }) => SanoTTS.load({ assetBase: SANO_BASE }));
    sanoTask.catch(() => {
      sanoTask = null;
    });
  }
  return sanoTask;
}

/** 预下载离线语音引擎与英文语音（用户选择“本地语音”时调用） */
export async function warmupLocalTts(): Promise<void> {
  const tts = await loadSano();
  await tts.loadVoice(SANO_VOICE, { voiceBase: SANO_BASE });
}

/** Float32 PCM 转 16-bit WAV，复用现有 <audio> 播放与缓存逻辑 */
function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i += 1, offset += 2) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return buffer;
}

async function synthesizeLocal(text: string, voice: string): Promise<string> {
  const tts = await loadSano();
  const result = await tts.synthesize(text, { voice, voiceBase: SANO_BASE });
  const wav = encodeWav(result.samples, result.sampleRate);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

async function speakLocal(text: string, variant?: string): Promise<void> {
  const voice = variant || getSavedVoice('local') || SANO_VOICE;
  const key = `${voice}|${text}`;
  const cached = localCache.get(key);
  if (cached) return playUrl(cached);
  if (!sanoTask) notify.info('正在加载离线语音（约 1MB），请稍候…', '离线语音', 4000);
  // 多个请求同时合成会重复占用内存，这里串行执行
  const task = localQueue.then(() => synthesizeLocal(text, voice));
  localQueue = task.catch(() => {});
  const url = await task;
  remember(localCache, key, url);
  return playUrl(url);
}

function speakNative(text: string, lang: string, voiceUri?: string): Promise<void> {
  if (!('speechSynthesis' in window)) return Promise.reject(new Error('浏览器不支持语音合成'));
  const synth = window.speechSynthesis;
  stopAll();
  return new Promise((resolve, reject) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 1.25;
    const voices = synth.getVoices().filter((voice) => /^en/i.test(voice.lang || ''));
    const picked =
      (voiceUri && voices.find((voice) => voice.voiceURI === voiceUri)) ||
      voices.find((voice) => voice.lang.toLowerCase() === lang.toLowerCase()) ||
      voices[0];
    if (picked) {
      utter.voice = picked;
      utter.lang = picked.lang;
    }
    settleNative = resolve;
    const finish = (callback: () => void) => () => {
      if (settleNative === resolve) settleNative = null;
      callback();
    };
    utter.onend = finish(resolve);
    utter.onerror = finish(() => reject(new Error('内置语音播放失败')));
    synth.speak(utter);
  });
}

/** 统一朗读入口：使用已保存的朗读方式与音色，失败时自动回退到接口音频 */
export async function speak(text: string, lang = 'en-US'): Promise<void> {
  const content = String(text ?? '').trim();
  if (!content) return;
  const mode = getTtsMode() ?? (await ensureTtsMode()) ?? 'api';
  if (mode === 'native') {
    try {
      return await speakNative(content, lang, getSavedVoice('native'));
    } catch {
      // 内置语音不可用时回退到在线语音
    }
  }
  if (mode === 'local') {
    try {
      return await speakLocal(content);
    } catch {
      // 离线引擎异常时回退到在线语音
    }
  }
  return speakApi(content);
}

/** 试听：不写入设置，按传入的方式与音色朗读 */
export async function previewTts(text: string, mode: TtsMode, voiceId: string): Promise<void> {
  if (mode === 'native') return speakNative(text, 'en-US', voiceId);
  if (mode === 'local') return speakLocal(text, voiceId);
  return speakApi(text, voiceId);
}
