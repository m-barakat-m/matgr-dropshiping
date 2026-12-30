-- الأكثر طلباً للمتجر الحالي (sort=top). الأحدث يكفيه ترتيب created_at المفهرس

-- migrate:up
CREATE FUNCTION app.top_products(p_limit integer)
RETURNS TABLE (product_id uuid, sold bigint) LANGUAGE sql STABLE AS
$$
  SELECT i.product_id, sum(i.quantity)
  FROM public.order_items i
  JOIN public.orders o ON o.id = i.order_id
  JOIN public.products p ON p.id = i.product_id AND p.is_active
  WHERE i.store_id = app.current_store_id() AND o.status NOT IN ('cancelled', 'returned', 'refunded')
  GROUP BY i.product_id
  ORDER BY 2 DESC, 1
  LIMIT LEAST(GREATEST(p_limit, 0), 100)
$$;

-- migrate:down
DROP FUNCTION app.top_products(integer);
