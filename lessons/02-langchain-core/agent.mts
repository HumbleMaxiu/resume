import { createAgent, FakeToolCallingModel, HumanMessage, toolStrategy } from 'langchain'
import type { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { z } from 'zod'
import { getRefund } from './refund.mts'

export const instructions = [
  '你是退款查询助手。用户有五位订单号时必须先调用 get_refund，按返回值回答。',
  '缺少订单号时不要查订单，返回 NEED_ID 并追问。不要猜测到账时间。',
  'NOT_VISIBLE 表示订单不存在或不可见，NO_REFUND 表示订单可见但暂无退款记录。',
  '最后用 RefundAnswer 提交状态与中文答复。',
].join('\n')

export const answerSchema = z.object({
  status: z.enum(['PROCESSING', 'NO_REFUND', 'NOT_VISIBLE', 'NEED_ID']),
  answer: z.string().min(1).describe('简短的中文用户答复'),
}).meta({ title: 'RefundAnswer' })

export function ask(model: BaseChatModel, question: string) {
  const agent = createAgent({
    model,
    systemPrompt: instructions,
    tools: [getRefund],
    responseFormat: toolStrategy(answerSchema),
  })
  return agent.invoke({ messages: [new HumanMessage(question)] }, { recursionLimit: 10 })
}

// 实验二：预先编好每轮输出。假模型不读懂问题，也不会推导答案。
// 每次实验创建新实例，避免不同运行共享模型的脚本进度。
export function offlineExample(missingId = false) {
  if (missingId) {
    return ask(new FakeToolCallingModel({ toolCalls: [
      [{ id: 'final', name: 'RefundAnswer', args: { status: 'NEED_ID', answer: '请提供五位订单号。' } }],
    ] }), '我的退款怎么还没到账？')
  }

  const model = new FakeToolCallingModel({ toolCalls: [
    [{ id: 'query', name: 'get_refund', args: { orderId: '10086' } }],
    [{ id: 'final', name: 'RefundAnswer', args: {
      status: 'PROCESSING', answer: '退款已在银行处理 3 天，暂时无法确认到账时间。',
    } }],
  ] })
  return ask(model, '订单 10086 的退款到哪了？')
}
