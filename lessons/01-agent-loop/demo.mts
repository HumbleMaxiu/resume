import { runAgent } from './loop.mts'
import { execute, simulateModel } from './refund.mts'

const question = process.argv.slice(2).join(' ') || '订单 10086 退款三天了，怎么还没到账？'
const messages = await runAgent(question, simulateModel, execute)

let round = 0
for (const message of messages) {
  switch (message.type) {
    case 'user': console.log('用户：', message.text); break
    case 'call':
      console.log(`第 ${++round} 轮 · 模拟模型 → 程序 [${message.id}]`, message.name, message.args)
      break
    case 'result': console.log(`         程序 → 模拟模型 [${message.callId}]`, message.data); break
    case 'answer': console.log(`第 ${++round} 轮 · 最终答复：`, message.text)
  }
}
