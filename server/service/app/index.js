import db from '../../config/db.js';
import Service from '../Service.js';

class AppService extends Service {
  /** 3n+1（角谷猜想）序列 */
  static N3(num) {
    const list = [];
    let current = Number(num);
    // 0 与负数无法收敛到 1，直接返回空序列，避免死循环
    if (!Number.isInteger(current) || current < 1) return list;
    while (Number.isFinite(current) && list.length < 1e5) {
      list.push(current);
      if (current === 1) break;
      current = current % 2 === 1 ? 3 * current + 1 : current / 2;
    }
    return list;
  }

  static async soul() {
    return { data: 'soul' };
  }

  static async addSoul(title) {
    return { data: `Added soul with title: ${title}` };
  }

  /** 随机一句每日一句 */
  static async dsapi() {
    const [data] = await db.query('SELECT `content`,`note` FROM `day_dsapi` ORDER BY rand() LIMIT 1');
    return data;
  }

  static async addDsapi(content, note) {
    return { data: `Added dsapi with content: ${content} and note: ${note}` };
  }

  /** 获取文章详情 */
  static async getArticleDetail(id) {
    const [data] = await db.query('SELECT * FROM `articles` WHERE `id` = ?', [id]);
    return data;
  }
}

export default AppService;
