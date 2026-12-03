import { ComponentChildren, createElement } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '@/i18n';
import type { MessageKey } from '@/i18n/types';

export interface RouteConfig {
  path: string;
  titleKey?: MessageKey;
  /** 同步组件为函数声明，懒加载路由为返回 import() 的箭头函数 */
  component: any;
}

export interface RouteChange {
  url: string;
  previous: string;
}

/** 当前 hash 对应的路径，如 #/webitem/jwt -> /webitem/jwt */
export function getHashUrl() {
  const hash = window.location.hash.replace(/^#/, '');
  return hash || '/';
}

/** 跳转路由，replace 为 true 时不写入浏览历史 */
export function route(url: string, replace = false) {
  const next = `#${url}`;
  if (replace) window.history.replaceState(null, '', next);
  else window.history.pushState(null, '', next);
  // pushState 不会触发 hashchange，需要手动通知
  window.dispatchEvent(new Event('hashchange'));
}

/** 动态分包已被新版本替换时的典型报错 */
function isChunkLoadError(error: unknown) {
  const message = String((error as Error)?.message || error);
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk .* failed/i.test(
    message
  );
}

/** 检测到旧分包 404 时自动刷新一次，让页面拿到新版本入口 */
function reloadForNewVersion() {
  const key = 'tia-chunk-reload';
  try {
    const last = Number(sessionStorage.getItem(key) || 0);
    // 10 秒内只自动刷新一次，避免异常循环
    if (Date.now() - last < 10000) return false;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

interface RouteViewProps {
  config: RouteConfig;
  url: string;
  loading: ComponentChildren;
}

function RouteView({ config, url, loading }: RouteViewProps) {
  const [Component, setComponent] = useState<any>(() =>
    config.component.prototype ? config.component : null
  );
  const [failed, setFailed] = useState(false);
  // 重试次数, 变化时重新执行加载 effect
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (Component) return;
    let alive = true;
    setFailed(false);
    config
      .component()
      .then((mod: any) => {
        if (alive) setComponent(() => mod.default ?? mod);
      })
      .catch((error: unknown) => {
        console.error(`路由加载失败：${config.path}`, error);
        if (!alive) return;
        if (isChunkLoadError(error) && reloadForNewVersion()) return;
        setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [Component, config, attempt]);

  if (!Component) {
    if (!failed) return <>{loading}</>;
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '48px 16px',
        }}
      >
        <div>{t('router.loadFail')}</div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            {t('router.retry')}
          </button>
          <button type="button" onClick={() => window.location.reload()}>
            {t('router.refresh')}
          </button>
        </div>
      </div>
    );
  }
  return createElement(Component, { path: config.path, url });
}

interface RouterProps {
  routes: RouteConfig[];
  loading: ComponentChildren;
  onChange?: (change: RouteChange) => void;
}

/** 极简 hash 路由，替代已停止维护的 preact-router / preact-async-route */
export default function Router({ routes, loading, onChange }: RouterProps) {
  const [url, setUrl] = useState(getHashUrl);
  const previous = useRef(url);

  useEffect(() => {
    const sync = () => setUrl(getHashUrl());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    // 首帧渲染到 effect 执行之间可能已经发生过 hash 变化，先同步一次
    sync();
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    const prev = previous.current;
    previous.current = url;
    onChange?.({ url, previous: prev });
  }, [url]);

  const matched =
    routes.find((item) => item.path === url) ?? routes.find((item) => item.path === '/');
  if (!matched) return null;

  return <RouteView key={matched.path} config={matched} url={url} loading={loading} />;
}
