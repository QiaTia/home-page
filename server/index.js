import express from 'express';
import cors from 'cors';
import createRouter from './router/index.js';
import { requestLogger, notFound, errorHandler } from './middlewares/error.js';
import { serverConfig, dbConfig } from './config/index.js';

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

/** 服务自述与健康检查 */
function indexInfo() {
  return {
    name: 'tia-main-api',
    runtime: 'nodejs',
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.round(process.uptime()),
    db: dbConfig.host,
    endpoints: [
      '/3n/:num',
      '/tia/nos',
      '/tia/stt',
      '/tia/getVoiceList',
      '/tia/tts',
      '/tia/dsapi',
      '/tia/articles/:id',
      '/soul',
      '/playlist/:id',
      '/lyric/:id',
      '/zdm',
      '/gushi',
      '/word/cate',
      '/word/random/:num',
      '/word/article/hotArticle',
      '/word/article/newArticle',
      '/word/article/list',
      '/word/article/:id',
    ],
  };
}

app.get('/', (req, res) => res.json({ code: 200, data: indexInfo(), msg: 'success !' }));
app.get('/healthz', (req, res) => res.json({ code: 200, data: { status: 'ok', uptime: Math.round(process.uptime()) } }));

const router = createRouter();
app.use('/', router);
app.use('/api', createRouter());
app.get('/api', (req, res) => res.json({ code: 200, data: indexInfo(), msg: 'success !' }));

app.use(notFound);
app.use(errorHandler);

const server = app.listen(serverConfig.port, serverConfig.host, () => {
  console.log(`tia-main-api listening on http://${serverConfig.host}:${serverConfig.port}`);
});

server.on('error', (err) => {
  console.error('server start failed:', err);
  process.exit(1);
});

/** 平滑退出 */
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log(`${signal} received, closing server`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
