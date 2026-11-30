import mysql from 'mysql2/promise';
import { dbConfig } from './index.js';

let pool;

/** 懒创建连接池：数据库不可用时不会阻塞服务启动，只在请求时报错 */
export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 5,
      connectTimeout: 3000,
      charset: 'utf8mb4',
    });
  }
  return pool;
}

/** 查询多行 */
export async function query(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

/** 执行写入 */
export async function execute(sql, params = []) {
  const [result] = await getPool().execute(sql, params);
  return result;
}

/** 连接可用性探测（用于健康检查，不抛错） */
export async function ping() {
  try {
    await query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export default { query, execute, ping, getPool };
