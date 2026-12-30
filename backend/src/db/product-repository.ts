import { isUniqueViolation, transaction, type Context, type Pool } from './context.ts';

export type Localized = Record<string, string>;

export interface CategoryRecord {
  id: string;
  parentId: string | null;
  slug: string;
  name: Localized;
  sortOrder: number;
}

export interface ProductOptionInput {
  name: Localized;
  values: { value: Localized; priceOverride?: string | null }[];
}

export interface ProductVariantInput {
  sku?: string | null;
  price?: string | null;
  stock: number;
  valueIndexes: number[];
}

export interface ProductVariantRecord {
  id: string;
  sku: string | null;
  price: string | null;
  finalPrice: string;
  stock: number;
  isDefault: boolean;
}

export interface ProductRecord {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  basePrice: string;
  images: string[];
  isActive: boolean;
  categoryIds: string[];
  variants: ProductVariantRecord[];
}

export class CatalogConflictError extends Error {
  readonly code: 'SLUG_TAKEN' | 'SKU_TAKEN';
  constructor(code: CatalogConflictError['code']) {
    super(code);
    this.code = code;
  }
}

export function postgresProductRepository(pool: Pool) {
  const ctx = (actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>) => actor;

  return {
    async createCategory(
      actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>,
      input: { slug: string; name: Localized; parentId?: string | null; sortOrder?: number },
    ): Promise<CategoryRecord> {
      try {
        return await transaction(pool, ctx(actor), async (db) => {
          const { rows } = await db.query(
            `INSERT INTO categories (store_id, parent_id, slug, name, sort_order)
             VALUES ($1, $2, $3, $4::jsonb, $5)
             RETURNING id, parent_id AS "parentId", slug, name, sort_order AS "sortOrder"`,
            [actor.storeId, input.parentId ?? null, input.slug, JSON.stringify(input.name), input.sortOrder ?? 0],
          );
          return rows[0] as unknown as CategoryRecord;
        });
      } catch (error) {
        if (isUniqueViolation(error, 'categories_store_id_slug_key')) throw new CatalogConflictError('SLUG_TAKEN');
        throw error;
      }
    },

    listCategories: (actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>) =>
      transaction(pool, ctx(actor), async (db) => {
        const { rows } = await db.query(
          `SELECT id, parent_id AS "parentId", slug, name, sort_order AS "sortOrder"
           FROM categories ORDER BY sort_order, created_at`,
        );
        return rows as unknown as CategoryRecord[];
      }),

    async createProduct(
      actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>,
      input: {
        slug: string;
        name: Localized;
        description?: Localized;
        basePrice: string;
        images?: string[];
        isActive?: boolean;
        stock?: number;
        categoryIds?: string[];
        options?: ProductOptionInput[];
        variants?: ProductVariantInput[];
      },
    ): Promise<ProductRecord> {
      try {
        return await transaction(pool, ctx(actor), async (db) => {
          const { rows } = await db.query(
            `INSERT INTO products (store_id, slug, name, description, base_price, images, is_active)
             VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6::jsonb, $7)
             RETURNING id, slug, name, description, base_price::text AS "basePrice", images, is_active AS "isActive"`,
            [
              actor.storeId,
              input.slug,
              JSON.stringify(input.name),
              JSON.stringify(input.description ?? {}),
              input.basePrice,
              JSON.stringify(input.images ?? []),
              input.isActive ?? true,
            ],
          );
          const product = rows[0] as unknown as Omit<ProductRecord, 'categoryIds' | 'variants'>;

          const categoryIds = input.categoryIds ?? [];
          for (const categoryId of categoryIds) {
            await db.query(
              `INSERT INTO product_categories (store_id, product_id, category_id) VALUES ($1, $2, $3)`,
              [actor.storeId, product.id, categoryId],
            );
          }

          const options = input.options ?? [];
          const variantInputs = input.variants ?? [];
          const insertedVariantIds: string[] = [];

          if (!options.length || !variantInputs.length) {
            const vRes = await db.query(
              `INSERT INTO product_variants (store_id, product_id, stock, is_default)
               VALUES ($1, $2, $3, true) RETURNING id`,
              [actor.storeId, product.id, input.stock ?? 0],
            );
            insertedVariantIds.push(vRes.rows[0]!.id as string);
          } else {
            const optionIds: string[] = [];
            const valueIdsByOption: string[][] = [];
            for (let i = 0; i < options.length; i++) {
              const opt = options[i]!;
              const oRes = await db.query(
                `INSERT INTO product_options (store_id, product_id, name, sort_order)
                 VALUES ($1, $2, $3::jsonb, $4) RETURNING id`,
                [actor.storeId, product.id, JSON.stringify(opt.name), i],
              );
              const optId = oRes.rows[0]!.id as string;
              optionIds.push(optId);
              const valIds: string[] = [];
              for (let j = 0; j < opt.values.length; j++) {
                const val = opt.values[j]!;
                const vRes = await db.query(
                  `INSERT INTO product_option_values (store_id, option_id, value, price_override, sort_order)
                   VALUES ($1, $2, $3::jsonb, $4, $5) RETURNING id`,
                  [actor.storeId, optId, JSON.stringify(val.value), val.priceOverride ?? null, j],
                );
                valIds.push(vRes.rows[0]!.id as string);
              }
              valueIdsByOption.push(valIds);
            }

            for (const variant of variantInputs) {
              const vRes = await db.query(
                `INSERT INTO product_variants (store_id, product_id, sku, price, stock, is_default)
                 VALUES ($1, $2, $3, $4, $5, false) RETURNING id`,
                [actor.storeId, product.id, variant.sku ?? null, variant.price ?? null, variant.stock],
              );
              const variantId = vRes.rows[0]!.id as string;
              insertedVariantIds.push(variantId);
              for (let i = 0; i < optionIds.length; i++) {
                const optionValueId = valueIdsByOption[i]![variant.valueIndexes[i]!]!;
                await db.query(
                  `INSERT INTO variant_option_values (store_id, product_id, variant_id, option_id, option_value_id)
                   VALUES ($1, $2, $3, $4, $5)`,
                  [actor.storeId, product.id, variantId, optionIds[i]!, optionValueId],
                );
              }
            }
          }

          const variantsRes = await db.query(
            `SELECT id, sku, price::text AS "price", app.variant_price(id)::text AS "finalPrice",
                    stock, is_default AS "isDefault"
             FROM product_variants WHERE id = ANY($1::uuid[]) ORDER BY created_at, id`,
            [insertedVariantIds],
          );
          return { ...product, categoryIds, variants: variantsRes.rows as unknown as ProductVariantRecord[] };
        });
      } catch (error) {
        if (isUniqueViolation(error, 'products_store_id_slug_key')) throw new CatalogConflictError('SLUG_TAKEN');
        if (isUniqueViolation(error, 'product_variants_store_id_sku_key')) throw new CatalogConflictError('SKU_TAKEN');
        throw error;
      }
    },

    listProducts: (actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>) =>
      transaction(pool, ctx(actor), async (db) => {
        const { rows } = await db.query(
          `SELECT p.id, p.slug, p.name, p.description, p.base_price::text AS "basePrice",
                  p.images, p.is_active AS "isActive"
           FROM products p ORDER BY p.created_at DESC`,
        );
        const result: ProductRecord[] = [];
        for (const product of rows as unknown as Omit<ProductRecord, 'categoryIds' | 'variants'>[]) {
          const cats = await db.query(
            'SELECT category_id AS "categoryId" FROM product_categories WHERE product_id = $1',
            [product.id],
          );
          const vars = await db.query(
            `SELECT id, sku, price::text AS "price", app.variant_price(id)::text AS "finalPrice",
                    stock, is_default AS "isDefault"
             FROM product_variants WHERE product_id = $1 ORDER BY created_at, id`,
            [product.id],
          );
          result.push({
            ...product,
            categoryIds: cats.rows.map((r) => r.categoryId as string),
            variants: vars.rows as unknown as ProductVariantRecord[],
          });
        }
        return result;
      }),

    deleteProduct: (actor: Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>, productId: string) =>
      transaction(pool, ctx(actor), async (db) => {
        const { rowCount } = await db.query('DELETE FROM products WHERE id = $1', [productId]);
        return rowCount === 1;
      }),
  };
}
