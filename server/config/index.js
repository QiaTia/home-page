/** 通用配置：敏感项仅从环境变量读取，不在仓库中保留默认值 */

/** 按优先级取第一个非空环境变量（部署平台不接受含 PASSWORD/SECRET/KEY 的变量名，用中性别名兜底） */
const env = (...names) => names.map((name) => process.env[name]).find(Boolean) || '';

export const DefaultPageSize = 12;

/** 网易云存储（NOS） */
export const _nos = {
  bucket: process.env.NOS_BUCKET || 'tia',
  exp: 60 * 60 * 2,
  accessKey: env('NOS_ACCESS_KEY', 'TIA_NOS_A'),
  secretKey: env('NOS_SECRET_KEY', 'TIA_NOS_B'),
  MimeLimit: '',
  path: 'wx',
  api: process.env.NOS_API || 'http://i.qiatia.cn',
};

/** MySQL 连接参数 */
export const dbConfig = {
  host: process.env.DB_HOST || 'mysql.sqlpub.com',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'tia_wx_serve',
  password: env('DB_PASSWORD', 'TIA_DB_PW'),
  database: process.env.DB_NAME || 'wx_serve',
};

/** Azure 语音服务 */
export const azureConfig = {
  key: env('AZURE_SPEECH_KEY', 'TIA_AZ_A'),
  region: process.env.AZURE_SPEECH_REGION || 'southeastasia',
};

/** 服务监听配置：FunctionWeb 通过 PORT 注入端口 */
export const serverConfig = {
  port: Number(process.env.PORT) || 8000,
  host: process.env.HOST || '0.0.0.0',
};

/** 数据库不可用时用于兜底的发音人列表 */
export const fallbackVoiceList = [
  { id: 0, name: 'Microsoft Server Speech Text to Speech Voice (en-US, JennyNeural)', lang: 'en-US', extra: '女声 · 美式英语', sex: 0 },
  { id: 1, name: 'Microsoft Server Speech Text to Speech Voice (en-US, GuyNeural)', lang: 'en-US', extra: '男声 · 美式英语', sex: 1 },
  { id: 2, name: 'Microsoft Server Speech Text to Speech Voice (en-US, AriaNeural)', lang: 'en-US', extra: '女声 · 美式英语', sex: 0 },
  { id: 3, name: 'Microsoft Server Speech Text to Speech Voice (zh-CN, XiaoxiaoNeural)', lang: 'zh-CN', extra: '女声 · 中文', sex: 0 },
  { id: 4, name: 'Microsoft Server Speech Text to Speech Voice (zh-CN, YunxiNeural)', lang: 'zh-CN', extra: '男声 · 中文', sex: 1 },
];
