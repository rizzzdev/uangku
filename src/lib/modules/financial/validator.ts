import { z } from 'zod';

export const createTransactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER', 'DEBT_PAYMENT'], {
    message: 'Tipe transaksi tidak valid.'
  }),
  amount: z.coerce
    .number()
    .positive({ message: 'Nominal transaksi harus lebih besar dari 0.' }),
  accountId: z
    .string()
    .min(1, { message: 'Rekening wajib dipilih.' }),
  toAccountId: z
    .string()
    .optional()
    .nullable(),
  categoryId: z
    .string()
    .optional()
    .nullable(),
  debtRecordId: z
    .string()
    .optional()
    .nullable(),
  transactionDate: z
    .string()
    .min(1, { message: 'Tanggal transaksi wajib diisi.' }),
  description: z
    .string()
    .min(3, { message: 'Deskripsi transaksi minimal 3 karakter.' })
    .max(255, { message: 'Deskripsi maksimal 255 karakter.' })
});

export const createAccountSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Nama rekening minimal 2 karakter.' })
    .max(50, { message: 'Nama rekening maksimal 50 karakter.' }),
  type: z.enum(['CASH', 'REGULAR', 'SAVINGS'], {
    message: 'Tipe rekening tidak valid.'
  }),
  balance: z.coerce
    .number()
    .min(0, { message: 'Saldo awal tidak boleh negatif.' }),
  accountNumber: z
    .string()
    .optional()
    .nullable(),
  interestRatePa: z.coerce
    .number()
    .min(0)
    .max(100)
    .optional()
    .nullable()
});

export const createBudgetPeriodSchema = z.object({
  periodKey: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Format periode harus YYYY-MM (misal: 2026-11).' }),
  targetIncomeFix: z.coerce
    .number()
    .min(0, { message: 'Target pemasukan tetap tidak boleh negatif.' }),
  targetIncomePot: z.coerce
    .number()
    .min(0, { message: 'Target pemasukan potensial tidak boleh negatif.' }),
  autoSweepAccountId: z
    .string()
    .optional()
    .nullable(),
  notes: z
    .string()
    .optional()
    .nullable()
});

export const createBudgetAllocationSchema = z.object({
  periodId: z.string().min(1, { message: 'Periode anggaran wajib dipilih.' }),
  categoryId: z.string().min(1, { message: 'Kategori anggaran wajib dipilih.' }),
  allocatedAmount: z.coerce
    .number()
    .min(0, { message: 'Nominal alokasi tidak boleh negatif.' })
});

export const createDebtRecordSchema = z.object({
  creditorName: z
    .string()
    .min(2, { message: 'Nama kreditur minimal 2 karakter.' }),
  principalAmount: z.coerce
    .number()
    .positive({ message: 'Pokok pinjaman harus lebih besar dari 0.' }),
  remainingAmount: z.coerce
    .number()
    .min(0, { message: 'Sisa utang tidak boleh negatif.' }),
  dueDate: z
    .string()
    .optional()
    .nullable(),
  notes: z
    .string()
    .optional()
    .nullable()
});

export const recordDebtPaymentSchema = z.object({
  debtRecordId: z.string().min(1, { message: 'Catatan utang wajib dipilih.' }),
  accountId: z.string().min(1, { message: 'Rekening pembayaran wajib dipilih.' }),
  paymentAmount: z.coerce
    .number()
    .positive({ message: 'Nominal pembayaran harus lebih besar dari 0.' }),
  paymentDate: z.string().min(1, { message: 'Tanggal pembayaran wajib diisi.' }),
  notes: z.string().optional().nullable()
});

export const createBudgetCategorySchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Nama kategori minimal 2 karakter.' })
    .max(50, { message: 'Nama kategori maksimal 50 karakter.' }),
  flowType: z.enum(['INCOME', 'EXPENSE'], {
    message: 'Tipe arus kas tidak valid.'
  }),
  categoryType: z.enum(['MANDATORY', 'OPTIONAL']).optional().default('MANDATORY'),
  incomeType: z.enum(['FIXED', 'VARIABLE']).optional().nullable(),
  iconName: z.string().min(1, { message: 'Ikon kategori wajib diisi.' }).default('category'),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, { message: 'Warna harus berupa kode HEX 6 digit (misal: #C9A96A).' }).default('#C9A96A')
});

export const updateBudgetCategorySchema = z.object({
  name: z.string().min(2).max(50).optional(),
  flowType: z.enum(['INCOME', 'EXPENSE']).optional(),
  categoryType: z.enum(['MANDATORY', 'OPTIONAL']).optional(),
  incomeType: z.enum(['FIXED', 'VARIABLE']).optional().nullable(),
  iconName: z.string().min(1).optional(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()
});
