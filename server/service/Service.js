import { DefaultPageSize } from '../config/index.js';

export default class Service {
  /** 模糊查询参数 */
  static toLike(str) {
    return `%${str ?? ''}%`;
  }

  /** 计算 LIMIT 偏移量 */
  static calcPage(page, pageSize = DefaultPageSize) {
    const size = Number(pageSize) || DefaultPageSize;
    const limit = (Math.max(1, Number(page) || 1) - 1) * size;
    return { limit, pageSize: size };
  }

  /** 把时间格式化为「x 分钟前」 */
  static parseDataTime(dataTime) {
    const now = Date.now();
    const calcTime = (now - new Date(dataTime).getTime()) / 36e5;
    if (calcTime < 1) return Math.ceil(calcTime * 60) + '分钟前';
    if (calcTime < 24) return calcTime.toFixed(0) + '小时前';
    if (calcTime < 24 * 30) return (calcTime / 24).toFixed(0) + '天前';
    if (calcTime < 24 * 30 * 12) return (calcTime / 720).toFixed(0) + '月前';
    return (calcTime / 8640).toFixed(0) + '年前';
  }
}
