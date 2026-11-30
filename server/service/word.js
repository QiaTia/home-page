import db from '../config/db.js';
import Service from './Service.js';

export class WordService extends Service {
  /** 分页查询单词表 */
  static async getListPage(cate = '', s = '', page = 1, pageSize, orderIndex = 'id', orderWay = 'DESC') {
    const { limit, pageSize: size } = this.calcPage(page, pageSize);
    const [countRow] = await db.query(
      'SELECT count(*) AS `count` FROM `word_list` WHERE `k` LIKE ? AND `cate` LIKE ?',
      [this.toLike(s), this.toLike(cate)],
    );
    const data = await db.query(
      `SELECT \`word_list\`.*, \`word_cate\`.\`name\` AS \`cate_name\`
       FROM \`word_list\` LEFT JOIN \`word_cate\` ON \`word_list\`.\`cate\` = \`word_cate\`.\`id\`
       WHERE \`k\` LIKE ? AND \`cate\` LIKE ?
       ORDER BY \`${orderIndex}\` ${orderWay} LIMIT ?, ?`,
      [this.toLike(s), this.toLike(cate), limit, size],
    );
    return { data, page, pageSize: size, count: countRow.count };
  }

  /** 分页查询分类表 */
  static async getCatePage(s = '', page = 1, pageSize, orderIndex = 'id', orderWay = 'DESC') {
    const { limit, pageSize: size } = this.calcPage(page, pageSize);
    const [countRow] = await db.query(
      'SELECT count(*) AS `count` FROM `word_cate` WHERE `name` LIKE ?',
      [this.toLike(s)],
    );
    const data = await db.query(
      `SELECT \`id\`, \`name\` FROM \`word_cate\` WHERE \`name\` LIKE ?
       ORDER BY \`${orderIndex}\` ${orderWay} LIMIT ?, ?`,
      [this.toLike(s), limit, size],
    );
    return { data, page, pageSize: size, count: countRow.count };
  }

  /** 随机获取指定数量的单词 */
  static async getRandom(count) {
    const data = await db.query(
      `SELECT \`word_list\`.\`k\`, \`word_list\`.\`v\`, \`word_cate\`.\`name\` AS \`cate_name\`
       FROM \`word_list\` LEFT JOIN \`word_cate\` ON \`word_list\`.\`cate\` = \`word_cate\`.\`id\`
       ORDER BY rand() LIMIT ?`,
      [count],
    );
    return { data, count };
  }

  /** 获取文章详情，并异步累加阅读量 */
  static async getDetail(id) {
    const [data] = await db.query('SELECT * FROM `en_article` WHERE `id` = ?', [id]);
    if (data) {
      db.execute('UPDATE `en_article` SET `flow` = ? WHERE `id` = ?', [Number(data.flow) + 1, id]).catch(console.error);
    }
    return data;
  }

  /** 获取最新文章 */
  static async newArticle() {
    const { pageSize } = this.calcPage(1);
    const data = await db.query(
      'SELECT `id`,`t`,`desc`,`cate`,`tag`,`created_at` FROM `en_article` ORDER BY `created_at` DESC LIMIT 0, ?',
      [pageSize],
    );
    return { data, count: data.length };
  }

  /** 获取热门文章 */
  static async hotArticle() {
    const { pageSize } = this.calcPage(1);
    const data = await db.query(
      'SELECT `id`,`t`,`desc`,`cate`,`tag`,`created_at` FROM `en_article` ORDER BY `flow` DESC LIMIT 0, ?',
      [pageSize],
    );
    return { data, count: data.length };
  }

  /** 分页查询文章列表 */
  static async getArticleList(cate = '', s = '', page = 1, pageSize, orderIndex = 'id', orderWay = 'DESC') {
    const { limit, pageSize: size } = this.calcPage(page, pageSize);
    const whereSql = ['FROM `en_article` WHERE `t` LIKE ?'];
    const whereProps = [this.toLike(s)];
    if (cate !== '') {
      whereSql.push('AND `cate` = ?');
      whereProps.push(cate);
    }
    const [countRow] = await db.query(
      ['SELECT count(*) AS `count`'].concat(whereSql).join(' '),
      whereProps,
    );
    const data = await db.query(
      [
        'SELECT `id`,`t`,`desc`,`cate`,`tag`,`created_at`',
        ...whereSql,
        `ORDER BY \`${orderIndex}\` ${orderWay}`,
        'LIMIT ?, ?',
      ].join(' '),
      [...whereProps, limit, size],
    );
    return { data, page, pageSize: size, count: countRow.count };
  }
}

export default WordService;
