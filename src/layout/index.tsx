import Footer from "@/components/Footer";
import Router from "./hash-router";
import { useReducer, useState, useEffect } from "preact/hooks";
import routers from "./router";
import { scrollTo } from "@/utils/utils";
import BackTop from "@/components/BackTop/";
import Spin from "@/components/Spin/index";
import { initState, reducer, RouterProp } from "./reducer";
import { createContext } from "preact";
import NavBar, { MenuList } from "@/components/NavBar";
import tiaBus from "@/store/bus";
import { t, useI18n } from "@/i18n";
import type { MessageKey } from "@/i18n/types";

const titleList = new Map<string, MessageKey>();

export const RouterContext = createContext<RouterProp>(initState);

const FixedPathList = MenuList.map((item) => item.path);

routers.forEach((route) => {
  if (route.titleKey) titleList.set(route.path, route.titleKey);
});

/**
 * @description 遍历获取播放器元素
 */
function getTia(): Promise<HTMLDivElement> {
  return new Promise((resolve, reject) => {
    let t = 0;
    const getTia = () => {
      if (++t > 100) reject("Timeout");
      const Tia = document.body.querySelector<HTMLDivElement>(".Tia-player");
      if (!Tia) setTimeout(() => getTia(), 5e2);
      else resolve(Tia);
    };
    getTia();
  });
}

export default function Layout() {
  const [currentRouter, dispatchRouter] = useReducer(reducer, initState);
  const [isFixed, seFixed] = useState(true);
  const { locale } = useI18n();
  /** 当前路径对应的页面标题，语言切换时同步更新 */
  useEffect(() => {
    const key = titleList.get(currentRouter.url) || titleList.get('/') || 'router.home';
    document.title = t(key);
  }, [locale, currentRouter.url]);
  function onPaste(ev: ClipboardEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    // @ts-ignore
    const clipboard = (ev.clipboardData || window.clipboardData) as DataTransfer;
    const onPublish = (payload: string | File, type = "text") =>
      tiaBus.publish({ ev: "paste", type, payload });
    const types = Array.from(clipboard.types).map((t) => t.toLowerCase());
    if (types.includes("files")) {
      const file = clipboard.files[0];
      onPublish(file, "file");
    } else if (types.includes("text/plain")) {
      const text = clipboard.getData("text/plain");
      onPublish(text);
    } else {
      console.log(types);
    }
  }
  // 暂时注释在线服务
  useEffect(() => {
    document.body.addEventListener("paste", onPaste);
  }, []);
  return (
    <RouterContext.Provider value={currentRouter}>
      <div class="animo-snow">
        <div class="big"></div>
        <div class="small"></div>
      </div>
      <NavBar fixed={isFixed} />
      <Router
        routes={routers}
        loading={
          <div style={{ margin: "8em 0" }} className="flex-algin">
            {" "}
            <Spin />
          </div>
        }
        onChange={function (e) {
          // 暂时注释在线服务
          // getTia().then(tia => tia.style.fontSize = `${e.url == '/' ? 18 : 16}px`);
          scrollTo(0);
          seFixed(FixedPathList.includes(e.url));
          const key = titleList.get(e.url) || titleList.get("/") || "router.home";
          const title = t(key);
          document.title = title;
          dispatchRouter({
            type: "SET_VALUE",
            payload: { url: e.url, previous: e.previous, title: title },
          });
        }}
      />
      <BackTop />
      {/* <ul className="animo-wrap">
        {
          Array(10).fill(0).map((_, i) => <li key={i} />)
        }
      </ul> */}
      <Footer />
    </RouterContext.Provider>
  );
}
