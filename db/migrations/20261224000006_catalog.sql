-- المرحلة 2: التصنيفات والمنتجات والمتغيرات والتسعير

-- migrate:up
CREATE TABLE categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  parent_id  uuid,
  slug       text NOT NULL,
  name       jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND name <> '{}'),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (store_id, slug),
  CHECK (parent_id <> id),
  FOREIGN KEY (store_id, parent_id) REFERENCES categories (store_id, id) ON DELETE SET NULL (parent_id)
);
CREATE INDEX categories_parent_idx ON categories (store_id, parent_id);

CREATE TABLE products (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  slug        text NOT NULL,
  name        jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND name <> '{}'),
  description jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(description) = 'object'),
  base_price  numeric(14,3) NOT NULL CHECK (base_price >= 0),
  images      jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(images) = 'array'),
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (store_id, slug)
);
CREATE INDEX products_store_created_idx ON products (store_id, created_at DESC);

CREATE TABLE product_categories (
  store_id    uuid NOT NULL,
  product_id  uuid NOT NULL,
  category_id uuid NOT NULL,
  PRIMARY KEY (product_id, category_id),
  FOREIGN KEY (store_id, product_id)  REFERENCES products (store_id, id)   ON DELETE CASCADE,
  FOREIGN KEY (store_id, category_id) REFERENCES categories (store_id, id) ON DELETE CASCADE
);
CREATE INDEX product_categories_category_idx ON product_categories (store_id, category_id);

CREATE TABLE product_variants (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL,
  product_id uuid NOT NULL,
  sku        text,
  price      numeric(14,3) CHECK (price >= 0),  -- NULL: يُحسب من القيم أو base_price
  stock      integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, product_id, id),
  UNIQUE (store_id, sku),
  FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX product_variants_default_uq ON product_variants (product_id) WHERE is_default;

CREATE TABLE product_options (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL,
  product_id uuid NOT NULL,
  name       jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND name <> '{}'),
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (store_id, id),
  UNIQUE (store_id, product_id, id),
  FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE CASCADE
);

CREATE TABLE product_option_values (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL,
  option_id      uuid NOT NULL,
  value          jsonb NOT NULL CHECK (jsonb_typeof(value) = 'object' AND value <> '{}'),
  price_override numeric(14,3) CHECK (price_override >= 0),
  sort_order     integer NOT NULL DEFAULT 0,
  UNIQUE (store_id, option_id, id),
  FOREIGN KEY (store_id, option_id) REFERENCES product_options (store_id, id) ON DELETE CASCADE
);

-- قيمة واحدة لكل خاصية، والمتغير والخاصية من نفس المنتج
CREATE TABLE variant_option_values (
  store_id        uuid NOT NULL,
  product_id      uuid NOT NULL,
  variant_id      uuid NOT NULL,
  option_id       uuid NOT NULL,
  option_value_id uuid NOT NULL,
  PRIMARY KEY (variant_id, option_id),
  FOREIGN KEY (store_id, product_id, variant_id)
    REFERENCES product_variants (store_id, product_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, product_id, option_id)
    REFERENCES product_options (store_id, product_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, option_id, option_value_id)
    REFERENCES product_option_values (store_id, option_id, id) ON DELETE CASCADE
);
CREATE INDEX variant_option_values_value_idx ON variant_option_values (store_id, option_id, option_value_id);

-- اللغة الافتراضية للمتجر إلزامية
CREATE FUNCTION app.require_default_locale() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.stores s
                 WHERE s.id = NEW.store_id AND NEW.name ? s.default_locale) THEN
    RAISE EXCEPTION 'name must include the store default locale' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER categories_locale BEFORE INSERT OR UPDATE OF name ON categories
  FOR EACH ROW EXECUTE FUNCTION app.require_default_locale();
CREATE TRIGGER products_locale BEFORE INSERT OR UPDATE OF name ON products
  FOR EACH ROW EXECUTE FUNCTION app.require_default_locale();

CREATE TRIGGER categories_updated_at BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
CREATE TRIGGER product_variants_updated_at BEFORE UPDATE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

-- سعر المتغير: سعره، ثم أعلى سعر خاص بين قيمه، ثم سعر المنتج
CREATE FUNCTION app.variant_price(p_variant_id uuid) RETURNS numeric LANGUAGE sql STABLE AS
$$
  SELECT COALESCE(
    v.price,
    (SELECT max(ov.price_override)
       FROM public.variant_option_values vov
       JOIN public.product_option_values ov ON ov.id = vov.option_value_id
      WHERE vov.variant_id = v.id),
    p.base_price)
  FROM public.product_variants v
  JOIN public.products p ON p.id = v.product_id
  WHERE v.id = p_variant_id
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['categories', 'products', 'product_categories', 'product_variants',
                           'product_options', 'product_option_values', 'variant_option_values']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO app_user', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;

-- migrate:down
DROP FUNCTION app.variant_price(uuid);
DROP TABLE variant_option_values, product_option_values, product_options, product_variants,
  product_categories, products, categories;
DROP FUNCTION app.require_default_locale();
