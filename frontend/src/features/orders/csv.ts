import { cairoDay, type Order } from "./model";

/**
 * اسم العميل نص يكتبه الزائر: ما يبدأ برمز معادلة تنفذه برامج الجداول،
 * فيُسبق بعلامة اقتباس مفردة.
 */
function cell(value: string | number) {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** الهاتف يُسبق بمسافة جدولة حتى لا يفقد صفره الأول */
const phone = (value: string) => `"\t${value.replaceAll('"', '""')}"`;

export const ordersCsv = (orders: Order[]) => [
  "number,date,status,total,currency,customer,phone",
  ...orders.map((order) => [
    cell(order.number), cell(cairoDay(order.createdAt)), cell(order.status), cell(order.total), cell(order.currency),
    cell(order.customer?.name ?? ""), phone(order.customer?.phone ?? ""),
  ].join(",")),
].join("\r\n");
