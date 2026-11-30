import Service from '../Service.js';

const baseHeaders = {
  'Content-Type': 'application/x-www-form-urlencoded',
  Cookie:
    'os=pc; osver=Microsoft-Windows-10-Professional-build-10586-64bit; appver=2.0.3.131777; channel=netease; __remember_me=true',
};

const REQUEST_TIMEOUT = 15000;

function queryStringify(obj = {}) {
  return Object.keys(obj)
    .filter((key) => obj[key] !== undefined && obj[key] !== null)
    .map((key) => `${key}=${encodeURIComponent(obj[key])}`)
    .join('&');
}

function chooseUserAgent(ua) {
  const userAgentList = [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 9_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13B143 Safari/601.1',
    'Mozilla/5.0 (Linux; Android 5.0; SM-G900P Build/LRX21T) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/59.0.3071.115 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/59.0.3071.115 Mobile Safari/537.36',
    'Mozilla/5.0 (iPad; CPU OS 10_0 like Mac OS X) AppleWebKit/602.1.38 (KHTML, like Gecko) Version/10.0 Mobile/14A300 Safari/602.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_12_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/59.0.3071.115 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/51.0.2704.103 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/42.0.2311.135 Safari/537.36 Edge/13.10586',
  ];
  if (!ua) return userAgentList[Math.floor(Math.random() * userAgentList.length)];
  if (ua === 'pc' || ua === 'mobile') return userAgentList[Math.floor(Math.random() * userAgentList.length)];
  return ua;
}

class OnlineService extends Service {
  /** 网易云 / 第三方接口的通用请求 */
  async request(url, data, options = { method: 'POST' }) {
    const headers = {
      'X-Real-IP': options.realIP || '118.88.88.88',
      'User-Agent': chooseUserAgent(options.ua),
      ...baseHeaders,
      Cookie: options.cookie || baseHeaders.Cookie || '',
    };
    const response = await fetch(url, {
      method: options.method,
      body: typeof data === 'object' ? queryStringify(data) : data,
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (!response.ok) throw new Error(`上游接口 ${response.status}: ${url}`);
    if ((response.headers.get('content-type') || '').includes('application/json')) return response.json();
    return response.text();
  }

  get(url, params) {
    return this.request(`${url}${params ? '?' + queryStringify(params) : ''}`, undefined, { method: 'GET' });
  }

  /** 获取网易云歌单详情 */
  async playlist(playlistId) {
    const url = 'https://music.163.com/api/v6/playlist/detail';
    const data = {
      id: playlistId,
      n: 100,
      s: 100,
      t: Math.floor(Date.now() / 4e3),
    };
    const result = JSON.parse(await this.request(url, data));
    if (!result.playlist || !Array.isArray(result.playlist.trackIds)) {
      throw new Error('歌单数据异常');
    }
    const detail = JSON.parse(await this.songDetail(result.playlist.trackIds.map((item) => item.id)));
    result.playlist.tracks = (detail.songs || []).map((item) => ({
      name: item.name,
      id: item.id,
      ar: item.artists,
      al: item.album,
      mv: item.mvid,
    }));
    return result;
  }

  /** 获取歌曲详情 */
  songDetail(songIds) {
    const ids = songIds.join(',');
    return this.request(`http://music.163.com/api/song/detail/?id=${ids}&ids=%5B${ids}%5D`, undefined, { method: 'GET' });
  }

  /** 获取歌词 */
  lyric(songId) {
    return this.request('https://music.163.com/api/song/lyric', {
      id: songId,
      lv: -1,
      kv: -1,
      tv: -1,
    });
  }

  /** 歌曲地址 */
  songSources(songId = 1367452194) {
    return `https://music.163.com/song/media/outer/url?id=${songId}.mp3`;
  }

  /** 随机一句古诗词 */
  gushi() {
    return this.get('https://api.gushi.ci/all');
  }

  /** 张大妈优惠信息 */
  async getZdmData(filter, timesort = '') {
    const { article_list } = await this.get('https://www.smzdm.com/jingxuan/json_more', { filter, timesort });
    return (article_list || []).map((item) => ({
      id: item.article_id,
      title: item.article_title,
      content: item.article_content,
      price: item.article_price,
      pic: item.article_pic_url,
      parseTime: Service.parseDataTime(Number(item.article_timesort) * 1e3),
      link: item.article_link,
    }));
  }
}

export default new OnlineService();
