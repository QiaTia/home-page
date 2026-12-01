import http from "axios-fetch-mini";

/** 后端 API 地址（构建期可用 VITE_API_BASE 覆盖） */
http.defaults.baseUrl = import.meta.env.VITE_API_BASE || 'https://37mtjgmjr6aom913hhd.traesite.cn';
// 错误必须继续抛出，返回 e 会把失败变成 resolve，调用方拿到 Error 后渲染会崩溃
http.interceptors.response.use(({ data }) => data, e => Promise.reject(e));

export default http;

// export default fetch;