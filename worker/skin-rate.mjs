/*
 * 皮肤 AI 调用上限（零依赖纯函数，供 worker/index.js 与测试共用同一份实现）。
 * 分钟级限流仍在 index.js 的 skinRateLimited；这里只做按 IP 的每日总量。
 */
export const SKIN_DAILY_DEFAULT = 20;

/* 生效的每日上限：env.SKIN_AI_DAILY_LIMIT 合法正整数则用它，否则默认 20 */
export function skinDailyLimit(env){
  const n = Number((env || {}).SKIN_AI_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : SKIN_DAILY_DEFAULT;
}

/* 按 UTC+8 取日期，与用户感知一致；now 可注入便于测试 */
export function skinDayKey(ip, now){
  const t = typeof now === 'number' ? now : Date.now();
  const d = new Date(t + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return 'skin:day:' + ip + ':' + y + '-' + m + '-' + day;
}

/* KV 不可用返回 false（不阻断）；未超限写回 count+1，25 小时 TTL 跨日自动过期 */
export async function skinDailyLimited(env, ip){
  if (!env || !env.FEEDBACK_KV) return false;
  const limit = skinDailyLimit(env);
  const key = skinDayKey(ip);
  const n = Number(await env.FEEDBACK_KV.get(key)) || 0;
  if (n >= limit) return true;
  await env.FEEDBACK_KV.put(key, String(n + 1), { expirationTtl: 90000 });
  return false;
}