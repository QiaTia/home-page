import List from '@/components/List';
import { route } from '@/layout/hash-router';
import { useI18n } from '@/i18n';
import type { MessageKey } from '@/i18n/types';
import './layout.less';

interface ModuleEntry {
  tKey: MessageKey;
  dKey: MessageKey;
  h: string;
}

const modules: ModuleEntry[] = [
  { tKey: 'modules.tiny.title', dKey: 'modules.tiny.desc', h: '/webitem/image/tiny' },
  { tKey: 'modules.jwt.title', dKey: 'modules.jwt.desc', h: '/webitem/jwt' },
  { tKey: 'modules.map.title', dKey: 'modules.map.desc', h: '/webitem/map' },
  { tKey: 'modules.base64.title', dKey: 'modules.base64.desc', h: '/webitem/base64' },
  { tKey: 'modules.barcode.title', dKey: 'modules.barcode.desc', h: '/webitem/image/barcode' },
  { tKey: 'modules.countdown.title', dKey: 'modules.countdown.desc', h: '/webitem/countdown' },
  { tKey: 'modules.luck.title', dKey: 'modules.luck.desc', h: '/webitem/DailyLuckCard' },
  { tKey: 'modules.eclipse.title', dKey: 'modules.eclipse.desc', h: '/webitem/eclipse' },
  { tKey: 'modules.snow.title', dKey: 'modules.snow.desc', h: '/webitem/snow' },
  { tKey: 'modules.peach.title', dKey: 'modules.peach.desc', h: '/webitem/peach' },
  { tKey: 'modules.rain.title', dKey: 'modules.rain.desc', h: '/webitem/canvas-rain' },
  { tKey: 'modules.canvasSnow.title', dKey: 'modules.canvasSnow.desc', h: '/webitem/canvas-snow' },
  { tKey: 'modules.typing.title', dKey: 'modules.typing.desc', h: '/webitem/typing' },
  { tKey: 'modules.wordTyping.title', dKey: 'modules.wordTyping.desc', h: '/webitem/word-typing' },
  { tKey: 'modules.goto.title', dKey: 'modules.goto.desc', h: '/webitem/goto' },
  { tKey: 'modules.villa.title', dKey: 'modules.villa.desc', h: '/webitem/villa' },
  { tKey: 'modules.panorama.title', dKey: 'modules.panorama.desc', h: '/webitem/panorama' },
  { tKey: 'modules.emulator.title', dKey: 'modules.emulator.desc', h: '/webitem/emulator' },
  { tKey: 'modules.exam.title', dKey: 'modules.exam.desc', h: 'https://github.com/qiatia/exam' }
];

export default function () {
  const { t } = useI18n();
  const list = modules.map((item) => ({ t: t(item.tKey), d: t(item.dKey), h: item.h }));

  function handleTap({ h }: typeof list[number]) {
    if (!h) return ;
    else if (h[0] == '/') route(h);
    else window.location.href = h
  };
  return (<div className="webitem-list-wrap">
    <List<typeof list[0]> handleTap={handleTap} list={list}/>
  </div>)
}
