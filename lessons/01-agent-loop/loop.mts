// 课堂用的简化消息格式，保留工具调用与结果之间的关联 ID。
export type Call = { type: 'call'; id: string; name: string; args: unknown }
export type Answer = { type: 'answer'; text: string }
export type Message =
  | { type: 'user'; text: string }
  | Call
  | { type: 'result'; callId: string; data: unknown }
  | Answer

export type Decide = (messages: readonly Message[]) => Promise<Call | Answer>
export type Execute = (call: Call) => Promise<unknown>

export async function runAgent(question: string, decide: Decide, execute: Execute, maxRounds = 5) {
  const messages: Message[] = [{ type: 'user', text: question }]

  for (let round = 1; round <= maxRounds; round++) {
    // 1. 将已知信息交给模型。每轮只允许提出一个调用或给出答案。
    const next = await decide(messages)
    messages.push(next)
    if (next.type === 'answer') return messages

    // 2. 由程序检查权限、校验参数并执行工具。工具异常向上传递，停止本次运行。
    const data = await execute(next)

    // 3. 将结果和请求配对。下一轮模型才能看到这次查询的结果。
    messages.push({ type: 'result', callId: next.id, data })
  }

  throw new Error('达到轮次上限，未取得最终答案。')
}
