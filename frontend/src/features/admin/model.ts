/** قيمة غير سالبة بحد أقصى منزلتين عشريتين */
export const isCreditLimit = (value: string) => /^\d{1,9}(\.\d{1,2})?$/.test(value.trim());
