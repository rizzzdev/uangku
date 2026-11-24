import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import {
	createDebtRecordFormSchema,
	updateDebtRecordFormSchema,
	recordDebtPaymentSchema,
	deleteDebtRecordSchema
} from '#lib/modules/financial/validator';

export const load: PageServerLoad = async () => {
	const debtRecords = await container.financialService.getDebtRecords();
	const financialAccounts = await container.financialService.getAccounts();

	const totalPrincipal = debtRecords.reduce(
		(runningSum, debtItem) => runningSum + debtItem.principalAmount,
		0
	);
	const totalRemaining = debtRecords.reduce(
		(runningSum, debtItem) => runningSum + debtItem.remainingAmount,
		0
	);
	const totalPaid = Math.max(0, totalPrincipal - totalRemaining);

	return {
		debtRecords,
		financialAccounts,
		summary: {
			totalPrincipal,
			totalRemaining,
			totalPaid,
			activeCount: debtRecords.filter((recordItem) => recordItem.status !== 'PAID').length
		}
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

		try {
			await container.financialService.createDebtRecord(validationResult.data);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal mencatat utang.';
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
				creditorName: validationResult.data.creditorName,
				principalAmount: validationResult.data.principalAmount,
				remainingAmount: validationResult.data.remainingAmount,
				dueDate: validationResult.data.dueDate ?? null,
				notes: validationResult.data.notes ?? null
			});
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal memperbarui catatan utang.';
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
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal memproses pembayaran cicilan.';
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
				caughtError instanceof Error ? caughtError.message : 'Gagal menghapus catatan utang.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
