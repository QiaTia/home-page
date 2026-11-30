import { Router } from 'express';
import multer from 'multer';
import createWordRouter from './word.js';
import AppController from '../controller/app.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

/** 异步控制器包装：统一把异常交给错误中间件 */
const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

/** 路由可挂载到根路径与 /api 前缀下 */
export default function createRouter() {
  const router = Router();

  router.get('/3n/:num', wrap(AppController.test));
  router.get('/tia/nos', wrap(AppController.nos));
  router.get('/tia/stt', upload.single('file'), wrap(AppController.talk2Tex));
  router.get('/tia/getVoiceList', wrap(AppController.getVoiceList));
  router.get('/tia/tts', wrap(AppController.TTS));
  router.get('/soul', wrap(AppController.getSoul));
  router.put('/soul', wrap(AppController.addSoul));
  router.get('/tia/dsapi', wrap(AppController.getDsapi));
  router.get('/playlist/:id', wrap(AppController.getPlaylist));
  router.get('/lyric/:id', wrap(AppController.getLyric));
  router.get('/zdm', wrap(AppController.getZDM));
  router.get('/zdm/:filter', wrap(AppController.getZDM));
  router.get('/gushi', wrap(AppController.getGuShi));
  router.get('/tia/articles/:id', wrap(AppController.getArticleDetail));

  router.use('/word', createWordRouter());

  return router;
}
