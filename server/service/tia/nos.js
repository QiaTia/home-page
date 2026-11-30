import crypto from 'node:crypto';
import { _nos } from '../../config/index.js';

const RandomId = (len) => Math.random().toString(36).slice(3, len ? 3 + len : undefined);

/** 按系统时间生成随机文件名 */
function getFileName(type, ti = _nos.path) {
  const now = new Date();
  return `${ti}/${now.getUTCFullYear()}-${now.getMonth() + 1}-${now.getDate()}/${RandomId()}.${type}`;
}

/** 生成 x-nos-token */
export function createToken(type = 'png') {
  const putPolicy = {
    Bucket: _nos.bucket,
    Object: getFileName(type),
    Expires: ~~(Date.now() / 1000) + _nos.exp,
  };
  if (_nos.MimeLimit) putPolicy.MimeLimit = _nos.MimeLimit;
  const encodedPutPolicy = Buffer.from(JSON.stringify(putPolicy)).toString('base64');
  return {
    ...putPolicy,
    token: `UPLOAD ${_nos.accessKey}:${crypto
      .createHmac('sha1', _nos.secretKey)
      .update(encodedPutPolicy)
      .digest('base64')}:${encodedPutPolicy}`,
  };
}

/** 获取 NOS 上传节点 */
export const getApi = (version = '1.0') =>
  fetch(`http://lbs-eastchina1.126.net/lbs?version=${version}&bucketname=${_nos.bucket}`).then((res) => res.json());

/** 获取 NOS 上传参数 */
export async function uploadNos(type) {
  const params = createToken(type);
  const { upload } = await getApi();
  return {
    token: params.token,
    block_url: `${upload[0]}/${params.Bucket}/${params.Object}?version=1.0`,
    upload_url: `${upload[0]}/${params.Bucket}/${params.Object}?complete=${true}&version=1.0&offset=0`,
    file_url: `${_nos.api}/${params.Object}`,
  };
}
