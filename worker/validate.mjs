/**
 * 请求参数白名单与数值 clamp（纯函数，便于单测）。
 * 约束：不读取 env 密钥、不回显原始 body。
 * 两类处理要分清：messages / model 非法 → 返回 400；
 * temperature / max_tokens 越界 → 收敛到边界值，不报错。
 */

export const ALLOWED_MODELS = ['qwen-plus', 'qwen-vl-max', 'qwen-vl-plus', 'deepseek-chat', 'qwen-turbo'];
export const WORKER_VERSION = '2.10.0';

const CHAT_MAX_MESSAGES = 12;
const CHAT_MAX_CONTENT = 8000;

export function pickEnum(value, allowed, fallback) {
  return allowed && allowed.indexOf(value) >= 0 ? value : fallback;
}

export function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > CHAT_MAX_MESSAGES) return false;
  for (const m of messages) {
    if (!m || typeof m !== 'object' || typeof m.role !== 'string') return false;
    const c = m.content;
    if (typeof c === 'string') {
      if (c.length > CHAT_MAX_CONTENT) return false;
    } else if (Array.isArray(c)) {
      for (const part of c) {
        if (!part || typeof part !== 'object') return false;
        if (part.type === 'text' && String(part.text || '').length > CHAT_MAX_CONTENT) return false;
      }
    } else {
      return false;
    }
  }
  return true;
}

export function sanitizeChat(body, extraModels) {
  const b = body && typeof body === 'object' ? body : {};
  const allowed = ALLOWED_MODELS.concat(Array.isArray(extraModels) ? extraModels.filter(Boolean) : []);
  if (!validMessages(b.messages)) {
    return { ok: false, error: 'messages 必须是 1–12 条的合法数组', status: 400 };
  }
  if (b.model !== undefined && allowed.indexOf(b.model) < 0) {
    return { ok: false, error: '不支持的模型', status: 400 };
  }
  const temperature = clampNumber(b.temperature, 0, 1, 0);
  const max_tokens = b.max_tokens === undefined ? undefined : clampNumber(b.max_tokens, 1, 2000, undefined);
  return {
    ok: true,
    messages: b.messages,
    model: b.model,
    temperature: temperature,
    max_tokens: max_tokens
  };
}

export function sanitizeNlu(body) {
  const b = body && typeof body === 'object' ? body : {};
  const raw = typeof b.text === 'string' ? b.text : '';
  const text = raw.slice(0, 200);
  if (!text.trim()) return { ok: false, error: 'empty', status: 400 };
  return { ok: true, text: text };
}

export function sanitizeSkin(body) {
  const b = body && typeof body === 'object' ? body : {};
  const stage = pickEnum(b.stage, ['questions', 'analysis'], 'analysis');
  const image = String(b.image || '');
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
    return { ok: false, error: 'bad_image', status: 400 };
  }
  if (image.length > 8 * 1024 * 1024) {
    return { ok: false, error: 'image_too_large', status: 413 };
  }
  return {
    ok: true,
    stage: stage,
    image: image,
    text: String(b.text || '').slice(0, 300),
    features: b.features && typeof b.features === 'object' ? b.features : null,
    answers: b.answers && typeof b.answers === 'object' ? b.answers : null
  };
}

export function buildHealth(env) {
  const e = env || {};
  const dl = Number(e.SKIN_AI_DAILY_LIMIT);
  return {
    ok: true,
    version: WORKER_VERSION,
    llm: !!e.LLM_API_KEY,
    skin: e.SKIN_AI_ENABLED === 'true',
    kv: !!e.FEEDBACK_KV,
    skinDailyLimit: Number.isFinite(dl) && dl > 0 ? Math.floor(dl) : 20
  };
}