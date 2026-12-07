import { z } from 'zod';

// ==========================================
// 1. ACCOUNTS SCHEMAS
// ==========================================

export const createAccountSchema = z.object({
	name: z
		.string()
		.min(2, { message: 'Nama rekening minimal 2 karakter.' })
		.max(50, { message: 'Nama rekening maksimal 50 karakter.' }),
	type: z.enum(['CASH', 'REGULAR', 'SAVINGS', 'INVESTMENT'], {
		message: 'Tipe rekening tidak valid.'
	}),
	balance: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? 0 : val),
		z.coerce.number().min(0, { message: 'Saldo awal tidak boleh negatif.' })
	),
	accountNumber: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	interestRatePa: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? null : val),
		z.coerce.number().min(0).max(100).optional().nullable()
	),
	interestCategoryId: z.preprocess(
		(val) => (val === '' ? null : val),
		z.string().optional().nullable()
	)
});

export const updateAccountSchema = z.object({
	id: z.string().min(1, { message: 'ID rekening wajib diisi.' }),
	name: z
		.string()
		.min(2, { message: 'Nama rekening minimal 2 karakter.' })
		.max(50, { message: 'Nama rekening maksimal 50 karakter.' }),
	type: z.enum(['CASH', 'REGULAR', 'SAVINGS', 'INVESTMENT'], {
		message: 'Tipe rekening tidak valid.'
	}),
	balance: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? 0 : val),
		z.coerce.number().min(0, { message: 'Saldo tidak boleh negatif.' })
	),
	accountNumber: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	interestRatePa: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? null : val),
		z.coerce.number().min(0).max(100).optional().nullable()
	),
	interestCategoryId: z.preprocess(
		(val) => (val === '' ? null : val),
		z.string().optional().nullable()
	)
});

export const updateAccountFormSchema = updateAccountSchema.omit({ id: true }).extend({
	accountId: z.string().min(1, { message: 'ID rekening tidak valid.' })
});

export const deleteAccountSchema = z.object({
	accountId: z.string().min(1, { message: 'ID rekening tidak valid.' })
});

// ==========================================
// 2. BUDGET PERIODS & ALLOCATIONS SCHEMAS
// ==========================================

export const createBudgetPeriodSchema = z.object({
	periodKey: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, {
		message: 'Format periode harus YYYY-MM (misal: 2026-11).'
	}),
	targetIncomeFix: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? 0 : val),
		z.coerce.number().min(0, { message: 'Target pemasukan tetap tidak boleh negatif.' })
	),
	targetIncomePot: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? 0 : val),
		z.coerce.number().min(0, { message: 'Target pemasukan potensial tidak boleh negatif.' })
	),
	autoSweepAccountId: z.preprocess(
		(val) => (val === '' ? null : val),
		z.string().optional().nullable()
	),
	notes: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable())
});

export const createBudgetAllocationSchema = z.object({
	periodId: z.string().min(1, { message: 'Periode anggaran wajib dipilih.' }),
	categoryId: z.string().min(1, { message: 'Kategori anggaran wajib dipilih.' }),
	allocatedAmount: z.preprocess(
		(val) => (val === '' || val === null || val === undefined ? 0 : val),
		z.coerce.number().min(0, { message: 'Nominal alokasi tidak boleh negatif.' })
	)
});

export const deleteBudgetAllocationSchema = z.object({
	allocationId: z.string().min(1, { message: 'ID alokasi anggaran tidak valid.' })
});

// ==========================================
// 3. CATEGORIES SCHEMAS
// ==========================================

export const createBudgetCategorySchema = z.object({
	name: z
		.string()
		.min(2, { message: 'Nama kategori minimal 2 karakter.' })
		.max(50, { message: 'Nama kategori maksimal 50 karakter.' }),
	flowType: z.enum(['INCOME', 'EXPENSE'], {
		message: 'Tipe arus kas tidak valid.'
	}),
	categoryType: z.enum(['MANDATORY', 'OPTIONAL']).optional().default('MANDATORY'),
	incomeType: z.preprocess(
		(val) => (val === '' ? null : val),
		z.enum(['FIXED', 'VARIABLE']).optional().nullable()
	),
	iconName: z.string().min(1, { message: 'Ikon kategori wajib diisi.' }).default('category'),
	colorHex: z
		.string()
		.regex(/^#[0-9A-Fa-f]{6}$/, {
			message: 'Warna harus berupa kode HEX 6 digit (misal: #C9A96A).'
		})
		.default('#C9A96A')
});

export const updateBudgetCategorySchema = z.object({
	name: z.string().min(2, { message: 'Nama kategori minimal 2 karakter.' }).max(50).optional(),
	flowType: z.enum(['INCOME', 'EXPENSE'], { message: 'Tipe arus kas tidak valid.' }).optional(),
	categoryType: z.enum(['MANDATORY', 'OPTIONAL']).optional(),
	incomeType: z.preprocess(
		(val) => (val === '' ? null : val),
		z.enum(['FIXED', 'VARIABLE']).optional().nullable()
	),
	iconName: z.string().min(1).optional(),
	colorHex: z
		.string()
		.regex(/^#[0-9A-Fa-f]{6}$/, { message: 'Warna harus berupa kode HEX 6 digit.' })
		.optional()
});

export const updateBudgetCategoryFormSchema = z.object({
	id: z.string().min(1, { message: 'ID kategori wajib disertakan.' }),
	name: z
		.string()
		.min(2, { message: 'Nama kategori minimal 2 karakter.' })
		.max(50, { message: 'Nama kategori maksimal 50 karakter.' }),
	flowType: z.enum(['INCOME', 'EXPENSE'], { message: 'Tipe arus kas tidak valid.' }),
	categoryType: z.enum(['MANDATORY', 'OPTIONAL']).optional().default('MANDATORY'),
	incomeType: z.preprocess(
		(val) => (val === '' ? null : val),
		z.enum(['FIXED', 'VARIABLE']).optional().nullable()
	),
	iconName: z.string().min(1, { message: 'Ikon kategori wajib diisi.' }).default('category'),
	colorHex: z
		.string()
		.regex(/^#[0-9A-Fa-f]{6}$/, { message: 'Warna harus berupa kode HEX 6 digit.' })
		.default('#C9A96A')
});

export const deleteBudgetCategorySchema = z.object({
	id: z.string().min(1, { message: 'ID kategori tidak valid.' })
});

// ==========================================
// 4. DEBT & RECEIVABLE SCHEMAS
// ==========================================

export const debtTypeEnum = z.enum(['PAYABLE', 'RECEIVABLE'], {
	message: 'Tipe catatan utang/piutang tidak valid.'
});

export const transactionTypeEnum = z.enum(
	[
		'INCOME',
		'EXPENSE',
		'TRANSFER',
		'DEBT_PAYMENT',
		'RECEIVABLE_DISBURSEMENT',
		'RECEIVABLE_PAYMENT'
	],
	{
		message: 'Tipe transaksi tidak valid.'
	}
);

function applyDebtCrossFieldRules(
	data: {
		principalAmount: number;
		remainingAmount: number;
		recordAsTransaction?: boolean;
		accountId?: string | null;
		transactionDate?: string | null;
	},
	ctx: z.RefinementCtx
): void {
	if (data.remainingAmount > data.principalAmount) {
		ctx.addIssue({
			code: 'custom',
			path: ['remainingAmount'],
			message: 'Sisa nominal tidak boleh melebihi pokok pinjaman.'
		});
	}
	if (data.recordAsTransaction) {
		if (!data.accountId) {
			ctx.addIssue({
				code: 'custom',
				path: ['accountId'],
				message: 'Rekening sumber/tujuan wajib dipilih saat mencatat transaksi baru.'
			});
		}
		if (!data.transactionDate) {
			ctx.addIssue({
				code: 'custom',
				path: ['transactionDate'],
				message: 'Tanggal transaksi wajib diisi saat mencatat transaksi baru.'
			});
		}
	}
}

export const createDebtRecordSchema = z
	.object({
		type: debtTypeEnum.optional(),
		creditorName: z.string().min(2, { message: 'Nama pihak terkait minimal 2 karakter.' }),
		principalAmount: z.coerce
			.number()
			.positive({ message: 'Pokok pinjaman harus lebih besar dari 0.' }),
		remainingAmount: z.coerce.number().min(0, { message: 'Sisa nominal tidak boleh negatif.' }),
		dueDate: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		notes: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		recordAsTransaction: z
			.preprocess((val) => val === true || val === 'true' || val === 'on', z.boolean())
			.optional(),
		accountId: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		transactionDate: z.preprocess(
			(val) => (val === '' ? null : val),
			z.string().optional().nullable()
		)
	})
	.superRefine(applyDebtCrossFieldRules);

export const createDebtRecordFormSchema = z
	.object({
		type: debtTypeEnum.optional().default('PAYABLE'),
		creditorName: z.string().min(2, { message: 'Nama pihak terkait minimal 2 karakter.' }),
		principalAmount: z.coerce
			.number()
			.positive({ message: 'Pokok pinjaman harus lebih besar dari 0.' }),
		remainingAmount: z.preprocess(
			(val) => (val === '' || val === null || val === undefined ? undefined : val),
			z.coerce.number().min(0, { message: 'Sisa nominal tidak boleh negatif.' }).optional()
		),
		dueDate: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		notes: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		recordAsTransaction: z
			.preprocess((val) => val === true || val === 'true' || val === 'on', z.boolean())
			.optional()
			.default(false),
		accountId: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
		transactionDate: z.preprocess(
			(val) => (val === '' ? null : val),
			z.string().optional().nullable()
		)
	})
	.transform((data) => ({
		...data,
		remainingAmount:
			data.remainingAmount !== undefined ? data.remainingAmount : data.principalAmount
	}))
	.superRefine(applyDebtCrossFieldRules);

const updateDebtRecordBaseObject = z.object({
	id: z.string().min(1, { message: 'ID catatan utang/piutang wajib diisi.' }),
	type: debtTypeEnum.optional(),
	creditorName: z.string().min(2, { message: 'Nama pihak terkait minimal 2 karakter.' }),
	principalAmount: z.coerce
		.number()
		.positive({ message: 'Pokok pinjaman harus lebih besar dari 0.' }),
	remainingAmount: z.coerce.number().min(0, { message: 'Sisa nominal tidak boleh negatif.' }),
	dueDate: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	notes: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable())
});

export const updateDebtRecordSchema =
	updateDebtRecordBaseObject.superRefine(applyDebtCrossFieldRules);

export const updateDebtRecordFormSchema = updateDebtRecordBaseObject
	.omit({ id: true })
	.extend({
		debtRecordId: z.string().min(1, { message: 'ID catatan utang/piutang tidak valid.' })
	})
	.superRefine(applyDebtCrossFieldRules);

export const recordDebtPaymentSchema = z.object({
	debtRecordId: z.string().min(1, { message: 'Catatan utang/piutang wajib dipilih.' }),
	accountId: z.string().min(1, { message: 'Rekening pembayaran wajib dipilih.' }),
	paymentAmount: z.coerce
		.number()
		.positive({ message: 'Nominal pembayaran harus lebih besar dari 0.' }),
	paymentDate: z.string().min(1, { message: 'Tanggal pembayaran wajib diisi.' }),
	notes: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable())
});

export const deleteDebtRecordSchema = z.object({
	debtId: z.string().min(1, { message: 'ID catatan utang/piutang tidak valid.' })
});

// ==========================================
// 5. TRANSACTION SCHEMAS
// ==========================================

function applyTransactionCrossFieldRules(
	data: {
		type: z.infer<typeof transactionTypeEnum>;
		accountId: string;
		toAccountId?: string | null;
		debtRecordId?: string | null;
		borrowerName?: string | null;
	},
	ctx: z.RefinementCtx
): void {
	if (data.type === 'TRANSFER') {
		if (!data.toAccountId) {
			ctx.addIssue({
				code: 'custom',
				path: ['toAccountId'],
				message: 'Rekening tujuan transfer wajib dipilih.'
			});
		} else if (data.toAccountId === data.accountId) {
			ctx.addIssue({
				code: 'custom',
				path: ['toAccountId'],
				message: 'Rekening asal dan tujuan tidak boleh sama.'
			});
		}
	} else if (data.type === 'DEBT_PAYMENT' && !data.debtRecordId) {
		ctx.addIssue({
			code: 'custom',
			path: ['debtRecordId'],
			message: 'Catatan utang wajib dipilih.'
		});
	} else if (data.type === 'RECEIVABLE_PAYMENT' && !data.debtRecordId) {
		ctx.addIssue({
			code: 'custom',
			path: ['debtRecordId'],
			message: 'Catatan piutang wajib dipilih.'
		});
	} else if (data.type === 'RECEIVABLE_DISBURSEMENT' && !data.debtRecordId) {
		if (!data.borrowerName || data.borrowerName.trim().length < 2) {
			ctx.addIssue({
				code: 'custom',
				path: ['borrowerName'],
				message: 'Nama peminjam minimal 2 karakter.'
			});
		}
	}
}

const createTransactionBaseObject = z.object({
	type: transactionTypeEnum,
	amount: z.coerce.number().positive({ message: 'Nominal transaksi harus lebih besar dari 0.' }),
	accountId: z.string().min(1, { message: 'Rekening asal wajib dipilih.' }),
	toAccountId: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	categoryId: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	debtRecordId: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	borrowerName: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	dueDate: z.preprocess((val) => (val === '' ? null : val), z.string().optional().nullable()),
	transactionDate: z.string().min(1, { message: 'Tanggal transaksi wajib diisi.' }),
	description: z
		.string()
		.min(3, { message: 'Keterangan transaksi minimal 3 karakter.' })
		.max(255, { message: 'Deskripsi maksimal 255 karakter.' })
});

export const createTransactionSchema = createTransactionBaseObject.superRefine(
	applyTransactionCrossFieldRules
);

export const updateTransactionSchema = createTransactionBaseObject
	.extend({
		transactionId: z.string().min(1, { message: 'ID transaksi tidak valid.' })
	})
	.superRefine(applyTransactionCrossFieldRules);

export const deleteTransactionSchema = z.object({
	transactionId: z.string().min(1, { message: 'ID transaksi tidak valid.' })
});

export const analyticsQueryFilterSchema = z.object({
	periodKey: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, {
		message: 'Format periode analitik harus YYYY-MM.'
	}),
	accountId: z.string().optional().default('ALL'),
	compareMode: z.enum(['MOM', 'AVG_3M']).optional().default('MOM'),
	trendMonths: z
		.union([z.literal(6), z.literal(12)])
		.optional()
		.default(6)
});
