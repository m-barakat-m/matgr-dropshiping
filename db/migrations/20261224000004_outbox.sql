-- صندوق الأحداث (docs/14-event-bus.md)

-- migrate:up
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_worker') THEN
    CREATE ROLE app_worker NOLOGIN;
  END IF;
END $$;

CREATE TABLE outbox_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type         text NOT NULL,
  version      integer NOT NULL DEFAULT 1,
  store_id     uuid,
  actor_id     uuid,
  payload      jsonb NOT NULL DEFAULT '{}',
  occurred_at  timestamptz NOT NULL DEFAULT now(),
  available_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  attempts     integer NOT NULL DEFAULT 0,
  last_error   text
);
CREATE INDEX outbox_events_pending_idx ON outbox_events (available_at) WHERE processed_at IS NULL;

GRANT INSERT ON outbox_events TO app_user;
GRANT SELECT, UPDATE, DELETE ON outbox_events TO app_worker;

ALTER TABLE outbox_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY outbox_insert ON outbox_events FOR INSERT TO app_user
  WITH CHECK (store_id IS NULL OR store_id = app.current_store_id());
CREATE POLICY outbox_worker ON outbox_events TO app_worker USING (true) WITH CHECK (true);
CREATE POLICY outbox_admin  ON outbox_events TO app_admin  USING (true) WITH CHECK (true);

-- migrate:down
DROP TABLE outbox_events;
