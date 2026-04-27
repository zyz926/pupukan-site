/** 后台可设置的订单状态（含履约与取消） */
export const ADMIN_ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type AdminOrderStatusValue = (typeof ADMIN_ORDER_STATUSES)[number];

export const ADMIN_ORDER_STATUS_LABELS: Record<AdminOrderStatusValue, string> = {
  PENDING_PAYMENT: "待付款",
  PAID: "已付款",
  SHIPPED: "已发货",
  COMPLETED: "已完成",
  CANCELLED: "已取消",
};

export function isAdminOrderStatus(s: string): s is AdminOrderStatusValue {
  return (ADMIN_ORDER_STATUSES as readonly string[]).includes(s);
}
