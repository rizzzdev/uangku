-- CreateEnum
CREATE TYPE "DebtType" AS ENUM ('PAYABLE', 'RECEIVABLE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransactionType" ADD VALUE 'RECEIVABLE_DISBURSEMENT';
ALTER TYPE "TransactionType" ADD VALUE 'RECEIVABLE_PAYMENT';

-- AlterTable
ALTER TABLE "debt_records" ADD COLUMN     "type" "DebtType" NOT NULL DEFAULT 'PAYABLE';

-- CreateIndex
CREATE INDEX "debt_records_type_idx" ON "debt_records"("type");
