-- CreateEnum
CREATE TYPE "CategoryFlowType" AS ENUM ('INCOME', 'EXPENSE');

-- AlterTable
ALTER TABLE "budget_categories" ADD COLUMN     "flow_type" "CategoryFlowType" NOT NULL DEFAULT 'EXPENSE',
ADD COLUMN     "income_type" "IncomeType";
