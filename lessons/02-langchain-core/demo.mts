import { AIMessage, HumanMessage, ToolMessage } from 'langchain'
import { ask, instructions, offlineExample } from './agent.mts'

async function run(args: string[]) {
  if (args[0] === '--live') {
    // 只有显式选择真实模式才会创建模型客户端。这里只读取环境变量。
    const { OPENAI_API_KEY, OPENAI_MODEL } = process.env
    if (!OPENAI_API_KEY || !OPENAI_MODEL) {
      throw new Error('真实模式需要环境变量 OPENAI_API_KEY 和 OPENAI_MODEL。离线模式请运行 npm run lesson:02。')
    }
    const { ChatOpenAI } = await import('@langchain/openai')
    const model = new ChatOpenAI({ model: OPENAI_MODEL, timeout: 30000, maxRetries: 0 })
    return ask(model, args.slice(1).join(' ') || '订单 10086 的退款到哪了？')
  }
  if (args.length && !(args.length === 1 && args[0] === '--missing')) {
    throw new Error('离线模式只有两段固定脚本。请运行 npm run lesson:02 或 npm run lesson:02 -- --missing。')
  }
  return offlineExample(args[0] === '--missing')
}

const args = process.argv.slice(2)
console.log(args[0] === '--live' ? '真实模型 · 本地模拟订单' : '离线模拟模型 · 预设调用与答复')
try {
  const result = await run(args)
  console.log('系统指令（配置）\n' + instructions)
  for (const msg of result.messages) {
    if (HumanMessage.isInstance(msg)) console.log('用户提问', msg.content)
    if (AIMessage.isInstance(msg)) {
      for (const call of msg.tool_calls ?? []) {
        console.log('模型请求', call.name, call.args)
      }
    }
    if (ToolMessage.isInstance(msg) && msg.name === 'get_refund') {
      console.log('业务工具返回', msg.content)
    }
  }
  if (!result.structuredResponse) throw new Error('未得到符合约定格式的结果。')
  console.log('校验后的结构化输出', result.structuredResponse)
} catch (error) {
  // 不打印模型客户端的请求头或凭据。
  if (args[0] === '--live' && process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL) {
    console.error('真实调用失败，请检查模型名称、工具调用支持、网络和账户配置。', error instanceof Error ? error.name : '')
  } else {
    console.error(error instanceof Error ? error.message : '执行失败')
  }
  process.exitCode = 1
}
