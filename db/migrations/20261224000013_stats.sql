-- إحصائيات التاجر اليومية لكل متجر

-- migrate:up
CREATE MATERIALIZED VIEW store_daily_stats AS
SELECT store_id,
       (created_at AT TIME ZONE 'Africa/Cairo')::date AS day,
       count(*) AS orders_count,
       count(*) FILTER (WHERE status = 'delivered') AS delivered_count,
       count(*) FILTER (WHERE is_locked) AS locked_count,
       COALESCE(sum(total_amount) FILTER (WHERE status = 'delivered'), 0) AS delivered_total
FROM orders
GROUP BY 1, 2;
CREATE UNIQUE INDEX store_daily_stats_uq ON store_daily_stats (store_id, day);

-- الـ Materialized View لا تخضع لـ RLS، فالقراءة عبر دالة مقيدة بالمتجر
CREATE FUNCTION app.store_stats(p_from date, p_to date) RETURNS SETOF store_daily_stats
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
  SELECT * FROM store_daily_stats
  WHERE store_id = app.current_store_id() AND day BETWEEN p_from AND p_to
  ORDER BY day
$$;

CREATE FUNCTION app.refresh_stats() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ BEGIN REFRESH MATERIALIZED VIEW CONCURRENTLY store_daily_stats; END $$;

REVOKE ALL ON FUNCTION app.store_stats(date, date), app.refresh_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.store_stats(date, date) TO app_user;
GRANT USAGE ON SCHEMA app TO app_worker;
GRANT EXECUTE ON FUNCTION app.refresh_stats() TO app_worker;

-- migrate:down
REVOKE USAGE ON SCHEMA app FROM app_worker;
DROP FUNCTION app.refresh_stats();
DROP FUNCTION app.store_stats(date, date);
DROP MATERIALIZED VIEW store_daily_stats;
