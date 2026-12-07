-- CreateIndex
CREATE INDEX "transactions_created_by_deleted_at_transaction_date_idx" ON "transactions"("created_by", "deleted_at", "transaction_date");

-- CreateIndex
CREATE INDEX "transactions_created_by_deleted_at_type_transaction_date_idx" ON "transactions"("created_by", "deleted_at", "type", "transaction_date");
