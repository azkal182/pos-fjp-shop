-- CreateIndex
CREATE INDEX "customer_payments_source_paymentDate_idx" ON "customer_payments"("source", "paymentDate");

-- CreateIndex
CREATE INDEX "customer_payments_customerId_paymentDate_idx" ON "customer_payments"("customerId", "paymentDate");

-- CreateIndex
CREATE INDEX "debts_status_debtDate_idx" ON "debts"("status", "debtDate");

-- CreateIndex
CREATE INDEX "debts_customerId_status_idx" ON "debts"("customerId", "status");

-- CreateIndex
CREATE INDEX "purchases_purchaseDate_idx" ON "purchases"("purchaseDate");

-- CreateIndex
CREATE INDEX "purchases_vendorId_createdAt_idx" ON "purchases"("vendorId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_movements_productId_createdAt_idx" ON "stock_movements"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_movements_type_createdAt_idx" ON "stock_movements"("type", "createdAt");

-- CreateIndex
CREATE INDEX "transactions_confirmationStatus_transactionDate_idx" ON "transactions"("confirmationStatus", "transactionDate");

-- CreateIndex
CREATE INDEX "transactions_customerId_createdAt_idx" ON "transactions"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "vendor_debts_status_debtDate_idx" ON "vendor_debts"("status", "debtDate");

-- CreateIndex
CREATE INDEX "vendor_debts_vendorId_status_idx" ON "vendor_debts"("vendorId", "status");

-- CreateIndex
CREATE INDEX "vendor_payments_source_paymentDate_idx" ON "vendor_payments"("source", "paymentDate");

-- CreateIndex
CREATE INDEX "vendor_payments_vendorId_paymentDate_idx" ON "vendor_payments"("vendorId", "paymentDate");
