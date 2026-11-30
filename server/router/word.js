import { Router } from 'express';
import { WordService } from '../service/word.js';
import Controller from '../controller/Controller.js';

/** 异步控制器包装：统一把异常交给错误中间件 */
const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

export default function createWordRouter() {
  const router = Router();

  router.get('/cate', wrap(async (req, res) => {
    const { s = '', page = 1, page_size } = Controller.getQuery(req);
    Controller.Response(res, await WordService.getCatePage(s, Number(page), page_size));
  }));

  router.get('/random/:num', wrap(async (req, res) => {
    const num = Number(req.params.num || 1);
    Controller.Response(res, await WordService.getRandom(num > 9 ? 9 : num));
  }));

  router.get('/article/hotArticle', wrap(async (req, res) => {
    Controller.Response(res, await WordService.hotArticle());
  }));

  router.get('/article/newArticle', wrap(async (req, res) => {
    Controller.Response(res, await WordService.newArticle());
  }));

  router.get('/article/list', wrap(async (req, res) => {
    const { cate = '', s = '', page = 1, page_size } = Controller.getQuery(req);
    Controller.Response(res, await WordService.getArticleList(cate, s, Number(page), page_size));
  }));

  router.get('/article/:id', wrap(async (req, res) => {
    Controller.Response(res, await WordService.getDetail(Number(req.params.id || 1)));
  }));

  return router;
}
