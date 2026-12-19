import events from './events.json' with { type: 'json' };

export const activityNames = Object.keys(events);
export const lookup = {
  type: 'function',
  function: {
    name: 'lookup_event',
    description: '查询星桥校园虚构活动的地点和时间，每次限一个活动。',
    parameters: {
      type: 'object',
      properties: { event: { type: 'string', enum: activityNames } },
      required: ['event'],
      additionalProperties: false
    }
  }
};

// 工具说明只给模型阅读。执行前由程序独立检查名称、参数形状与取值。
export function execute(call) {
  if (call?.type !== 'function' || call.function?.name !== 'lookup_event') return null;
  if (typeof call.id !== 'string' || !call.id || call.id.length > 256) return null;
  const raw = call.function.arguments;
  if (typeof raw !== 'string' || raw.length > 256) return null;
  let args;
  try {
    args = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof args?.event !== 'string' || Object.keys(args).length !== 1) return null;
  if (!Object.hasOwn(events, args.event)) return null;
  return { event: args.event, ...events[args.event] };
}
