import { uploadNos } from '../service/tia/nos.js';
import Azure from '../service/tts/azure.js';
import onlineServe from '../service/tia/online.js';
import AppService from '../service/app/index.js';
import Controller from './Controller.js';

export default class AppController extends Controller {
  /** 3n+1 序列 */
  static async test(req, res) {
    const num = Number(req.params.num);
    if (!Number.isInteger(num) || num < 1) {
      return super.Throw(res, 'num must be a positive integer');
    }
    try {
      super.Response(res, AppService.N3(num));
    } catch (error) {
      super.Throw(res, error.message || '查询失败');
    }
  }

  /** 获取 NOS 上传参数 */
  static async nos(req, res) {
    const { type } = super.getQuery(req);
    if (!type) return super.Response(res, '', 'invalid file type', 400);
    super.Response(res, await uploadNos(type));
  }

  /** 文本转语音 */
  static async TTS(req, res) {
    const { tex, per = '0', isParam } = super.getQuery(req);
    if (!tex) return super.Throw(res, 'tex is must params!');
    const response = await Azure.tex2Voice(tex, per, isParam === 'true' || isParam === true);
    if (isParam === 'true' || isParam === true) {
      return super.Response(res, response);
    }
    res.setHeader('Content-Type', 'audio/x-wav');
    res.send(response);
  }

  /** 获取发音人列表 */
  static async getVoiceList(req, res) {
    super.Response(res, await Azure.getVoiceList());
  }

  /** 语音转文本 */
  static async talk2Tex(req, res) {
    if (!req.file) return super.Throw(res, 'voice must upload!');
    const msg = await Azure.voice2Tex(req.file.buffer);
    super.Response(res, '', msg);
  }

  static async getSoul(req, res) {
    super.Response(res, await AppService.soul());
  }

  static async addSoul(req, res) {
    const { title } = req.body || {};
    super.Response(res, await AppService.addSoul(title));
  }

  static async getDsapi(req, res) {
    super.Response(res, await AppService.dsapi());
  }

  static async addDsapi(req, res) {
    const { content, note } = req.body || {};
    super.Response(res, await AppService.addDsapi(content, note));
  }

  /** 网易云音乐 -> 歌单内容 */
  static async getPlaylist(req, res) {
    res.json(await onlineServe.playlist(Number(req.params.id)));
  }

  /** 网易云音乐 -> 歌词 */
  static async getLyric(req, res) {
    res.json(JSON.parse(await onlineServe.lyric(Number(req.params.id))));
  }

  /** 张大妈优惠信息 */
  static async getZDM(req, res) {
    const tabs = [
      { title: '电脑数码', filter: 's0f163t0b0d0r0p1' },
      { title: '食品生鲜', filter: 's0f95t0b0d0r0p1' },
      { title: '全部', filter: 's0f0t0b0d0r0p1' },
      { title: '国内', filter: 's0f0t0b0d1r0p1' },
      { title: '活动', filter: 's0f0t0b0d0r3p1' },
      { title: '家用电器', filter: 's0f27t0b0d0r0p1' },
      { title: '日用百货', filter: 's0f1515t0b0d0r0p1' },
      { title: '金融服务', filter: 's0f1523t0b0d0r0p1' },
    ];
    const { timesort, filter: queryFilter = tabs[0].filter } = super.getQuery(req);
    const filter = req.params.filter;
    const title = (tabs.find((item) => item.filter === filter) || {}).title;
    const data = await onlineServe.getZdmData(filter || queryFilter, timesort);
    res.json({ code: 200, tabs, tab: { filter, title }, data });
  }

  /** 随机一句古诗词 */
  static async getGuShi(req, res) {
    try {
      super.Response(res, await onlineServe.gushi());
    } catch (error) {
      super.Throw(res, error.message || error);
    }
  }

  /** 文章详情 */
  static async getArticleDetail(req, res) {
    const id = Number(req.params.id || 1);
    super.Response(res, await AppService.getArticleDetail(id));
  }
}
