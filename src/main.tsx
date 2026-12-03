import { render } from 'preact'
import Layout from './layout/'
import { initLocale } from './i18n'
import './index.less'

initLocale();
render(<Layout />, document.body);

/**
 * 新版本 Service Worker 接管时自动刷新一次，避免旧入口继续加载已被替换的分包。
 * 首次安装（原本没有 controller）不刷新。
 */
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });
  const update = () => navigator.serviceWorker.getRegistration().then((reg) => reg?.update());
  window.addEventListener('load', update);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') update();
  });
}
