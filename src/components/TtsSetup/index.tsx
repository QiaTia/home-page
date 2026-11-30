import { useEffect, useState } from 'preact/hooks';
import notify from '@/utils/notify';
import { ensureTtsMode, setTtsMode, warmupLocalTts } from '@/utils/tts';
import './index.less';

/** 浏览器没有可用语音时，让用户选择在线语音或本地离线语音 */
export default function TtsSetup() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    ensureTtsMode().then((mode) => {
      if (alive && mode === null) setOpen(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!open) return null;

  function chooseApi() {
    setTtsMode('api');
    setOpen(false);
  }

  async function chooseLocal() {
    if (busy) return;
    setBusy(true);
    try {
      await warmupLocalTts();
      setTtsMode('local');
      setOpen(false);
    } catch {
      notify.error('离线语音包加载失败，已切换为在线语音');
      setTtsMode('api');
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div class="tts-mask" role="dialog" aria-modal="true" aria-labelledby="tts-title">
      <div class="tts-panel">
        <h3 id="tts-title">选择朗读方式</h3>
        <p class="tts-desc">当前浏览器未提供可用的英文语音合成，请选择一种朗读方式：</p>
        <button class="tts-option" onClick={chooseApi}>
          <strong>在线语音</strong>
          <span>使用已部署的高质量美音，需要联网，即点即用</span>
        </button>
        <button class="tts-option" disabled={busy} onClick={chooseLocal}>
          <strong>{busy ? '本地离线语音（下载中…）' : '本地离线语音'}</strong>
          <span>首次需下载约 18MB 语音包，之后断网也能朗读</span>
        </button>
        <p class="tts-tip">选择会保存在本地，下次进入不再询问</p>
      </div>
    </div>
  );
}
