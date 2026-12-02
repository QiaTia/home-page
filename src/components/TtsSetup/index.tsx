import classNames from 'classnames';
import { useEffect, useState } from 'preact/hooks';
import notify from '@/utils/notify';
import {
  LOCAL_VOICES,
  ensureTtsMode,
  getApiVoices,
  getNativeVoices,
  getSavedVoice,
  getTtsMode,
  previewTts,
  saveVoice,
  setTtsMode,
  type TtsMode,
  type VoiceOption,
} from '@/utils/tts';
import './index.less';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** 首次进入且浏览器不支持内置语音时，必须选择一个方式 */
  requireChoice?: boolean;
}

const MODES: Array<{ value: TtsMode; label: string; desc: string }> = [
  { value: 'native', label: '系统语音', desc: '浏览器内置，离线可用' },
  { value: 'api', label: '在线语音', desc: '音质更好，需要联网' },
  { value: 'local', label: '离线语音', desc: '首次约 1.2MB，之后离线' },
];

/** 朗读设置弹窗：合成方式 + 发音人 + 试听 */
export function TtsDialog({ open, onClose, requireChoice }: DialogProps) {
  const [mode, setMode] = useState<TtsMode>('api');
  const [voice, setVoice] = useState('');
  const [apiVoices, setApiVoices] = useState<VoiceOption[]>([]);
  const [nativeVoices, setNativeVoices] = useState<VoiceOption[]>([]);
  const [loadingApi, setLoadingApi] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(getTtsMode() ?? (getNativeVoices().length ? 'native' : 'api'));
    const syncNative = () => setNativeVoices(getNativeVoices());
    syncNative();
    if ('speechSynthesis' in window) window.speechSynthesis.addEventListener('voiceschanged', syncNative);
    let alive = true;
    setLoadingApi(true);
    getApiVoices().then((list) => {
      if (!alive) return;
      setApiVoices(list);
      setLoadingApi(false);
    });
    return () => {
      alive = false;
      if ('speechSynthesis' in window) window.speechSynthesis.removeEventListener('voiceschanged', syncNative);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = mode === 'api' ? apiVoices : mode === 'native' ? nativeVoices : LOCAL_VOICES;
    if (!list.length) {
      setVoice('');
      return;
    }
    const saved = getSavedVoice(mode);
    setVoice((current) =>
      list.some((item) => item.id === current)
        ? current
        : saved && list.some((item) => item.id === saved)
          ? saved
          : list[0].id
    );
  }, [open, mode, apiVoices, nativeVoices]);

  if (!open) return null;

  const options = mode === 'api' ? apiVoices : mode === 'native' ? nativeVoices : LOCAL_VOICES;

  async function preview() {
    if (previewing) return;
    setPreviewing(true);
    try {
      await previewTts('Hello', mode, voice);
    } catch {
      notify.error('试听失败，请检查网络或稍后重试');
    } finally {
      setPreviewing(false);
    }
  }

  function save() {
    setTtsMode(mode);
    if (voice) saveVoice(mode, voice);
    onClose();
  }

  return (
    <div class="tts-mask" onClick={requireChoice ? undefined : onClose}>
      <div
        class="tts-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tts-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header class="tts-head">
          <h3 id="tts-title">{requireChoice ? '选择朗读方式' : '朗读设置'}</h3>
          {!requireChoice && (
            <button class="tts-close" type="button" aria-label="关闭" onClick={onClose}>
              ×
            </button>
          )}
        </header>
        <p class="tts-desc">
          {requireChoice
            ? '当前浏览器未提供可用的英文语音合成，请选择一种朗读方式：'
            : '选择合成方式与发音人，保存后立即生效。'}
        </p>

        <div class="tts-modes">
          {MODES.map((item) => {
            const disabled = item.value === 'native' && nativeVoices.length === 0;
            return (
              <button
                key={item.value}
                type="button"
                class={classNames('tts-mode', mode === item.value && 'active')}
                disabled={disabled}
                onClick={() => setMode(item.value)}
              >
                <strong>{item.label}</strong>
                <span>{disabled ? '当前浏览器没有可用英文语音' : item.desc}</span>
              </button>
            );
          })}
        </div>

        <div class="tts-voices">
          {mode === 'api' && loadingApi ? (
            <p class="tts-empty">发音人加载中…</p>
          ) : options.length === 0 ? (
            <p class="tts-empty">暂无可用发音人</p>
          ) : (
            options.map((item) => (
              <button
                key={item.id}
                type="button"
                class={classNames('tts-voice', voice === item.id && 'active')}
                aria-pressed={voice === item.id}
                onClick={() => setVoice(item.id)}
              >
                <strong>{item.name}</strong>
                {item.hint && <span>{item.hint}</span>}
              </button>
            ))
          )}
        </div>

        {mode === 'local' && (
          <p class="tts-tip">首次使用离线语音需加载约 1.2MB 语音包，之后断网也能朗读。</p>
        )}

        <footer class="tts-foot">
          <button class="tts-btn ghost" type="button" disabled={previewing} onClick={preview}>
            {previewing ? '播放中…' : '试听'}
          </button>
          <button class="tts-btn" type="button" onClick={save}>
            保存
          </button>
        </footer>
      </div>
    </div>
  );
}

/** 首次进入打字页：浏览器没有可用语音时自动弹出选择 */
export default function TtsSetup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    ensureTtsMode().then((mode) => {
      if (alive && mode === null) setOpen(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <TtsDialog open={open} requireChoice onClose={() => setOpen(false)} />;
}
