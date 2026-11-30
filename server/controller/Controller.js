/** 统一响应封装，保持与原 Deno/Oak 服务一致的结构 */
export default class Controller {
  static Response(res, data, msg = 'success !', code = 200) {
    res.json({ code, data, msg });
  }

  static getQuery(req) {
    return { ...req.query };
  }

  static Throw(res, msg = 'fail !', code = 400) {
    res.json({ code, msg });
  }
}
