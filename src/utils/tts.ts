import notify from './notify';
import espeakWasmUrl from 'espeak-ng/dist/espeak-ng.wasm?url';

/** 朗读方式：系统内置 / 服务端接口 / 浏览器本地离线引擎 */
export type TtsMode = 'native' | 'api' | 'local';

/** 已部署的 Node.js 版 TTS 服务 */
const API_BASE = 'https://37mtjgmjr6aom913hhd.traesite.cn';
/** 接口取不到发音人时的兜底：en-US-SaraNeural */
const FALLBACK_VOICE = '14';
const MODE_KEY = 'tia-tts-mode';
const VOICE_KEY = 'tia-tts-voice';
const MAX_CACHE = 120;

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

let voicePromise: Promise<string> | null = null;

/** 从接口发音人列表中挑选 en-US 女声，失败时使用兜底 id */
function resolveApiVoice(): Promise<string> {
  if (voicePromise) return voicePromise;
  voicePromise = (async () => {
    const cached = readStorage(VOICE_KEY);
    if (cached) return cached;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${API_BASE}/tia/getVoiceList`, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const json = (await response.json()) as {
        data?: Array<{ id?: number | string; lang?: string; sex?: number }>;
      };
      const list = Array.isArray(json?.data) ? json.data : [];
      const voice =
        list.find((item) => /^en-US$/i.test(item.lang || '') && Number(item.sex) === 0) ||
        list.find((item) => /^en-US$/i.test(item.lang || '')) ||
        list.find((item) => /^en/i.test(item.lang || ''));
      const id = voice?.id != null ? String(voice.id) : FALLBACK_VOICE;
      if (voice) writeStorage(VOICE_KEY, id);
      return id;
    } catch {
      return FALLBACK_VOICE;
    } finally {
      window.clearTimeout(timer);
    }
  })();
  return voicePromise;
}

let activeAudio: HTMLAudioElement | null = null;

/** 停止上一段音频，避免连续朗读时叠音 */
function stopAudio() {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
  } catch {
    // 忽略暂停失败
  }
  activeAudio = null;
}

function playUrl(url: string): Promise<void> {
  stopAudio();
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      reject(new Error('音频播放失败'));
    };
    const playing = audio.play();
    if (playing && typeof playing.catch === 'function') playing.catch(reject);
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

async function speakApi(text: string): Promise<void> {
  const voice = await resolveApiVoice();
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

let wasmTask: Promise<ArrayBuffer> | null = null;
const localCache = new Map<string, string>();
let localQueue: Promise<unknown> = Promise.resolve();

function loadWasm() {
  if (!wasmTask) {
    wasmTask = fetch(espeakWasmUrl).then((response) => {
      if (!response.ok) throw new Error('离线语音包下载失败');
      return response.arrayBuffer();
    });
    wasmTask.catch(() => {
      wasmTask = null;
    });
  }
  return wasmTask;
}

/** 预下载离线语音引擎（用户选择“本地语音”时调用） */
export async function warmupLocalTts(): Promise<void> {
  await Promise.all([loadWasm(), import('espeak-ng')]);
}

async function synthesizeLocal(text: string): Promise<string> {
  const [{ default: ESpeakNg }, wasmBinary] = await Promise.all([import('espeak-ng'), loadWasm()]);
  const module = await ESpeakNg({
    arguments: ['-v', 'en-us', '-s', '150', '-w', '/out.wav', text],
    wasmBinary,
    locateFile: () => espeakWasmUrl,
    print: () => {},
    printErr: () => {},
  });
  const wav = module.FS.readFile('/out.wav');
  // 复制一份，避免 Blob 持有 wasm 堆内存
  return URL.createObjectURL(new Blob([new Uint8Array(wav)], { type: 'audio/wav' }));
}

async function speakLocal(text: string): Promise<void> {
  const cached = localCache.get(text);
  if (cached) return playUrl(cached);
  if (!wasmTask) notify.info('正在下载离线语音包（约 18MB），请稍候…', '离线语音', 4000);
  // 多个请求同时合成会重复占用内存，这里串行执行
  const task = localQueue.then(() => synthesizeLocal(text));
  localQueue = task.catch(() => {});
  const url = await task;
  remember(localCache, text, url);
  return playUrl(url);
}

function speakNative(text: string, lang: string): Promise<void> {
  if (!('speechSynthesis' in window)) return Promise.reject(new Error('浏览器不支持语音合成'));
  const synth = window.speechSynthesis;
  return new Promise((resolve, reject) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 1.25;
    const voices = synth.getVoices().filter((voice) => voice.lang.toLowerCase() === lang.toLowerCase());
    if (voices.length) utter.voice = voices[0];
    utter.onend = () => resolve();
    utter.onerror = (event) => reject(event);
    synth.cancel();
    synth.speak(utter);
  });
}

/** 统一朗读入口：优先使用已选方式，失败时自动回退到接口音频 */
export async function speak(text: string, lang = 'en-US'): Promise<void> {
  const content = String(text ?? '').trim();
  if (!content) return;
  const mode = getTtsMode() ?? (await ensureTtsMode()) ?? 'api';
  if (mode === 'native') {
    try {
      return await speakNative(content, lang);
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
