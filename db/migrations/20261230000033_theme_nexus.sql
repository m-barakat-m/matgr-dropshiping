-- قالب nexus للإلكترونيات والإكسسوارات الذكية (منصة مجانية معتمدة)

-- migrate:up
INSERT INTO themes (slug, status, price_egp, is_active, definition)
VALUES (
  'nexus',
  'approved',
  0,
  true,
  '{
    "tokens": {
      "light": {
        "bg": "#F8FAFC",
        "surface": "#F1F5F9",
        "text": "#090D16",
        "text-muted": "#475569",
        "primary": "#0052CC",
        "on-primary": "#FFFFFF",
        "border": "#DBE3EF"
      },
      "dark": {
        "bg": "#070A10",
        "surface": "#101726",
        "text": "#F1F5F9",
        "text-muted": "#94A3B8",
        "primary": "#5B9BFF",
        "on-primary": "#070A10",
        "border": "#1E293B"
      }
    },
    "layout": {
      "nav": "pill",
      "hero": "bento",
      "card": "dense"
    }
  }'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- migrate:down
DELETE FROM store_theme_config WHERE theme_id IN (SELECT id FROM themes WHERE slug = 'nexus');
DELETE FROM themes WHERE slug = 'nexus';
