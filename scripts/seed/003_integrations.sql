-- شركات الشحن ومنصات الأفلييت المطلوبة (idempotent)
BEGIN;
INSERT INTO carriers (key, name) VALUES
  ('bosta', 'Bosta'), ('jt', 'J&T Express'), ('qp', 'QP'), ('aramex', 'Aramex'), ('dhl', 'DHL')
ON CONFLICT (key) DO NOTHING;

INSERT INTO external_platforms (key, name, kind) VALUES
  ('taager', 'Taager', 'affiliate'), ('angzny', 'Angzny', 'affiliate'), ('vendoor', 'Vendoor', 'affiliate')
ON CONFLICT (key) DO NOTHING;
COMMIT;
