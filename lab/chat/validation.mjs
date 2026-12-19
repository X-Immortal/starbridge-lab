/** 只把约定字段送进业务层。昵称、机器人标志和时间都由服务端决定。 */
export class RequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function nickname(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || !name.isWellFormed() || [...name].length > 16 ||
      /[\p{Cc}\p{Cf}]/u.test(name) || ['小星', '阿舟'].includes(name)) {
    throw new RequestError(400, 'INVALID_NAME', '昵称需为 1 到 16 个字符。请避开控制字符和机器人名字小星、阿舟。');
  }
  return name;
}

export function checkImage(value) {
  const match = typeof value === 'string' && /^data:image\/(png|jpeg);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(value);
  if (match) {
    const [, type, base64] = match;
    const bytes = Buffer.from(base64, 'base64');
    const signature = type === 'png' ? '89504e470d0a1a0a' : 'ffd8ff';
    if (bytes.length <= 128 * 1024 && bytes.toString('base64') === base64 &&
        bytes.subarray(0, signature.length / 2).toString('hex') === signature) return;
  }
  throw new RequestError(400, 'INVALID_IMAGE', '请发送 128 KiB 以内的 PNG 或 JPEG 图片，使用完整的 base64 data URL。');
}

export function messageInput({ clientId, text, replyTo, image }) {
  if (typeof clientId !== 'string' || !/^[a-zA-Z0-9_-]{8,64}$/.test(clientId)) {
    throw new RequestError(400, 'INVALID_CLIENT_ID', 'clientId 需为 8 到 64 位英文字母、数字、下划线或短横线。');
  }
  if (image !== undefined) checkImage(image);
  if (typeof text !== 'string' || !text.isWellFormed() || [...text].length > 500 || (!image && !text.trim())) {
    throw new RequestError(400, 'INVALID_TEXT', '请填写 text 字符串，最多 500 个字符。单独发图片时填空字符串。');
  }
  if (replyTo !== undefined && (!Number.isSafeInteger(replyTo) || replyTo <= 0)) {
    throw new RequestError(400, 'INVALID_REPLY', 'replyTo 需为本房间的正整数消息编号。');
  }
  return { clientId, text, replyTo, image };
}

export function checkCursor(after, latest) {
  if (!/^(0|[1-9][0-9]*)$/.test(after) || Number(after) > latest) {
    throw new RequestError(400, 'INVALID_CURSOR', 'after 需为 0 或本房间已读到的消息编号。请从 0 重新拉取。');
  }
  return Number(after);
}
