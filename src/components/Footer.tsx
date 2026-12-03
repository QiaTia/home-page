import { JSX } from "preact";
import { LOCALE_OPTIONS, useI18n } from "@/i18n";
import type { Locale } from "@/i18n/types";

interface footerItemProps {
  key: string
  title: string
  list?: Array<string>
  content?: string | JSX.Element
}

interface friendsItemProps {  name: string; href: string, remarks: string }

export default function() {
  const { t, locale, setLocale } = useI18n();
  const myFriends: Array<friendsItemProps> = [
    {
      name: "TimeCost",
      href: "http://timecost.top",
      remarks: ""
    }, {
      name: "V2EX",
      href: "https://www.v2ex.com",
      remarks: ""
    }
  ]

  const footerContent: Array<footerItemProps> = [
    {
      key: 'friends',
      title: t('footer.friends'),
      content: <>{ myFriends.map(({ name, href }, i)=><a key={ i } href={ href +'?r=https://qiatia.cn' } target="_blank">{ name }</a>) }</>
    }, {
      key: 'about',
      title: t('footer.about'),
      content: t('footer.aboutText')
    }, {
      key: 'contact',
      title: t('footer.contact'),
      content: <>
        <a href="mailto:QiaTia@qq.com">QiaTia@qq.com</a>
        <a href="https://github.com/QiaTia" target="_blank">GitHub</a>
        {/* <a href="https://gitee.com/QiaTia" target="_blank">Gitee</a> */}
      </>
    }
  ]
  return <footer className="footer container">
    <div className="flex-row typo">
      {
        footerContent.map(item=>
          <div className="flex-auto" key={ item.key }>
            <span>» {item.title}:</span>
            <div className="color-grey">
              {
                item.content && item.content
              }
              {
                item.list && item.list.map((text, i)=><p key={ i }>{text}</p>)
              }
            </div>
          </div>
        )
      }
    </div>
    <div className="footer-lang-row">
      <label className="footer-lang-label" for="footer-lang">{t('footer.language')}</label>
      <select
        id="footer-lang"
        className="footer-lang"
        value={locale}
        onChange={(event) => setLocale(event.currentTarget.value as Locale)}
      >
        {LOCALE_OPTIONS.map((item) => (
          <option key={item.value} value={item.value}>{item.label}</option>
        ))}
      </select>
    </div>
    <p className="copyright typo">Copyright 2018 <a onClick={ e => e.preventDefault() }>QiaTia</a></p>
  </footer>
}
