import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import type { DebtRecordEntity, DebtTypeEnum } from '#lib/modules/financial';
import { validateFormData } from '#lib/utils/validation';
import {
	createDebtRecordFormSchema,
	updateDebtRecordFormSchema,
	recordDebtPaymentSchema,
	deleteDebtRecordSchema
} from '#lib/modules/financial/validator';

function computeSummary(records: DebtRecordEntity[]) {
	const totalPrincipal = records.reduce((runningSum, item) => runningSum + item.principalAmount, 0);
	const totalRemaining = records.reduce((runningSum, item) => runningSum + item.remainingAmount, 0);
	const totalSettled = Math.max(0, totalPrincipal - totalRemaining);

	return {
		totalPrincipal,
		totalRemaining,
		totalPaid: totalSettled,
		activeCount: records.filter((item) => item.status !== 'PAID').length
	};
}

export const load: PageServerLoad = async ({ url }) => {
	const allRecords = await container.financialService.getDebtRecords();
	const financialAccounts = await container.financialService.getAccounts();

	const debtRecords = allRecords.filter((record) => record.type !== 'RECEIVABLE');
	const receivableRecords = allRecords.filter((record) => record.type === 'RECEIVABLE');

	const summary = computeSummary(debtRecords);
	const receivableSummary = computeSummary(receivableRecords);
	const initialTab: DebtTypeEnum =
		url.searchParams.get('tab') === 'piutang' ? 'RECEIVABLE' : 'PAYABLE';

	return {
		debtRecords,
		receivableRecords,
		financialAccounts,
		summary,
		receivableSummary,
		netPosition: receivableSummary.totalRemaining - summary.totalRemaining,
		initialTab
	};
};

export const actions: Actions = {
	createDebt: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createDebtRecordFormSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		let receiptPath: string | null = null;
		if (validationResult.data.recordAsTransaction) {
			const receiptFile = formData.get('receipt') as File | null;
			if (receiptFile && receiptFile.size > 0) {
				const fileBuffer = Buffer.from(await receiptFile.arrayBuffer());
				const storedMetadata = await container.fileStorageService.uploadReceipt(
					fileBuffer,
					receiptFile.name,
					receiptFile.type || 'image/webp'
				);
				receiptPath = storedMetadata.publicUrl;
			}
		}

		try {
			await container.financialService.createDebtRecord(validationResult.data, receiptPath);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal mencatat data utang/piutang.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	updateDebt: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(updateDebtRecordFormSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.updateDebtRecord({
				id: validationResult.data.debtRecordId,
				type: validationResult.data.type,
				creditorName: validationResult.data.creditorName,
				principalAmount: validationResult.data.principalAmount,
				remainingAmount: validationResult.data.remainingAmount,
				dueDate: validationResult.data.dueDate ?? null,
				notes: validationResult.data.notes ?? null
			});
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal memperbarui catatan utang/piutang.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	payDebt: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(recordDebtPaymentSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		const receiptFile = formData.get('receipt') as File | null;
		let receiptPath: string | null = null;
		if (receiptFile && receiptFile.size > 0) {
			const fileBuffer = Buffer.from(await receiptFile.arrayBuffer());
			const storedMetadata = await container.fileStorageService.uploadReceipt(
				fileBuffer,
				receiptFile.name,
				receiptFile.type || 'image/webp'
			);
			receiptPath = storedMetadata.publicUrl;
		}

		try {
			await container.financialService.recordDebtPayment(
				{
					debtRecordId: validationResult.data.debtRecordId,
					accountId: validationResult.data.accountId,
					paymentAmount: validationResult.data.paymentAmount,
					paymentDate: validationResult.data.paymentDate,
					notes: validationResult.data.notes ?? null
				},
				receiptPath
			);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal memproses pembayaran.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	deleteDebt: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(deleteDebtRecordSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.deleteDebtRecord(validationResult.data.debtId);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal menghapus catatan utang/piutang.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
