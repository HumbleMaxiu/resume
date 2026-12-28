import test from 'node:test'
import assert from 'node:assert/strict'
import { runAgent } from './loop.mts'
import { execute, simulateModel } from './refund.mts'

const ask = (question: string) => runAgent(question, simulateModel, execute)

test('三轮决策、两次查询，调用和返回值一一对应', async () => {
  const trace = await ask('订单 10086 还没到账？')
  assert.deepEqual(trace.map(m => m.type), ['user', 'call', 'result', 'call', 'result', 'answer'])
  assert.deepEqual(trace.filter(m => m.type === 'call').map(m => m.name), ['getOrder', 'getRefundStatus'])
  assert.deepEqual(trace.filter(m => m.type === 'result').map(m => m.callId),
                   trace.filter(m => m.type === 'call').map(m => m.id))
  const final = trace.at(-1)
  assert.ok(final?.type === 'answer')
  assert.match(final.text, /银行处理中.*3 天.*没有提供确切到账时间/)
})

for (const [question, calls, reply] of [
  ['怎么还没到账？', 0, '请先提供五位订单号。'],
  ['订单 10087 退款了吗？', 1, '该订单暂无退款记录。'],
  ['订单 99999 呢？', 1, '订单不存在或不可见'],
] as const) {
  test(question, async () => {
    const trace = await ask(question)
    assert.equal(trace.filter(m => m.type === 'call').length, calls)
    assert.deepEqual(trace.at(-1), { type: 'answer', text: reply })
  })
}

test('越权工具被拒绝，即使模型提出请求', async () => {
  await assert.rejects(runAgent('退款', async () => ({
    type: 'call', id: 'x', name: 'issueRefund', args: { orderId: '10086' }
  }), execute), /未授权/)
})

test('无效的工具参数被拒绝', async () => {
  await assert.rejects(execute({ type: 'call', id: 'x', name: 'getOrder', args: { orderId: 10086 } }), /五位数字字符串/)
})

test('模型一直请求工具时，程序按轮次上限停止', async () => {
  let calls = 0
  await assert.rejects(runAgent('查订单', async () => ({
    type: 'call', id: String(++calls), name: 'getOrder', args: { orderId: '10086' }
  }), execute, 2), /轮次上限/)
  assert.equal(calls, 2)
})
