import { transaction, type Context, type Pool } from './context.ts';
import type { Localized } from './product-repository.ts';

export interface CustomerHistory {
  confirmed: number;
  unconfirmed: number;
  received: number;
  refused: number;
}

export interface OrderItemInput {
  productId: string;
  variantId: string;
  productName: Localized;
  quantity: number;
  unitPrice: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  isLocked: boolean;
  totalAmount: string;
  currency: string;
  customerName: string | null;
  customerPhone: string | null;
  shippingAddress: Record<string, unknown> | null;
  createdAt: string;
  history: CustomerHistory | null;
}

export type OrderActor = Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>;

export function postgresOrderRepository(pool: Pool) {
  return {
    async createOrder(
      actor: OrderActor,
      input: {
        customerId?: string | null;
        customerName: string;
        customerPhone: string;
        currency: string;
        shippingAddress: Record<string, unknown>;
        items: OrderItemInput[];
        totalAmount: string;
      },
    ): Promise<OrderRecord> {
      return transaction(pool, actor, async (db) => {
        const { rows } = await db.query(
          `INSERT INTO orders (
             store_id, customer_id, customer_name, customer_phone,
             total_amount, currency, shipping_address
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
           RETURNING id, order_number::text AS "orderNumber", status, is_locked AS "isLocked",
                     total_amount::text AS "totalAmount", currency,
                     customer_name AS "customerName", customer_phone AS "customerPhone",
                     shipping_address AS "shippingAddress", created_at::text AS "createdAt"`,
          [
            actor.storeId,
            input.customerId ?? null,
            input.customerName,
            input.customerPhone,
            input.totalAmount,
            input.currency,
            JSON.stringify(input.shippingAddress),
          ],
        );
        const order = rows[0]!;

        // ترتيب البنود حسب variant_id يمنع الـ deadlocks عند حجز المخزون ذرياً
        const sortedItems = [...input.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const item of sortedItems) {
          await db.query(
            `INSERT INTO order_items (
               store_id, order_id, product_id, variant_id, product_name, quantity, unit_price
             )
             VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
            [
              actor.storeId,
              order.id,
              item.productId,
              item.variantId,
              JSON.stringify(item.productName),
              item.quantity,
              item.unitPrice,
            ],
          );
        }

        const isLocked = Boolean(order.isLocked);
        return {
          id: order.id as string,
          orderNumber: order.orderNumber as string,
          status: order.status as string,
          isLocked,
          totalAmount: order.totalAmount as string,
          currency: (order.currency as string).trim(),
          customerName: isLocked ? null : (order.customerName as string),
          customerPhone: isLocked ? null : (order.customerPhone as string),
          shippingAddress: isLocked ? null : (order.shippingAddress as Record<string, unknown>),
          createdAt: order.createdAt as string,
          history: null,
        };
      });
    },

    listOrders: (actor: OrderActor, limit = 20) =>
      transaction(pool, actor, async (db) => {
        const { rows } = await db.query(
          `SELECT o.id, o.order_number::text AS "orderNumber", o.status, o.is_locked AS "isLocked",
                  o.total_amount::text AS "totalAmount", o.currency,
                  o.customer_name AS "customerName", o.customer_phone AS "customerPhone",
                  o.shipping_address AS "shippingAddress", o.created_at::text AS "createdAt",
                  h.confirmed, h.unconfirmed, h.received, h.refused
           FROM orders o
           LEFT JOIN LATERAL app.customer_history(o.id) h ON NOT o.is_locked
           ORDER BY o.created_at DESC, o.order_number DESC
           LIMIT $1`,
          [Math.min(100, Math.max(1, limit))],
        );
        return rows.map((row): OrderRecord => {
          const isLocked = Boolean(row.isLocked);
          return {
            id: row.id as string,
            orderNumber: row.orderNumber as string,
            status: row.status as string,
            isLocked,
            totalAmount: row.totalAmount as string,
            currency: (row.currency as string).trim(),
            customerName: isLocked ? null : (row.customerName as string),
            customerPhone: isLocked ? null : (row.customerPhone as string),
            shippingAddress: isLocked ? null : (row.shippingAddress as Record<string, unknown>),
            createdAt: row.createdAt as string,
            history: isLocked
              ? null
              : {
                  confirmed: Number(row.confirmed ?? 0),
                  unconfirmed: Number(row.unconfirmed ?? 0),
                  received: Number(row.received ?? 0),
                  refused: Number(row.refused ?? 0),
                },
          };
        });
      }),

    updateStatus: (
      actor: OrderActor,
      orderId: string,
      status: string,
      options?: { cancelledBy?: 'customer' | 'merchant'; cancelReason?: string },
    ) =>
      transaction(pool, actor, async (db) => {
        const { rowCount } = await db.query(
          `UPDATE orders
           SET status = $2, cancelled_by = $3, cancel_reason = $4
           WHERE id = $1 AND NOT is_locked`,
          [orderId, status, options?.cancelledBy ?? null, options?.cancelReason ?? null],
        );
        return rowCount === 1;
      }),
  };
}
