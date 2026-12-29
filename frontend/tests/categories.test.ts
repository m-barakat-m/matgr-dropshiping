import { describe, expect, it } from "vitest";
import { categoryTree, descendants, isSortOrder } from "@/features/categories/model";

const item = (id: string, parentId: string | null, sortOrder: number) => ({ id, parentId, sortOrder, slug: id, name: { ar: id } });

describe("categories", () => {
  it("orders children under parents and keeps orphans at the root", () => {
    const tree = categoryTree([item("b", null, 2), item("child", "a", 1), item("a", null, 1), item("orphan", "gone", 3)]);
    expect(tree.map((node) => [node.category.id, node.depth])).toEqual([["a", 0], ["child", 1], ["b", 0], ["orphan", 0]]);
  });

  it("excludes a category and its children from parent choices", () => {
    const list = [item("a", null, 1), item("b", "a", 1), item("c", "b", 1), item("d", null, 2)];
    expect([...descendants(list, "a")]).toEqual(["a", "b", "c"]);
  });

  it("accepts an empty or whole sort order", () => {
    expect([isSortOrder(""), isSortOrder("5"), isSortOrder("-1"), isSortOrder("1.5")]).toEqual([true, true, false, false]);
  });
});
