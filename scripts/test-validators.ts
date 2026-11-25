import { validateObject, validateFormData, validateFieldValue } from '../src/lib/utils/validation';
import {
	createAccountSchema,
	updateAccountFormSchema,
	deleteAccountSchema,
	createBudgetCategorySchema,
	updateBudgetCategoryFormSchema,
	deleteBudgetCategorySchema,
	createBudgetPeriodSchema,
	createBudgetAllocationSchema,
	deleteBudgetAllocationSchema,
	createDebtRecordSchema,
	createDebtRecordFormSchema,
	updateDebtRecordFormSchema,
	recordDebtPaymentSchema,
	deleteDebtRecordSchema,
	createTransactionSchema,
	updateTransactionSchema,
	deleteTransactionSchema
} from '../src/lib/modules/financial/validator';
import {
	loginCredentialSchema,
	registerUserSchema,
	updateProfileSchema,
	changePasswordSchema
} from '../src/lib/modules/auth/validator';

let totalTestsExecuted = 0;
let totalTestsPassed = 0;
let totalTestsFailed = 0;

function assertCondition(
	testDescription: string,
	conditionPassed: boolean,
	detailedMessage?: string
): void {
	totalTestsExecuted++;
	if (conditionPassed) {
		totalTestsPassed++;
		console.log(`  [PASS] ${testDescription}`);
	} else {
		totalTestsFailed++;
		console.error(`  [FAIL] ${testDescription}${detailedMessage ? ` -> ${detailedMessage}` : ''}`);
	}
}

console.log('====================================================');
console.log('🧪 RUNNING COMPREHENSIVE ZOD VALIDATION TEST SUITE');
console.log('====================================================\n');

// -----------------------------------------------------------------
// 1. Account Schemas
// -----------------------------------------------------------------
console.log('📁 1. Testing Account Schemas...');

const validAccountCreation = validateObject(createAccountSchema, {
	name: 'Rekening Operasional',
	type: 'REGULAR',
	balance: '1500000',
	accountNumber: '1234567890',
	interestRatePa: ''
});
assertCondition('Valid account creation succeeds', validAccountCreation.success);

const invalidAccountShortName = validateObject(createAccountSchema, {
	name: 'A',
	type: 'REGULAR',
	balance: 1000
});
assertCondition(
	'Reject account name shorter than 2 characters',
	!invalidAccountShortName.success &&
		invalidAccountShortName.errorMessage === 'Nama rekening minimal 2 karakter.'
);

const invalidAccountNegativeBalance = validateObject(createAccountSchema, {
	name: 'Rekening Tabungan',
	type: 'SAVINGS',
	balance: -50000
});
assertCondition(
	'Reject negative balance',
	!invalidAccountNegativeBalance.success &&
		invalidAccountNegativeBalance.errorMessage === 'Saldo awal tidak boleh negatif.'
);

const validAccountUpdateForm = validateObject(updateAccountFormSchema, {
	accountId: 'acc-uuid-1234',
	name: 'Rekening Darurat Updated',
	type: 'SAVINGS',
	balance: '2500000',
	accountNumber: '',
	interestRatePa: '3.5'
});
assertCondition('Valid account update form succeeds', validAccountUpdateForm.success);

const invalidAccountDeleteMissingId = validateObject(deleteAccountSchema, {
	accountId: ''
});
assertCondition('Reject delete account without ID', !invalidAccountDeleteMissingId.success);

// -----------------------------------------------------------------
// 2. Budget Category Schemas
// -----------------------------------------------------------------
console.log('\n📁 2. Testing Category Schemas...');

const validCategoryCreation = validateObject(createBudgetCategorySchema, {
	name: 'Kebutuhan Rumah',
	flowType: 'EXPENSE',
	categoryType: 'MANDATORY',
	incomeType: null,
	iconName: 'home',
	colorHex: '#C9A96A'
});
assertCondition('Valid expense category creation succeeds', validCategoryCreation.success);

const invalidCategoryInvalidFlowType = validateObject(createBudgetCategorySchema, {
	name: 'Investasi',
	flowType: 'SAVINGS_TRANSFER'
});
assertCondition('Reject category with invalid flowType', !invalidCategoryInvalidFlowType.success);

const invalidCategoryShortName = validateObject(createBudgetCategorySchema, {
	name: 'X',
	flowType: 'EXPENSE'
});
assertCondition(
	'Reject category name shorter than 2 characters',
	!invalidCategoryShortName.success
);

const invalidCategoryHexColor = validateObject(createBudgetCategorySchema, {
	name: 'Transportasi',
	flowType: 'EXPENSE',
	colorHex: 'rgb(255,0,0)'
});
assertCondition('Reject non-hex color code', !invalidCategoryHexColor.success);

const validCategoryUpdateForm = validateObject(updateBudgetCategoryFormSchema, {
	id: 'cat-uuid-999',
	name: 'Gaji Pokok',
	flowType: 'INCOME',
	categoryType: 'MANDATORY',
	incomeType: 'FIXED',
	iconName: 'payments',
	colorHex: '#6FCF97'
});
assertCondition('Valid category update form succeeds', validCategoryUpdateForm.success);

// -----------------------------------------------------------------
// 3. Budget Period & Allocation Schemas
// -----------------------------------------------------------------
console.log('\n📁 3. Testing Budget Period & Allocation Schemas...');

const validPeriodCreation = validateObject(createBudgetPeriodSchema, {
	periodKey: '2026-11',
	targetIncomeFix: '3000000',
	targetIncomePot: '500000',
	autoSweepAccountId: 'acc-uuid-1234',
	notes: 'Anggaran bulan November'
});
assertCondition('Valid budget period creation succeeds', validPeriodCreation.success);

const invalidPeriodKeyFormat = validateObject(createBudgetPeriodSchema, {
	periodKey: '2026/11'
});
assertCondition(
	'Reject period key format not matching YYYY-MM',
	!invalidPeriodKeyFormat.success &&
		invalidPeriodKeyFormat.errorMessage.includes('Format periode harus YYYY-MM')
);

const validAllocationUpsert = validateObject(createBudgetAllocationSchema, {
	periodId: 'period-uuid-1',
	categoryId: 'cat-uuid-1',
	allocatedAmount: '750000'
});
assertCondition('Valid budget allocation succeeds', validAllocationUpsert.success);

const invalidAllocationNegativeAmount = validateObject(createBudgetAllocationSchema, {
	periodId: 'period-uuid-1',
	categoryId: 'cat-uuid-1',
	allocatedAmount: -100
});
assertCondition(
	'Reject negative allocation amount',
	!invalidAllocationNegativeAmount.success &&
		invalidAllocationNegativeAmount.errorMessage === 'Nominal alokasi tidak boleh negatif.'
);

// -----------------------------------------------------------------
// 4. Debt Schemas
// -----------------------------------------------------------------
console.log('\n📁 4. Testing Debt Schemas...');

const validDebtFormCreation = validateObject(createDebtRecordFormSchema, {
	creditorName: 'Pinjaman Bank Mandiri',
	principalAmount: '5000000',
	remainingAmount: '',
	dueDate: '2026-12-31',
	notes: 'Cicilan 12 bulan'
});
assertCondition(
	'Form auto-defaults remainingAmount to principalAmount when empty',
	validDebtFormCreation.success &&
		validDebtFormCreation.data.remainingAmount === 5000000 &&
		validDebtFormCreation.data.principalAmount === 5000000
);

const invalidDebtZeroPrincipal = validateObject(createDebtRecordSchema, {
	creditorName: 'Teman Kantor',
	principalAmount: 0,
	remainingAmount: 0
});
assertCondition(
	'Reject principal amount of 0',
	!invalidDebtZeroPrincipal.success &&
		invalidDebtZeroPrincipal.errorMessage === 'Pokok pinjaman harus lebih besar dari 0.'
);

const validDebtPayment = validateObject(recordDebtPaymentSchema, {
	debtRecordId: 'debt-uuid-001',
	accountId: 'acc-uuid-001',
	paymentAmount: '500000',
	paymentDate: '2026-11-24',
	notes: 'Pembayaran cicilan ke-1'
});
assertCondition('Valid debt payment record succeeds', validDebtPayment.success);

const invalidDebtPaymentNegative = validateObject(recordDebtPaymentSchema, {
	debtRecordId: 'debt-uuid-001',
	accountId: 'acc-uuid-001',
	paymentAmount: '-1000',
	paymentDate: '2026-11-24'
});
assertCondition('Reject negative debt payment amount', !invalidDebtPaymentNegative.success);

const validReceivableFormWithTransaction = validateObject(createDebtRecordFormSchema, {
	type: 'RECEIVABLE',
	creditorName: 'Budi Santoso',
	principalAmount: '750000',
	remainingAmount: '',
	recordAsTransaction: 'on',
	accountId: 'acc-uuid-001',
	transactionDate: '2026-11-26',
	dueDate: '2026-12-20',
	notes: 'Talangan perjalanan'
});
assertCondition(
	'Valid receivable form with recordAsTransaction succeeds',
	validReceivableFormWithTransaction.success &&
		validReceivableFormWithTransaction.data.type === 'RECEIVABLE' &&
		validReceivableFormWithTransaction.data.recordAsTransaction === true &&
		validReceivableFormWithTransaction.data.remainingAmount === 750000
);

const invalidReceivableMissingAccountWhenTxEnabled = validateObject(createDebtRecordFormSchema, {
	type: 'RECEIVABLE',
	creditorName: 'Budi Santoso',
	principalAmount: '750000',
	remainingAmount: '',
	recordAsTransaction: 'true',
	accountId: '',
	transactionDate: '2026-11-26'
});
assertCondition(
	'Reject receivable with recordAsTransaction=true when accountId is missing',
	!invalidReceivableMissingAccountWhenTxEnabled.success
);

const invalidDebtRemainingGreaterThanPrincipal = validateObject(createDebtRecordSchema, {
	type: 'RECEIVABLE',
	creditorName: 'Budi Santoso',
	principalAmount: 500000,
	remainingAmount: 600000
});
assertCondition(
	'Reject remainingAmount greater than principalAmount',
	!invalidDebtRemainingGreaterThanPrincipal.success
);

// -----------------------------------------------------------------
// 5. Transaction Schemas
// -----------------------------------------------------------------
console.log('\n📁 5. Testing Transaction Schemas...');

const validExpenseTransaction = validateObject(createTransactionSchema, {
	type: 'EXPENSE',
	amount: '45000',
	accountId: 'acc-uuid-cash',
	categoryId: 'cat-uuid-food',
	transactionDate: '2026-11-24',
	description: 'Makan siang nasi padang'
});
assertCondition('Valid expense transaction succeeds', validExpenseTransaction.success);

const validTransferTransaction = validateObject(createTransactionSchema, {
	type: 'TRANSFER',
	amount: '200000',
	accountId: 'acc-uuid-bank',
	toAccountId: 'acc-uuid-cash',
	transactionDate: '2026-11-24',
	description: 'Tarik tunai ATM'
});
assertCondition('Valid transfer transaction succeeds', validTransferTransaction.success);

const invalidTransactionShortDescription = validateObject(createTransactionSchema, {
	type: 'EXPENSE',
	amount: 10000,
	accountId: 'acc-1',
	transactionDate: '2026-11-24',
	description: 'Hi'
});
assertCondition(
	'Reject transaction description shorter than 3 characters',
	!invalidTransactionShortDescription.success &&
		invalidTransactionShortDescription.errorMessage === 'Keterangan transaksi minimal 3 karakter.'
);

const invalidTransactionZeroAmount = validateObject(createTransactionSchema, {
	type: 'EXPENSE',
	amount: '0',
	accountId: 'acc-1',
	transactionDate: '2026-11-24',
	description: 'Beli pulsa'
});
assertCondition(
	'Reject zero transaction amount',
	!invalidTransactionZeroAmount.success &&
		invalidTransactionZeroAmount.errorMessage === 'Nominal transaksi harus lebih besar dari 0.'
);

const validReceivableDisbursementTx = validateObject(createTransactionSchema, {
	type: 'RECEIVABLE_DISBURSEMENT',
	amount: '500000',
	accountId: 'acc-uuid-bank',
	borrowerName: 'Rina Wijaya',
	dueDate: '2026-12-15',
	transactionDate: '2026-11-26',
	description: 'Pinjaman modal usaha Rina'
});
assertCondition(
	'Valid RECEIVABLE_DISBURSEMENT transaction succeeds',
	validReceivableDisbursementTx.success
);

const invalidReceivableDisbursementNoBorrower = validateObject(createTransactionSchema, {
	type: 'RECEIVABLE_DISBURSEMENT',
	amount: '500000',
	accountId: 'acc-uuid-bank',
	borrowerName: '',
	transactionDate: '2026-11-26',
	description: 'Pinjaman tanpa nama'
});
assertCondition(
	'Reject RECEIVABLE_DISBURSEMENT without borrowerName or debtRecordId',
	!invalidReceivableDisbursementNoBorrower.success
);

const validReceivablePaymentTx = validateObject(createTransactionSchema, {
	type: 'RECEIVABLE_PAYMENT',
	amount: '250000',
	accountId: 'acc-uuid-bank',
	debtRecordId: 'receivable-001',
	transactionDate: '2026-11-26',
	description: 'Cicilan piutang Rina ke-1'
});
assertCondition('Valid RECEIVABLE_PAYMENT transaction succeeds', validReceivablePaymentTx.success);

const invalidReceivablePaymentNoRecord = validateObject(createTransactionSchema, {
	type: 'RECEIVABLE_PAYMENT',
	amount: '250000',
	accountId: 'acc-uuid-bank',
	debtRecordId: '',
	transactionDate: '2026-11-26',
	description: 'Cicilan piutang tanpa pilihan'
});
assertCondition(
	'Reject RECEIVABLE_PAYMENT without debtRecordId',
	!invalidReceivablePaymentNoRecord.success
);

// -----------------------------------------------------------------
// 6. Auth & Profile Schemas
// -----------------------------------------------------------------
console.log('\n📁 6. Testing Auth & Profile Schemas...');

const validLogin = validateObject(loginCredentialSchema, {
	username: 'rizzzdev',
	password: 'superSecretPassword123'
});
assertCondition('Valid user login succeeds', validLogin.success);

const invalidLoginShortPassword = validateObject(loginCredentialSchema, {
	username: 'rizzzdev',
	password: '12'
});
assertCondition(
	'Reject login password shorter than 4 characters',
	!invalidLoginShortPassword.success
);

const validRegistration = validateObject(registerUserSchema, {
	fullName: 'Rizqon Maulana',
	username: 'rizzzdev',
	email: 'rizqon@example.com',
	password: 'password123',
	confirmPassword: 'password123'
});
assertCondition('Valid user registration succeeds', validRegistration.success);

const invalidRegistrationMismatchedPassword = validateObject(registerUserSchema, {
	fullName: 'Rizqon Maulana',
	username: 'rizzzdev',
	email: 'rizqon@example.com',
	password: 'password123',
	confirmPassword: 'password456'
});
assertCondition(
	'Reject mismatched passwords on registration',
	!invalidRegistrationMismatchedPassword.success &&
		invalidRegistrationMismatchedPassword.errorMessage ===
			'Konfirmasi password tidak cocok dengan password.'
);

const invalidRegistrationUsernameWithSpecialCharacters = validateObject(registerUserSchema, {
	fullName: 'Rizqon Maulana',
	username: 'rizzz dev@!',
	email: 'rizqon@example.com',
	password: 'password123',
	confirmPassword: 'password123'
});
assertCondition(
	'Reject username containing spaces and special characters',
	!invalidRegistrationUsernameWithSpecialCharacters.success
);

const validProfileUpdate = validateObject(updateProfileSchema, {
	fullName: 'Rizqon Maulana New',
	username: 'rizzz_new'
});
assertCondition('Valid profile update succeeds', validProfileUpdate.success);

const validPasswordChange = validateObject(changePasswordSchema, {
	currentPassword: 'oldPassword123',
	newPassword: 'newStrongPassword456',
	confirmPassword: 'newStrongPassword456'
});
assertCondition('Valid password change succeeds', validPasswordChange.success);

const invalidPasswordChangeSamePassword = validateObject(changePasswordSchema, {
	currentPassword: 'samePassword123',
	newPassword: 'samePassword123',
	confirmPassword: 'samePassword123'
});
assertCondition(
	'Reject new password identical to current password',
	!invalidPasswordChangeSamePassword.success &&
		invalidPasswordChangeSamePassword.errorMessage ===
			'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.'
);

// -----------------------------------------------------------------
// 7. validateFieldValue Realtime Tests
// -----------------------------------------------------------------
console.log('\n📁 7. Testing Client Realtime validateFieldValue Utility...');

const realtimeShortAccountName = validateFieldValue(createAccountSchema, 'name', 'A');
assertCondition(
	'validateFieldValue detects short account name in realtime',
	realtimeShortAccountName === 'Nama rekening minimal 2 karakter.'
);

const realtimeValidAccountName = validateFieldValue(createAccountSchema, 'name', 'BCA Prioritas');
assertCondition('validateFieldValue passes valid account name', realtimeValidAccountName === '');

const realtimeNegativeDebtPayment = validateFieldValue(
	recordDebtPaymentSchema,
	'paymentAmount',
	'-50000'
);
assertCondition(
	'validateFieldValue detects negative debt payment in realtime',
	realtimeNegativeDebtPayment === 'Nominal pembayaran harus lebih besar dari 0.'
);

const realtimeInvalidEmail = validateFieldValue(
	registerUserSchema,
	'email',
	'invalid-email-string'
);
assertCondition(
	'validateFieldValue detects invalid email format in realtime',
	realtimeInvalidEmail === 'Format alamat email tidak valid.'
);

const realtimeShortPassword = validateFieldValue(changePasswordSchema, 'newPassword', 'short');
assertCondition(
	'validateFieldValue detects short password in realtime',
	realtimeShortPassword === 'Kata sandi baru minimal 8 karakter.'
);

// -----------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------
console.log('\n====================================================');
console.log(`📊 TEST SUITE SUMMARY: ${totalTestsPassed}/${totalTestsExecuted} PASSED`);
if (totalTestsFailed > 0) {
	console.error(`❌ ${totalTestsFailed} TESTS FAILED!`);
	process.exit(1);
} else {
	console.log('✅ ALL TESTS PASSED SUCCESSFULLY! ZERO FAILURES.');
	console.log('====================================================\n');
}
