import Home from '@/views/home';
import type { MessageKey } from '@/i18n/types';
// import Layout from '@/views/modules/layout';

export interface AppRoute {
  titleKey: MessageKey;
  path: string;
  component: any;
}

const routes: AppRoute[] = [
  {
    titleKey: 'router.home',
    path: '/',
    component: Home
  },
  {
    titleKey: 'router.modules',
    path: '/webitem',
    component: () => import('@/views/modules/layout')
  },
  {
    titleKey: 'router.wg',
    path: '/pages/wg',
    component: () => import('@/views/modules/pages/wg')
  },
  {
    titleKey: 'router.zdm',
    path: '/pages/zdm',
    component: () => import('@/views/modules/pages/zdm')
  },
  {
    titleKey: 'router.jwt',
    path: '/webitem/jwt',
    component: () => import('@/views/modules/jwt')
  },
  {
    titleKey: 'router.map',
    path: '/webitem/map',
    component: () => import('@/views/modules/pages/map')
  },
  {
    titleKey: 'router.snow',
    path: '/webitem/snow',
    component: () => import('@/views/modules/item/snow')
  }, {
    titleKey: 'router.base64',
    path: '/webitem/base64',
    component: () => import('@/views/modules/base64')
  }, {
    titleKey: 'router.countdown',
    path: '/webitem/countdown',
    component: () => import('@/views/modules/item/countdown')
  }, {
    titleKey: 'router.eclipse',
    path: '/webitem/eclipse',
    component: () => import('@/views/modules/item/eclipse')
  }, {
    titleKey: 'router.peach',
    path: '/webitem/peach',
    component: () => import('@/views/modules/item/peach')
  }, {
    titleKey: 'router.canvasSnow',
    path: '/webitem/canvas-snow',
    component: () => import('@/views/modules/item/canvas-snow')
  }, {
    titleKey: 'router.canvasRain',
    path: '/webitem/canvas-rain',
    component: () => import('@/views/modules/item/rain')
  }, {
    titleKey: 'router.typing',
    path: '/webitem/typing',
    component: () => import('@/views/modules/item/typing')
  }, {
    titleKey: 'router.wordTyping',
    path: '/webitem/word-typing',
    component: () => import('@/views/modules/item/word-typing')
  }, {
    titleKey: 'router.tinyImage',
    path: '/webitem/image/tiny',
    component: () => import('@/views/modules/image/tiny')
  }, {
    titleKey: 'router.barcode',
    path: '/webitem/image/barcode',
    component: () => import('@/views/modules/image/bar_code')
  }, {
    titleKey: 'router.luck',
    path: '/webitem/DailyLuckCard',
    component: () => import('@/views/modules/DailyLuckCard/daily_luck_card')
  }, {
    titleKey: 'router.goto',
    path: '/webitem/goto',
    component: () => import('@/views/modules/item/goto')
  }, {
    titleKey: 'router.villa',
    path: '/webitem/villa',
    component: () => import('@/views/modules/item/villa')
  }, {
    titleKey: 'router.panorama',
    path: '/webitem/panorama',
    component: () => import('@/views/modules/item/panorama')
  }, {
    titleKey: 'router.emulator',
    path: '/webitem/emulator',
    component: () => import('@/views/modules/fc')
  }
];

export default routes;
