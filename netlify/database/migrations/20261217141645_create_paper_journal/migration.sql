CREATE TABLE "paper_events" (
	"id" bigserial PRIMARY KEY,
	"trade_id" text NOT NULL,
	"env" text NOT NULL,
	"type" text NOT NULL,
	"seq_key" text DEFAULT '' NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"price" double precision,
	"fraction" double precision,
	"gross_pct" double precision,
	"net_pct" double precision,
	"resolution" text,
	"detail" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "paper_state" (
	"env" text PRIMARY KEY,
	"activated_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"lease_owner" text,
	"last_tick_at" timestamp with time zone,
	"last_tick_status" text,
	"last_tick_error" text,
	"last_tick_stats" jsonb,
	"last_scan_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "paper_trades" (
	"id" text PRIMARY KEY,
	"env" text NOT NULL,
	"signal_id" text NOT NULL,
	"source" text NOT NULL,
	"market_type" text NOT NULL,
	"symbol" text NOT NULL,
	"base_asset" text,
	"quote_asset" text,
	"side" text NOT NULL,
	"score" double precision,
	"issued_at" timestamp with time zone NOT NULL,
	"activated_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"signal_data_at" timestamp with time zone,
	"entry" double precision NOT NULL,
	"stop" double precision NOT NULL,
	"tp1" double precision NOT NULL,
	"tp2" double precision NOT NULL,
	"tp3" double precision NOT NULL,
	"risk_reward" double precision,
	"status" text NOT NULL,
	"outcome" text,
	"filled_at" timestamp with time zone,
	"fill_price" double precision,
	"remaining" double precision DEFAULT 1 NOT NULL,
	"realized_gross_pct" double precision DEFAULT 0 NOT NULL,
	"realized_net_pct" double precision DEFAULT 0 NOT NULL,
	"tp1_at" timestamp with time zone,
	"tp2_at" timestamp with time zone,
	"tp3_at" timestamp with time zone,
	"sl_at" timestamp with time zone,
	"exit_at" timestamp with time zone,
	"exit_reason" text,
	"cursor_ms" bigint NOT NULL,
	"last_price" double precision,
	"last_observed_at" timestamp with time zone,
	"ambiguous" boolean DEFAULT false NOT NULL,
	"gap_minutes" integer DEFAULT 0 NOT NULL,
	"is_test" boolean DEFAULT false NOT NULL,
	"assumptions" jsonb,
	"snapshot" jsonb,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX "paper_events_once_uq" ON "paper_events" ("trade_id","type","seq_key");--> statement-breakpoint
CREATE INDEX "paper_events_env_at_idx" ON "paper_events" ("env","at");--> statement-breakpoint
CREATE UNIQUE INDEX "paper_trades_env_signal_uq" ON "paper_trades" ("env","signal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "paper_trades_one_live_per_symbol" ON "paper_trades" ("env","symbol") WHERE status in ('pending','open');--> statement-breakpoint
CREATE INDEX "paper_trades_env_activated_idx" ON "paper_trades" ("env","activated_at");--> statement-breakpoint
CREATE INDEX "paper_trades_env_status_idx" ON "paper_trades" ("env","status");--> statement-breakpoint
ALTER TABLE "paper_events" ADD CONSTRAINT "paper_events_trade_id_paper_trades_id_fkey" FOREIGN KEY ("trade_id") REFERENCES "paper_trades"("id");