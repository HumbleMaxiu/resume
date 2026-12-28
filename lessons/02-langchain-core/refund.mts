import { tool } from 'langchain'
import { z } from 'zod'

// 输入约束只管格式。哪些订单可见，仍由业务代码决定。
export const orderInput = z.object({
  orderId: z.string().regex(/^[0-9]{5}$/, '订单号应为五位数字字符串'),
})

export const getRefund = tool(
  async ({ orderId }) => {
    if (orderId === '10086') return { status: 'PROCESSING', channel: '银行', elapsedDays: 3 }
    if (orderId === '10087') return { status: 'NO_REFUND' }
    return { status: 'NOT_VISIBLE' }
  },
  {
    name: 'get_refund',
    description: '按五位订单号查询当前用户可见订单的退款状态。只读，无法发起退款。',
    schema: orderInput,
  },
)
