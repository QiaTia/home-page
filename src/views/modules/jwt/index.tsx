import Button from '@/components/Button';
import { useEffect, useState } from "preact/hooks";
import Spin from "@/components/Spin";
import notify from "@/utils/notify";
import Input from '@/components/Input';
import './jwt.less';
import tiaBus, { type defaultBusEvent } from '@/store/bus';
import { copy2Clipboard } from '@/utils/utils';
import { useI18n } from '@/i18n';

const decoder = new TextDecoder()

/** 转义文本，非对象 payload 与解析失败时也走 dangerouslySetInnerHTML，必须转义 */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default () => {
  const { t } = useI18n();
  const [ defaultValue, setValue ] = useState<string>(''),
    [preStr, setPreStr] = useState(''),
    [decoded, setDecoded] = useState(''),
    [ loading, setLoad ] = useState(false);
  /** 复制到粘贴板 */
  const handleCopy = async () => {
    if (!decoded) {
      notify.error(t('jwt.noContent'));
      return;
    }
    try {
      await copy2Clipboard(decoded);
      notify.success(t('common.copied'))
    } catch {
      notify.error(t('common.copyFail'))
    }
  }
  /** 输入内容 */
  const handleInput = (e: Event) => {
    setValue((e.target as HTMLInputElement).value);
  }
  /** 处理数据 */
  const handleTo = () => {
    if (defaultValue == '') {
      notify.error(t('common.inputRequired'));
      return;
    }
    setLoad(true);
    try {
      const list = defaultValue.split('.');
      const str = nextParse(list[1] ?? list[0]);
      setDecoded(str);
    } catch {
      notify.error(t('jwt.parseFail'));
    } finally {
      setLoad(false);
    }
  }
  /** 数据处理 */
  function nextParse(payload: string) {
    const decodedPayload = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const str = decoder.decode(new Uint8Array(decodedPayload.split('').map(c => c.charCodeAt(0))));
    setPreStr(jsonFormat(str));
    return str;
  }
  function jsonFormat(jsonTemp: string | object): string {
    let json = ''
    try {
      // stringify 时需指定缩进否则不会显示换行。为了防止传入的string没有指定 在此统一执行一遍
      if (typeof jsonTemp != 'string') {
        json = JSON.stringify(jsonTemp, undefined, 2);
      } else {
        json = JSON.stringify(JSON.parse(jsonTemp), undefined, 2)
      }
      let jsonObj = JSON.parse(json);
      if (typeof jsonObj === 'object' && jsonObj !== null) {
        json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, match => {
          let cls = 'number';
          if (/^"/.test(match)) {
            if (/:$/.test(match)) {
              cls = 'key';
            } else {
              cls = 'string';
            }
          } else if (/true|false/.test(match)) {
            cls = 'boolean';
          } else if (/null/.test(match)) {
            cls = 'null';
          }
          return '<span class="' + cls + '">' + match + '</span>';
        });
      } else {
        return escapeHtml(typeof jsonTemp === 'string' ? jsonTemp : String(jsonTemp));
      }
    } catch (e) {
      return escapeHtml(typeof jsonTemp === 'string' ? jsonTemp : String(jsonTemp));
    }
  }
  function onPate(ev: defaultBusEvent) {
    if (ev.type == 'text') {
      setValue(ev.payload as string);
    } else if(ev.type == 'file') {
      setLoad(true);
    }
  }

  useEffect(() => {
    tiaBus.subscribe(onPate);
      /** 销毁子进程 */
      return () => {
        tiaBus.unsubscribe(onPate);
      }
  }, [])

  return <div className="container flex-algin flex-column" style={{ padding: "60px 0" }}>
    <Spin spinning={ loading } tip={t('common.loading')}>
      <div className="base64-wrap">
        <Input.TextArea className="textarea"
          onInput={ handleInput } value={defaultValue}
          placeholder={t('jwt.placeholder')}
          rows={ 10 }
          autoSize={{ minRows: 4, maxRows: 10 }}
        />
        <div className="base64-footer">
          <Button onClick = { () => handleTo() }>{t('jwt.parse')}</Button>
          <Button disabled={!preStr} onClick = { handleCopy }>{t('common.copyContent')}</Button>
        </div>
        { preStr && <pre class="json-wrap" dangerouslySetInnerHTML={{ __html: preStr }}></pre> }
      </div>
    </Spin>
  </div>
}
