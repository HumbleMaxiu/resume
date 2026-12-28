// 实验一：只导入工具，不创建模型或 Agent。
import { ToolInputParsingException } from '@langchain/core/tools'
import { getRefund } from './refund.mts'

const orderId = process.argv[2] ?? '10086'
try {
  const data = await getRefund.invoke({ orderId })
  console.log('程序直接调用', getRefund.name, { orderId })
  console.log('工具返回', data)
} catch (error) {
  if (!(error instanceof ToolInputParsingException)) throw error
  console.error('输入校验失败：请提供五位数字订单号，例如 10086。')
  process.exitCode = 1
}
