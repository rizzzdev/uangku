-- AlterTable
ALTER TABLE "accounts" ADD COLUMN     "interest_category_id" TEXT,
ADD COLUMN     "interest_rate_pa" DECIMAL(5,2);

-- CreateTable
CREATE TABLE "savings_interest_accruals" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "accrual_date" DATE NOT NULL,
    "closing_balance" DECIMAL(14,2) NOT NULL,
    "interest_rate_pa" DECIMAL(5,2) NOT NULL,
    "accrued_gross" DECIMAL(14,4) NOT NULL,
    "posted" BOOLEAN NOT NULL DEFAULT false,
    "posted_at" TIMESTAMPTZ(3),
    "transaction_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "savings_interest_accruals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "savings_interest_accruals_posted_idx" ON "savings_interest_accruals"("posted");

-- CreateIndex
CREATE UNIQUE INDEX "savings_interest_accruals_account_id_accrual_date_key" ON "savings_interest_accruals"("account_id", "accrual_date");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_interest_category_id_fkey" FOREIGN KEY ("interest_category_id") REFERENCES "budget_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_interest_accruals" ADD CONSTRAINT "savings_interest_accruals_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_interest_accruals" ADD CONSTRAINT "savings_interest_accruals_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
