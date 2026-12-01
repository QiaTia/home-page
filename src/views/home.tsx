import Button from '@/components/Button';
import { CodepenCircleOutlined, GithubOutlined, SlackOutlined } from '@ant-design/icons';
import { route } from '@/layout/hash-router';
import { useEffect, useState } from 'preact/hooks';
import { getDsapi } from '@/serves/api';

type DailySentence = { content: string; note?: string };

export default function Home() {
  /** 首页英文欢迎句，来自最新的接口 */
  const [sentence, setSentence] = useState<DailySentence | null>(null);

  useEffect(() => {
    let alive = true;
    getDsapi()
      .then((res) => {
        // 拦截器已解包 data，但库的类型仍按包裹结构返回，这里按实际结构收窄
        const payload = (res as unknown as { data?: DailySentence }).data ?? (res as unknown as DailySentence);
        if (alive && payload && typeof payload.content === 'string' && payload.content) {
          setSentence(payload);
        }
      })
      .catch(() => {
        // 接口不可用时保持留白，不影响首页按钮
      });
    return () => {
      alive = false;
    };
  }, []);

  const groupList = [
    {
      ti: 'Blog',
      url: '/',
      icon: <CodepenCircleOutlined />
    }, {
      ti: 'Stroll',
      url: '/webitem',
      icon: <SlackOutlined />
    }, {
      ti: 'Github',
      icon: <GithubOutlined />,
      url: 'https://github.com/QiaTia'
    }
  ];
  function onTap (url:string) {
    if(url[0] == '/') route(url);
    else window.location.href = url;
  };
  return <div className="container home-page flex-column">

  {sentence && (
    <div class="home-welcome">
      <p class="home-welcome-en">{sentence.content}</p>
      {sentence.note && <p class="home-welcome-note">{sentence.note}</p>}
    </div>
  )}

  <div style={{ marginTop: '48px' }} class="flex-row home-page-btn-group">
  {
    groupList.map(({ ti, url, icon })=> <Button onClick={ () => onTap(url) } bird icon={ icon } key={ url } children={ ti } />)
  }
  </div>
</div>
}
