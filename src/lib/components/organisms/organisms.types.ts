export interface TransactionItemView {
	id: string;
	type:
		| 'INCOME'
		| 'EXPENSE'
		| 'TRANSFER'
		| 'DEBT_PAYMENT'
		| 'RECEIVABLE_DISBURSEMENT'
		| 'RECEIVABLE_PAYMENT';
	amount: number;
	transactionDate: string;
	description: string;
	accountId?: string;
	toAccountId?: string | null;
	categoryId?: string | null;
	debtRecordId?: string | null;
	accountName: string;
	categoryName?: string;
	receiptPath?: string | null;
}

export interface BudgetAllocationCardItem {
	id: string;
	categoryId: string;
	categoryName: string;
	categoryType: 'MANDATORY' | 'OPTIONAL';
	iconName: string;
	colorHex: string;
	allocatedAmount: number;
	spentAmount: number;
}

export interface DebtCardItem {
	id: string;
	type: 'PAYABLE' | 'RECEIVABLE';
	creditorName: string;
	principalAmount: number;
	remainingAmount: number;
	dueDate: string | null;
	status: 'UNPAID' | 'PARTIAL' | 'PAID';
	notes: string | null;
}

export interface CategoryReportItem {
	name: string;
	amount: number;
	colorHex: string;
	iconName: string;
}
