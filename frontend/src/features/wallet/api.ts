import { ApiError, request } from "@/lib/api";
import type { Topup, TopupDraft, Transaction } from "./model";

export interface Balance {
  balance: string | number;
  creditLimit: string | number;
  availableCredit: string | number;
  lockedOrders: number;
}

export const getBalance = () => request<Balance>("/wallet");
export const listTopups = () => request<Topup[]>("/wallet/topup-requests");
export const listTransactions = () => request<Transaction[]>("/wallet/transactions");

interface UploadTicket {
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
}

/** رفع الإيصال إلى التخزين الخاص برابط موقع، ثم إنشاء الطلب بمفتاحه */
export async function requestTopup(draft: TopupDraft, receipt: File) {
  const ticket = await request<UploadTicket>("/wallet/receipts/upload-url", {
    method: "POST",
    body: { contentType: receipt.type, size: receipt.size },
  });
  const uploaded = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body: receipt });
  if (!uploaded.ok) throw new ApiError("STORAGE_ERROR");
  return request<Topup>("/wallet/topup-requests", { method: "POST", body: { ...draft, receiptKey: ticket.key } });
}
