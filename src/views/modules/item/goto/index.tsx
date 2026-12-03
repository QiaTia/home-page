import Button from '@/components/Button';
import Input from '@/components/Input';
import { useEffect, useState } from 'preact/hooks';
import notify from '@/utils/notify';
import tiaBus, { type defaultBusEvent } from '@/store/bus';
import { useI18n } from '@/i18n';
import './index.less';

export default function () {
  const { t } = useI18n();
  const [value, setValue] = useState('');

  /** 全局粘贴分发: 粘贴文本时填入输入框 */
  function onPaste(ev: defaultBusEvent) {
    if (ev.type == 'text') setValue((ev.payload as string).trim());
  }

  useEffect(() => {
    tiaBus.subscribe(onPaste);
    return () => {
      tiaBus.unsubscribe(onPaste);
    };
  }, []);

  const handleInput = (e: Event) => {
    setValue((e.target as HTMLInputElement).value);
  };
  /** 跳转: 未写协议时补全 http://，且只允许 http/https 协议 */
  const handleGo = () => {
    const temp = value.trim();
    if (!temp) {
      notify.error(t('goto.empty'));
      return;
    }
    const target = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(temp) ? temp : `http://${temp}`;
    let url: URL;
    try {
      url = new URL(target);
    } catch {
      notify.error(t('goto.invalid'));
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      notify.error(t('goto.protocol'));
      return;
    }
    window.location.href = url.href;
  };
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleGo();
  };

  return <div className="container flex-algin flex-column goto-wrap">
    <Input
      value={value}
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      placeholder={t('goto.placeholder')}
    />
    <Button type="primary" className="goto-btn" onClick={handleGo}>{t('goto.go')}</Button>
  </div>
}
