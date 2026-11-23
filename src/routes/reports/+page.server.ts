import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async ({ url }) => {
  const selectedPeriodKey = url.searchParams.get('period') || '2026-11';

  const paginatedResult = await container.financialService.getTransactions({
    periodMonth: selectedPeriodKey,
    limit: 100
  });

  const categories = await container.financialService.getBudgetCategories();

  const monthlyTransactions = paginatedResult.data;
  const totalIncome = monthlyTransactions
    .filter((tx) => tx.type === 'INCOME')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = monthlyTransactions
    .filter((tx) => tx.type === 'EXPENSE' || tx.type === 'DEBT_PAYMENT')
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Group by category
  const categoryMap = new Map<string, number>();
  for (const tx of monthlyTransactions) {
    if ((tx.type === 'EXPENSE' || tx.type === 'DEBT_PAYMENT') && tx.categoryId) {
      const current = categoryMap.get(tx.categoryId) || 0;
      categoryMap.set(tx.categoryId, current + tx.amount);
    }
  }

  const categoryBreakdown = categories
    .map((category) => ({
      name: category.name,
      amount: categoryMap.get(category.id) || 0,
      colorHex: category.colorHex,
      iconName: category.iconName
    }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    selectedPeriodKey,
    totalIncome,
    totalExpense,
    categoryBreakdown,
    transactions: monthlyTransactions
  };
};

export const actions: Actions = {
  exportPdf: async () => {
    // Trigger async task lifecycle for prototype export
    const taskJob = await container.taskLifecycleService.createJob('MONTHLY_REPORT_EXPORT');
    return {
      success: true,
      jobId: taskJob.id,
      message: 'Proses ekspor laporan PDF berhasil dipicu.'
    };
  }
};
