import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async () => {
  const debtRecords = await container.financialService.getDebtRecords();
  const financialAccounts = await container.financialService.getAccounts();

  const totalPrincipal = debtRecords.reduce((sum, item) => sum + item.principalAmount, 0);
  const totalRemaining = debtRecords.reduce((sum, item) => sum + item.remainingAmount, 0);
  const totalPaid = Math.max(0, totalPrincipal - totalRemaining);

  return {
    debtRecords,
    financialAccounts,
    summary: {
      totalPrincipal,
      totalRemaining,
      totalPaid,
      activeCount: debtRecords.filter((d) => d.status !== 'PAID').length
    }
  };
};

export const actions: Actions = {
  createDebt: async ({ request }) => {
    const formData = await request.formData();
    const creditorName = String(formData.get('creditorName') || '').trim();
    const principalAmount = parseFloat(String(formData.get('principalAmount') || '0'));
    const remainingAmount = parseFloat(String(formData.get('remainingAmount') || String(principalAmount)));
    const dueDate = formData.get('dueDate') ? String(formData.get('dueDate')) : null;
    const notes = formData.get('notes') ? String(formData.get('notes')) : null;

    if (!creditorName || creditorName.length < 2) {
      return fail(400, { errorMessage: 'Nama kreditur minimal 2 karakter.' });
    }
    if (principalAmount <= 0) {
      return fail(400, { errorMessage: 'Pokok pinjaman harus lebih besar dari 0.' });
    }

    try {
      await container.financialService.createDebtRecord({
        creditorName,
        principalAmount,
        remainingAmount,
        dueDate,
        notes
      });
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal mencatat utang.';
      return fail(400, { errorMessage: message });
    }
  },

  payDebt: async ({ request }) => {
    const formData = await request.formData();
    const debtRecordId = String(formData.get('debtRecordId') || '');
    const accountId = String(formData.get('accountId') || '');
    const paymentAmount = parseFloat(String(formData.get('paymentAmount') || '0'));
    const paymentDate = String(formData.get('paymentDate') || new Date().toISOString().slice(0, 10));
    const notes = formData.get('notes') ? String(formData.get('notes')) : null;
    const receiptFile = formData.get('receipt') as File | null;

    if (!debtRecordId || !accountId) {
      return fail(400, { errorMessage: 'Kreditur dan rekening pembayaran wajib dipilih.' });
    }
    if (paymentAmount <= 0) {
      return fail(400, { errorMessage: 'Nominal pembayaran harus lebih besar dari 0.' });
    }

    let receiptPath: string | null = null;
    if (receiptFile && receiptFile.size > 0) {
      const buffer = Buffer.from(await receiptFile.arrayBuffer());
      const storedMetadata = await container.fileStorageService.uploadReceipt(
        buffer,
        receiptFile.name,
        receiptFile.type || 'image/webp'
      );
      receiptPath = storedMetadata.publicUrl;
    }

    try {
      await container.financialService.recordDebtPayment(
        {
          debtRecordId,
          accountId,
          paymentAmount,
          paymentDate,
          notes
        },
        receiptPath
      );
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memproses pembayaran cicilan.';
      return fail(400, { errorMessage: message });
    }
  },

  deleteDebt: async ({ request }) => {
    const formData = await request.formData();
    const debtId = String(formData.get('debtId') || '');

    if (!debtId) {
      return fail(400, { errorMessage: 'ID catatan utang tidak valid.' });
    }

    try {
      await container.financialService.deleteDebtRecord(debtId);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus catatan utang.';
      return fail(400, { errorMessage: message });
    }
  }
};
