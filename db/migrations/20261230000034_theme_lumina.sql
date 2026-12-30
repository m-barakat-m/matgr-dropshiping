-- قالب lumina لديكورات المنزل وأنظمة الإضاءة المعمارية (منصة مجانية معتمدة)

-- migrate:up
INSERT INTO themes (slug, status, price_egp, is_active, definition)
VALUES (
  'lumina',
  'approved',
  0,
  true,
  '{
    "tokens": {
      "light": {
        "bg": "#FAF8F4",
        "surface": "#F3EEE6",
        "text": "#1C1714",
        "text-muted": "#5D524A",
        "primary": "#854D1E",
        "on-primary": "#FFFFFF",
        "border": "#E6DFD5"
      },
      "dark": {
        "bg": "#110E0C",
        "surface": "#1A1512",
        "text": "#F5EFE6",
        "text-muted": "#BFB3A4",
        "primary": "#E3A857",
        "on-primary": "#110E0C",
        "border": "#2E2620"
      }
    },
    "layout": {
      "nav": "centered",
      "hero": "editorial",
      "card": "soft"
    }
  }'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- migrate:down
DELETE FROM store_theme_config WHERE theme_id IN (SELECT id FROM themes WHERE slug = 'lumina');
DELETE FROM themes WHERE slug = 'lumina';
