import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async ({ url }) => {
  const selectedPeriodKey = url.searchParams.get('period') || '2026-11';
  const allPeriods = await container.financialService.getBudgetPeriods();
  const currentPeriod = (await container.financialService.getBudgetPeriodByKey(selectedPeriodKey)) || allPeriods[0];

  const allocations = await container.financialService.getBudgetAllocations(currentPeriod ? currentPeriod.id : selectedPeriodKey);
  const categories = await container.financialService.getBudgetCategories('EXPENSE');
  const financialAccounts = await container.financialService.getAccounts();

  const totalAllocated = allocations.reduce((sum, item) => sum + item.allocatedAmount, 0);
  const totalTargetIncome = currentPeriod ? currentPeriod.targetIncomeFix + currentPeriod.targetIncomePot : 0;
  const unallocatedAmount = Math.max(0, totalTargetIncome - totalAllocated);

  return {
    allPeriods,
    currentPeriod,
    allocations,
    categories,
    financialAccounts,
    selectedPeriodKey,
    summary: {
      totalAllocated,
      totalTargetIncome,
      unallocatedAmount
    }
  };
};

export const actions: Actions = {
  createPeriod: async ({ request }) => {
    const formData = await request.formData();
    const periodKey = String(formData.get('periodKey') || '').trim();
    const targetIncomeFix = parseFloat(String(formData.get('targetIncomeFix') || '0'));
    const targetIncomePot = parseFloat(String(formData.get('targetIncomePot') || '0'));
    const autoSweepAccountIdRaw = formData.get('autoSweepAccountId');
    const autoSweepAccountId = autoSweepAccountIdRaw ? String(autoSweepAccountIdRaw).trim() || null : null;
    const notes = formData.get('notes') ? String(formData.get('notes')) : null;

    if (!periodKey || !/^\d{4}-\d{2}$/.test(periodKey)) {
      return fail(400, { errorMessage: 'Format periode harus YYYY-MM.' });
    }

    try {
      await container.financialService.createBudgetPeriod({
        periodKey,
        targetIncomeFix,
        targetIncomePot,
        autoSweepAccountId,
        notes
      });
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat periode anggaran.';
      return fail(400, { errorMessage: message });
    }
  },

  setAllocation: async ({ request }) => {
    const formData = await request.formData();
    const periodId = String(formData.get('periodId') || '');
    const categoryId = String(formData.get('categoryId') || '');
    const allocatedAmount = parseFloat(String(formData.get('allocatedAmount') || '0'));

    if (!periodId || !categoryId) {
      return fail(400, { errorMessage: 'Periode dan kategori wajib dipilih.' });
    }
    if (allocatedAmount < 0) {
      return fail(400, { errorMessage: 'Nominal alokasi tidak boleh negatif.' });
    }

    try {
      await container.financialService.setBudgetAllocation({
        periodId,
        categoryId,
        allocatedAmount
      });
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menetapkan alokasi anggaran.';
      return fail(400, { errorMessage: message });
    }
  },

  deleteAllocation: async ({ request }) => {
    const formData = await request.formData();
    const allocationId = String(formData.get('allocationId') || '');

    if (!allocationId) {
      return fail(400, { errorMessage: 'ID alokasi anggaran tidak valid.' });
    }

    try {
      await container.financialService.deleteBudgetAllocation(allocationId);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus alokasi anggaran.';
      return fail(400, { errorMessage: message });
    }
  }
};
