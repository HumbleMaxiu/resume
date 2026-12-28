import type { Decide, Execute } from './loop.mts'

// 假设当前登录用户只有这两笔订单，其他订单一律不可见。
const orders = new Map([
  ['10086', { refundId: 'R42' }],
  ['10087', { refundId: null }],
])

export const execute: Execute = async ({ name, args }) => {
  if (!args || typeof args !== 'object' || !('orderId' in args)
      || typeof args.orderId !== 'string' || !/^\d{5}$/.test(args.orderId)) {
    throw new Error('订单号必须是五位数字字符串')
  }
  const order = orders.get(args.orderId)
  switch (name) {
    case 'getOrder':
      return order ?? { error: '订单不存在或不可见' }
    case 'getRefundStatus':
      return order?.refundId === 'R42'
        ? { status: 'PROCESSING', channel: '银行', elapsedDays: 3 }
        : { error: '没有可见的退款记录' }
    default:
      throw new Error('未授权的工具：' + name)
  }
}

// 离线教学替身。以下 if 分支模拟模型可能返回的消息，不涉及真实推理。
// 替换为真实模型时，向它提供工具说明和参数 schema，并转换消息格式。
export const simulateModel: Decide = async (messages) => {
  const first = messages[0]
  const orderId = first?.type === 'user' ? first.text.match(/\b\d{5}\b/)?.[0] : undefined
  if (!orderId) return { type: 'answer', text: '请先提供五位订单号。' }

  const last = messages.at(-1)
  if (last?.type === 'user') {
    return { type: 'call', id: 'c1', name: 'getOrder', args: { orderId } }
  }
  if (last?.type !== 'result') throw new Error('缺少工具结果')
  const data = last.data
  if (data && typeof data === 'object') {
    if ('error' in data) return { type: 'answer', text: String(data.error) }
    if ('refundId' in data) {
      if (!data.refundId) return { type: 'answer', text: '该订单暂无退款记录。' }
      return { type: 'call', id: 'c2', name: 'getRefundStatus', args: { orderId } }
    }
    if ('status' in data && data.status === 'PROCESSING'
        && 'channel' in data && 'elapsedDays' in data) {
      return { type: 'answer', text: `订单 ${orderId} 的退款仍在${data.channel}处理中，已过 ${data.elapsedDays} 天。当前记录没有提供确切到账时间。` }
    }
  }
  return { type: 'answer', text: '现有信息不足，无法确认退款状态。' }
}
