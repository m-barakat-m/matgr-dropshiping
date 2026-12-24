/** بيانات تجريبية للتصميم إلى أن تتوفر عقود المنتجات */
export const products = [
  { id: "1", name: "Cotton T-Shirt", category: "clothes", price: 250, stock: 42 },
  { id: "2", name: "Leather Wallet", category: "accessories", price: 320, stock: 3 },
  { id: "3", name: "Running Shoes", category: "shoes", price: 1150, stock: 0 },
  { id: "4", name: "Canvas Bag", category: "accessories", price: 410, stock: 18 },
] as const;

export const categories = ["clothes", "shoes", "accessories"] as const;
export const LOW_STOCK = 5;
