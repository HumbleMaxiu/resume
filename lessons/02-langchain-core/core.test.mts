import assert from 'node:assert/strict'
import test from 'node:test'
import { ToolInputParsingException } from '@langchain/core/tools'
import { AIMessage, ToolMessage } from 'langchain'
import { answerSchema, offlineExample } from './agent.mts'
import { getRefund } from './refund.mts'

test('不用模型也能调用工具，区分三种业务状态', async () => {
  assert.deepEqual(await getRefund.invoke({ orderId: '10086' }),
    { status: 'PROCESSING', channel: '银行', elapsedDays: 3 })
  assert.deepEqual(await getRefund.invoke({ orderId: '10087' }), { status: 'NO_REFUND' })
  assert.deepEqual(await getRefund.invoke({ orderId: '99999' }), { status: 'NOT_VISIBLE' })
})

test('参数格式不符，由工具拒绝', async () => {
  await assert.rejects(getRefund.invoke({ orderId: 'abc' }), ToolInputParsingException)
})

test('用订单号查询时，框架执行工具并回传匹配的消息', async () => {
  const { messages, structuredResponse } = await offlineExample()
  const calls = messages.filter(AIMessage.isInstance).flatMap(m => m.tool_calls ?? [])
  assert.deepEqual(calls.map(call => call.name), ['get_refund', 'RefundAnswer'])
  const receipt = messages.filter(ToolMessage.isInstance).find(m => m.name === 'get_refund')
  assert.ok(receipt)
  assert.equal(receipt.tool_call_id, calls[0].id)
  assert.deepEqual(JSON.parse(String(receipt.content)), await getRefund.invoke({ orderId: '10086' }))
  assert.equal(structuredResponse.status, 'PROCESSING')
})

test('缺少订单号的脚本只追问，没有调用业务工具', async () => {
  const result = await offlineExample(true)
  assert.equal(result.messages.some(m => ToolMessage.isInstance(m) && m.name === 'get_refund'), false)
  assert.equal(result.structuredResponse.status, 'NEED_ID')
})

test('输出校验能拒绝未知枚举，但无法判断事实真伪', () => {
  assert.equal(answerSchema.safeParse({ status: 'OTHER', answer: '未知' }).success, false)
  assert.equal(answerSchema.safeParse({ status: 'PROCESSING', answer: '明天必定到账' }).success, true)
})
