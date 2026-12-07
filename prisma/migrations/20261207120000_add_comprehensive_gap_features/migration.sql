-- CreateEnum
CREATE TYPE "RecurrenceFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');
CREATE TYPE "NotificationType" AS ENUM ('BUDGET_WARN_85', 'BUDGET_OVER_100', 'DEBT_DUE', 'RECURRING_DUE', 'AUTO_SWEEP_DONE', 'SYSTEM');
CREATE TYPE "LedgerRole" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

-- AlterEnum
ALTER TYPE "AccountType" ADD VALUE 'INVESTMENT';

-- AlterTable
ALTER TABLE "users" ADD COLUMN "budget_cycle_start_day" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "budget_periods" ADD COLUMN "auto_swept_at" TIMESTAMPTZ(3), ADD COLUMN "auto_swept_amount" DECIMAL(14,2);
ALTER TABLE "budget_allocations" ADD COLUMN "rollover_unused" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "carryover_amount" DECIMAL(14,2) NOT NULL DEFAULT 0.00;
ALTER TABLE "transactions" ADD COLUMN "recurring_template_id" TEXT;
ALTER TABLE "debt_records" ADD COLUMN "interest_rate_pa" DECIMAL(5,2), ADD COLUMN "minimum_payment" DECIMAL(14,2);

-- CreateTable
CREATE TABLE "recurring_transactions" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "to_account_id" TEXT,
    "category_id" TEXT,
    "type" "TransactionType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "description" TEXT NOT NULL,
    "frequency" "RecurrenceFrequency" NOT NULL DEFAULT 'MONTHLY',
    "next_run_date" TIMESTAMPTZ(3) NOT NULL,
    "last_run_date" TIMESTAMPTZ(3),
    "auto_create" BOOLEAN NOT NULL DEFAULT true,
    "is_subscription" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,

    CONSTRAINT "recurring_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "savings_goals" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "target_amount" DECIMAL(14,2) NOT NULL,
    "current_amount" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "target_date" TIMESTAMPTZ(3),
    "icon_name" TEXT NOT NULL DEFAULT 'savings',
    "color_hex" TEXT NOT NULL DEFAULT '#C9A96A',
    "is_emergency" BOOLEAN NOT NULL DEFAULT false,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,

    CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transaction_splits" (
    "id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "transaction_splits_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color_hex" TEXT NOT NULL DEFAULT '#7FB4E8',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" TEXT,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transaction_tags" (
    "transaction_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,

    CONSTRAINT "transaction_tags_pkey" PRIMARY KEY ("transaction_id","tag_id")
);

CREATE TABLE "categorization_rules" (
    "id" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "account_id" TEXT,
    "flow_type" "CategoryFlowType" NOT NULL DEFAULT 'EXPENSE',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" TEXT,

    CONSTRAINT "categorization_rules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "action_url" TEXT,
    "dedupe_key" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "net_worth_snapshots" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "period_key" TEXT NOT NULL,
    "total_assets" DECIMAL(14,2) NOT NULL,
    "total_liabilities" DECIMAL(14,2) NOT NULL,
    "net_worth" DECIMAL(14,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "net_worth_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shared_ledgers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "shared_ledgers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shared_ledger_members" (
    "id" TEXT NOT NULL,
    "ledger_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "LedgerRole" NOT NULL DEFAULT 'EDITOR',
    "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shared_ledger_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transactions_recurring_template_id_idx" ON "transactions"("recurring_template_id");
CREATE INDEX "recurring_transactions_created_by_deleted_at_is_active_next_run_idx" ON "recurring_transactions"("created_by", "deleted_at", "is_active", "next_run_date");
CREATE INDEX "savings_goals_created_by_deleted_at_idx" ON "savings_goals"("created_by", "deleted_at");
CREATE INDEX "savings_goals_account_id_idx" ON "savings_goals"("account_id");
CREATE INDEX "transaction_splits_transaction_id_idx" ON "transaction_splits"("transaction_id");
CREATE INDEX "transaction_splits_category_id_idx" ON "transaction_splits"("category_id");
CREATE INDEX "tags_created_by_deleted_at_idx" ON "tags"("created_by", "deleted_at");
CREATE UNIQUE INDEX "tags_user_name_active_idx" ON "tags"("created_by", LOWER("name")) WHERE "deleted_at" IS NULL;
CREATE INDEX "transaction_tags_tag_id_idx" ON "transaction_tags"("tag_id");
CREATE INDEX "categorization_rules_created_by_deleted_at_priority_idx" ON "categorization_rules"("created_by", "deleted_at", "priority");
CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");
CREATE INDEX "notifications_user_id_dedupe_key_idx" ON "notifications"("user_id", "dedupe_key");
CREATE UNIQUE INDEX "net_worth_snapshots_user_id_period_key_key" ON "net_worth_snapshots"("user_id", "period_key");
CREATE INDEX "net_worth_snapshots_user_id_period_key_idx" ON "net_worth_snapshots"("user_id", "period_key");
CREATE INDEX "shared_ledgers_owner_id_deleted_at_idx" ON "shared_ledgers"("owner_id", "deleted_at");
CREATE UNIQUE INDEX "shared_ledger_members_ledger_id_user_id_key" ON "shared_ledger_members"("ledger_id", "user_id");
CREATE INDEX "shared_ledger_members_user_id_idx" ON "shared_ledger_members"("user_id");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_recurring_template_id_fkey" FOREIGN KEY ("recurring_template_id") REFERENCES "recurring_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "budget_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "budget_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transaction_tags" ADD CONSTRAINT "transaction_tags_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_tags" ADD CONSTRAINT "transaction_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "categorization_rules" ADD CONSTRAINT "categorization_rules_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "budget_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "categorization_rules" ADD CONSTRAINT "categorization_rules_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "net_worth_snapshots" ADD CONSTRAINT "net_worth_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shared_ledgers" ADD CONSTRAINT "shared_ledgers_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shared_ledger_members" ADD CONSTRAINT "shared_ledger_members_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "shared_ledgers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shared_ledger_members" ADD CONSTRAINT "shared_ledger_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
