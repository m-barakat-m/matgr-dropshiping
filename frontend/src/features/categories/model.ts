/** docs/02 | Categories */
export interface Category {
  id: string;
  parentId: string | null;
  slug: string;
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

export type CategoryBody = Pick<Category, "parentId" | "name" | "sortOrder">;

/** التصنيف نفسه وكل ما تحته: لا يصلح أي منها أباً له */
export const descendants = (categories: Category[], id: string): Set<string> => {
  const found = new Set([id]);
  for (const { category } of categoryTree(categories)) if (category.parentId && found.has(category.parentId)) found.add(category.id);
  return found;
};
