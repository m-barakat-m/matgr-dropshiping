/** الحقول كما في جدول categories (migration 6) إلى أن تُوثق العقود */
export interface Category {
  id: string;
  parentId: string | null;
  name: Record<string, string>;
  sortOrder: number;
}

export interface CategoryNode {
  category: Category;
  depth: number;
}

/** الأبناء تحت آبائهم، والترتيب بـ sortOrder. ما ليس له أب موجود يُعرض في الجذر */
export function categoryTree(categories: Category[]): CategoryNode[] {
  const ids = new Set(categories.map((category) => category.id));
  const parentOf = (category: Category) => (category.parentId && ids.has(category.parentId) ? category.parentId : null);
  const walk = (parentId: string | null, depth: number): CategoryNode[] =>
    categories
      .filter((category) => parentOf(category) === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .flatMap((category) => [{ category, depth }, ...walk(category.id, depth + 1)]);
  return walk(null, 0);
}

export const isSortOrder = (input: string) => /^\d{0,6}$/.test(input);
