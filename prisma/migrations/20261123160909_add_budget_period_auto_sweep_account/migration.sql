-- AlterTable
ALTER TABLE "budget_periods" ADD COLUMN     "auto_sweep_account_id" TEXT;

-- AddForeignKey
ALTER TABLE "budget_periods" ADD CONSTRAINT "budget_periods_auto_sweep_account_id_fkey" FOREIGN KEY ("auto_sweep_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
