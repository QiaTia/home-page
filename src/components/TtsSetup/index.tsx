import classNames from 'classnames';
import { useEffect, useState } from 'preact/hooks';
import notify from '@/utils/notify';
import { useI18n } from '@/i18n';
import type { MessageKey } from '@/i18n/types';
import {
  getLocalVoices,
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

const MODES: Array<{ value: TtsMode; labelKey: MessageKey; descKey: MessageKey }> = [
  { value: 'native', labelKey: 'tts.mode.native', descKey: 'tts.mode.nativeDesc' },
  { value: 'api', labelKey: 'tts.mode.api', descKey: 'tts.mode.apiDesc' },
  { value: 'local', labelKey: 'tts.mode.local', descKey: 'tts.mode.localDesc' },
];

/** 朗读设置弹窗：合成方式 + 发音人 + 试听 */
export function TtsDialog({ open, onClose, requireChoice }: DialogProps) {
  const { t } = useI18n();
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
    const localVoices = getLocalVoices();
    const list = mode === 'api' ? apiVoices : mode === 'native' ? nativeVoices : localVoices;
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

  const options = mode === 'api' ? apiVoices : mode === 'native' ? nativeVoices : getLocalVoices();

  async function preview() {
    if (previewing) return;
    setPreviewing(true);
    try {
      await previewTts('Hello', mode, voice);
    } catch {
      notify.error(t('tts.previewFail'));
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
          <h3 id="tts-title">{requireChoice ? t('tts.titleChoose') : t('tts.title')}</h3>
          {!requireChoice && (
            <button class="tts-close" type="button" aria-label={t('tts.close')} onClick={onClose}>
              ×
            </button>
          )}
        </header>
        <p class="tts-desc">
          {requireChoice
            ? t('tts.descChoose')
            : t('tts.desc')}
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
                <strong>{t(item.labelKey)}</strong>
                <span>{disabled ? t('tts.noNative') : t(item.descKey)}</span>
              </button>
            );
          })}
        </div>

        <div class="tts-voices">
          {mode === 'api' && loadingApi ? (
            <p class="tts-empty">{t('tts.loadingVoices')}</p>
          ) : options.length === 0 ? (
            <p class="tts-empty">{t('tts.noVoices')}</p>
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
          <p class="tts-tip">{t('tts.offlineTip')}</p>
        )}

        <footer class="tts-foot">
          <button class="tts-btn ghost" type="button" disabled={previewing} onClick={preview}>
            {previewing ? t('tts.playing') : t('tts.preview')}
          </button>
          <button class="tts-btn" type="button" onClick={save}>
            {t('tts.save')}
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
