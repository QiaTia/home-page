import { WordService } from '../service/word.js';
import Controller from './Controller.js';

/** 涉及「标准分类词库」与「高中课本单词」两套单词表 */
export default class WordController extends Controller {
  /** 获取分类列表 */
  static async getCateList(req, res) {
    const { s = '', page = 1, page_size } = super.getQuery(req);
    super.Response(res, await WordService.getCatePage(s, Number(page), page_size));
  }

  /** 获取文章列表 */
  static async getArticleList(req, res) {
    const { cate = '', s = '', page = 1, page_size } = super.getQuery(req);
    super.Response(res, await WordService.getArticleList(cate, s, Number(page), page_size));
  }

  /** 文章详情 */
  static async getDetail(req, res) {
    const id = Number(req.params.id || 1);
    super.Response(res, await WordService.getDetail(id));
  }

  /** 随机单词，最多 9 个 */
  static async getRandomDetail(req, res) {
    const num = Number(req.params.num || 1);
    super.Response(res, await WordService.getRandom(num > 9 ? 9 : num));
  }

  static async hotArticle(req, res) {
    super.Response(res, await WordService.hotArticle());
  }

  static async newArticle(req, res) {
    super.Response(res, await WordService.newArticle());
  }
}
