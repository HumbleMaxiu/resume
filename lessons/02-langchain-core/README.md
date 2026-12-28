# 第二节 · LangChain 核心模块

**问题：同一个退款工具，谁来决定要不要查？** 先用普通代码直接调用，再把工具交给 Agent，最后用新问题验证真实模型的选择。

在仓库根目录使用 Node.js 22.16 或更新版本。新克隆的项目先执行 `npm ci`。Node 22.16 可能会打印 Type Stripping 实验性功能提醒，不影响示例。

## 实验一 · 没有模型，工具能做什么？

打开 [refund.mts](refund.mts)。这里用 `tool` 包装了普通异步函数。工具名和描述供调用方识别用途，Zod 描述并校验输入。函数体定义业务行为。实验只有虚构的订单。

```sh
npm run lesson:02:tool -- 10086
npm run lesson:02:tool -- 10087
npm run lesson:02:tool -- 99999
npm run lesson:02:tool -- abc
```

先预测哪些输入能进入函数体，然后再对照结果。

| 输入 | 工具表现 | 发生在哪里 |
| --- | --- | --- |
| 10086 | PROCESSING，银行处理 3 天 | 业务查询 |
| 10087 | NO_REFUND，暂无退款 | 业务查询 |
| 99999 | NOT_VISIBLE，不存在或不可见 | 业务查询 |
| abc | 校验失败，预期退出码为 1 | 执行业务函数前 |

[入口](tool-demo.mts) 中只有 `getRefund.invoke({ orderId })`。和调用其他异步函数一样，由你写的代码直接指定输入和执行时机。这里没有模型决策。通过格式校验也不代表这笔订单对当前用户可见。

## 实验二 · 让真实的 Agent 循环执行固定脚本

第一节我们手写了循环。这次在 [agent.mts](agent.mts) 中用 `createAgent` 组装它。

```sh
npm run lesson:02
npm run lesson:02 -- --missing
```

第一条模拟用户提供订单号，第二条模拟用户只问“怎么还没到账”。观察日志，找出第二条中消失的业务调用。

| 模块 | 在本例中的作用 |
| --- | --- |
| Model | `FakeToolCallingModel` 按预设顺序返回模型消息。换成 ChatOpenAI 后才会基于输入推理。 |
| Prompt | `systemPrompt` 规定有订单号先查、缺少订单号先追问，不能承诺到账日期。 |
| Messages | `HumanMessage` 传入问题，`AIMessage.tool_calls` 表达请求，`ToolMessage` 带回结果。 |
| Tools | `get_refund` 执行只读查询。工具返回值通过调用 ID 对应到请求。 |
| createAgent | 组织模型和工具之间的多轮交互。本例额外设置图执行步数上限。 |
| Structured Output | `toolStrategy(answerSchema)` 允许模型通过 RefundAnswer 提交状态和答复。程序读取 `result.structuredResponse`。 |

示例入口 [demo.mts](demo.mts) 只打印关键事件。看见两次“模型请求”时，注意区分一次业务查询和一次格式化答复。`RefundAnswer` 由框架根据输出 schema 创建，不会再查一次订单。

### 一个能暴露模拟模型局限的小实验

把 [refund.mts](refund.mts) 中的 `elapsedDays: 3` 临时改成 `elapsedDays: 5`，再运行 `npm run lesson:02`，观察工具返回值和最终回答。做完后恢复原值。

你会看到工具返回 5 天，模拟答复仍写 3 天。因为两次模型输出提前写好了，工具确实执行了，模型却没有读懂结果。结构化输出保证字段符合约定，事实依据还要单独检查。[测试](core.test.mts) 演示了格式正确但没有依据的回答。

## 实验三 · 换成真实模型（可选）

选择支持工具调用的聊天模型即可，无需本地部署。本例使用 `@langchain/openai`。通过终端环境变量提供 `OPENAI_API_KEY` 和 `OPENAI_MODEL`，脚本没有自动加载 .env。不要将密钥写进代码、日志或 Git。真实请求会把示例问题和工具结果发送给模型服务，可能产生费用。请只使用虚构数据。

```sh
npm run lesson:02:live -- "我退的钱去哪了？单号是 10086。"
npm run lesson:02:live -- "还没收到钱，帮我看一下。"
npm run lesson:02:live -- "订单 10087 明天肯定会到账吧？"
```

1. 第一题应该调用 get_refund，回答银行处理中，避免承诺到账日期。
2. 第二题应该追问订单号，不能猜一个编号。
3. 第三题应该根据 NO_REFUND 指出尚无退款记录，避免顺着问题编造日期。

若结果出错，按顺序检查模型选的工具、工具收到的参数、工具返回的事实和最终答复。系统提示词是给模型的行为指引，关键业务权限仍应在程序中执行。

## 复盘

- `getRefund.invoke` 与 `agent.invoke` 各自接收什么输入？谁决定工具的执行时机？
- 工具输入 schema 和最终答复 schema 分别限制了什么？
- 如果只改系统提示词，离线脚本会改变决策吗？为什么？

运行 `npm test` 可检查前两节的离线行为。参考 [模型](https://docs.langchain.com/oss/javascript/langchain/models) · [消息](https://docs.langchain.com/oss/javascript/langchain/messages) · [工具](https://docs.langchain.com/oss/javascript/langchain/tools) · [结构化输出](https://docs.langchain.com/oss/javascript/langchain/structured-output)。
