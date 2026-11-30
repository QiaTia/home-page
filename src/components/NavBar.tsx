import type { RouterProp } from "@/layout/reducer";

import { RouterContext } from "@/layout/index";
import classNames from "classnames";
import { useContext, useEffect, useRef, useState } from "preact/hooks";
import Menu from "./Menu/index";
import { route } from "@/layout/hash-router";
import type { React } from '@/layout/typings';
import Switch from "./Switch";
import { setTheme } from "@/utils/utils";
import { SunIcon, MoonIcon } from './Icon';
import { TtsDialog } from './TtsSetup';
import './NavBar.less';

interface NavBarProps { fixed?: boolean; children?: React.ReactNode };

export const MenuList = [
  { title: 'Home', path: '/' },
  { title: 'Item', path: '/webitem' },
  // { title: 'Cheap', path: '/pages/wg' },
  // { title: 'ZDM', path: '/pages/zdm' },
];

let isLight = false;

export default function (props: NavBarProps) {
  /** 菜单默认下标 */
  const [defaultIndex, setDefaultIndex] = useState(0);
  /** RouterContent */
  const router = useContext<RouterProp>(RouterContext);
  /** 是否在首页 */
  const [ isHome, setIsHome ] = useState(true);
  /** 朗读设置弹窗 */
  const [ ttsOpen, setTtsOpen ] = useState(false);
  /** 占位组件高度 */
  const [ seatHeight, setSeatHeight ] = useState(46);
  useEffect(() =>{
    setIsHome(router.url == '' || router.url == '/');
    const currentIndex = MenuList.findIndex(({ path }) => path == router.url);
    if(currentIndex != -1 && currentIndex != defaultIndex) setDefaultIndex(currentIndex);
  }, [router]);
  /** RefMenu */
  const menuRef = useRef<any>(null);
  useEffect(() => {
    const baseEl = menuRef.current as HTMLElement | null;
    if (baseEl) setSeatHeight(baseEl.offsetHeight);
  }, []);
  useEffect(() => {
    isLight = setTheme() == 'light';
  },[])
  
  return <>
    <header className={classNames('nav-bar', [ isHome && 'hidden', props.fixed && 'fixed' ])}>
      <div className="container flex-row flex-algin">
        <Menu ref={menuRef}
          defaultIndex={defaultIndex}
          list={MenuList}
          onChange={ (i) => {
            setDefaultIndex(i);
            route(MenuList[i].path, true);
            }
          }/>
        <div className="flex-end">
          <button
            className="nav-tts-btn"
            type="button"
            title="朗读设置"
            aria-label="朗读设置"
            onClick={() => setTtsOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
            </svg>
          </button>
          { props.children ? props.children :
          <Switch
            onChange={ (value) => setTheme({ theme: value ? "light":'dark' }) }
            title="切换当前主题颜色"
            onNode={ <SunIcon /> }
            offNode={ <MoonIcon /> }
            className="home-theme-swicth"
            current={ isLight }
          />
        }</div>
        <TtsDialog open={ ttsOpen } onClose={ () => setTtsOpen(false) } />
      </div>
    </header>
    { props.fixed &&  <div style={{ height: seatHeight }} className="nav-bar-seat" /> }
  </>
}
