/** 通用配置：均可用环境变量覆盖，未设置时回退到原 Deno 服务的默认值 */

export const DefaultPageSize = 12;

/** 网易云存储（NOS） */
export const _nos = {
  bucket: process.env.NOS_BUCKET || 'tia',
  exp: 60 * 60 * 2,
  accessKey: process.env.NOS_ACCESS_KEY || '9aed4e3200cc4de18088f659475e4868',
  secretKey: process.env.NOS_SECRET_KEY || 'f71d06331e1d4522a31ed53be911a1da',
  MimeLimit: '',
  path: 'wx',
  api: process.env.NOS_API || 'http://i.qiatia.cn',
};

/** MySQL 连接参数 */
export const dbConfig = {
  host: process.env.DB_HOST || 'mysql.sqlpub.com',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'tia_wx_serve',
  password: process.env.DB_PASSWORD || 'za75UE5hOYRrQSbB',
  database: process.env.DB_NAME || 'wx_serve',
};

/** Azure 语音服务 */
export const azureConfig = {
  key: process.env.AZURE_SPEECH_KEY || 'f1ad2b71c8a74a7192e5330c46e9ab2e',
  region: process.env.AZURE_SPEECH_REGION || 'southeastasia',
};

/** 服务监听配置：FunctionWeb 通过 PORT 注入端口 */
export const serverConfig = {
  port: Number(process.env.PORT) || 8000,
  host: process.env.HOST || '0.0.0.0',
};

/** 数据库不可用时用于兜底的发音人列表 */
export const fallbackVoiceList = [
  { id: 0, name: 'Microsoft Server Speech Text to Speech Voice (en-US, JennyNeural)', extra: '女声 · 美式英语', sex: 1 },
  { id: 1, name: 'Microsoft Server Speech Text to Speech Voice (en-US, GuyNeural)', extra: '男声 · 美式英语', sex: 0 },
  { id: 2, name: 'Microsoft Server Speech Text to Speech Voice (en-US, AriaNeural)', extra: '女声 · 美式英语', sex: 1 },
  { id: 3, name: 'Microsoft Server Speech Text to Speech Voice (zh-CN, XiaoxiaoNeural)', extra: '女声 · 中文', sex: 1 },
  { id: 4, name: 'Microsoft Server Speech Text to Speech Voice (zh-CN, YunxiNeural)', extra: '男声 · 中文', sex: 0 },
];
