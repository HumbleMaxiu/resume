# AI Agent 学习笔记与实践

用 TypeScript 逐步搭建一个模拟退款排查助手。所有订单和退款记录均为虚构数据。

## 第一节 · Agent 核心原理

[打开讲义](lessons/01-agent-loop/README.md) · [读循环源码](lessons/01-agent-loop/loop.mts) · [看测试用例](lessons/01-agent-loop/loop.test.mts)

需要 Node.js 22.16 或更新版本。在仓库根目录运行以下命令，无需安装依赖或配置 API Key。

```sh
node --experimental-strip-types lessons/01-agent-loop/demo.mts
node --experimental-strip-types --test lessons/01-agent-loop/loop.test.mts
```

本节用可重复的模拟模型演示工具调用协议，真实执行本地函数。日志会标明每轮是谁发出了请求、谁返回了结果，以及循环何时停止。
