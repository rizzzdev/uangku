import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async () => {
  const allCategories = await container.financialService.getBudgetCategories();

  const expenseCategories = allCategories.filter((cat) => cat.flowType === 'EXPENSE');
  const incomeCategories = allCategories.filter((cat) => cat.flowType === 'INCOME');

  return {
    categories: allCategories,
    expenseCount: expenseCategories.length,
    incomeCount: incomeCategories.length
  };
};

export const actions: Actions = {
  create: async ({ request }) => {
    const formData = await request.formData();
    const name = String(formData.get('name') || '').trim();
    const flowType = String(formData.get('flowType') || 'EXPENSE') as 'INCOME' | 'EXPENSE';
    const categoryType = (formData.get('categoryType') || 'MANDATORY') as 'MANDATORY' | 'OPTIONAL';
    const incomeType = formData.get('incomeType') ? (String(formData.get('incomeType')) as 'FIXED' | 'VARIABLE') : null;
    const iconName = String(formData.get('iconName') || 'category').trim();
    const colorHex = String(formData.get('colorHex') || '#C9A96A').trim();

    if (!name || name.length < 2) {
      return fail(400, { errorMessage: 'Nama kategori minimal 2 karakter.' });
    }

    try {
      await container.financialService.createBudgetCategory({
        name,
        flowType,
        categoryType,
        incomeType,
        iconName,
        colorHex
      });

      return { success: true, message: 'Kategori berhasil ditambahkan.' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menambahkan kategori.';
      return fail(400, { errorMessage: message });
    }
  },

  update: async ({ request }) => {
    const formData = await request.formData();
    const id = String(formData.get('id') || '');
    const name = String(formData.get('name') || '').trim();
    const flowType = String(formData.get('flowType') || 'EXPENSE') as 'INCOME' | 'EXPENSE';
    const categoryType = (formData.get('categoryType') || 'MANDATORY') as 'MANDATORY' | 'OPTIONAL';
    const incomeType = formData.get('incomeType') ? (String(formData.get('incomeType')) as 'FIXED' | 'VARIABLE') : null;
    const iconName = String(formData.get('iconName') || 'category').trim();
    const colorHex = String(formData.get('colorHex') || '#C9A96A').trim();

    if (!id) {
      return fail(400, { errorMessage: 'ID kategori wajib disertakan.' });
    }
    if (!name || name.length < 2) {
      return fail(400, { errorMessage: 'Nama kategori minimal 2 karakter.' });
    }

    try {
      await container.financialService.updateBudgetCategory(id, {
        name,
        flowType,
        categoryType,
        incomeType,
        iconName,
        colorHex
      });

      return { success: true, message: 'Kategori berhasil diperbarui.' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui kategori.';
      return fail(400, { errorMessage: message });
    }
  },

  delete: async ({ request }) => {
    const formData = await request.formData();
    const id = String(formData.get('id') || '');

    if (!id) {
      return fail(400, { errorMessage: 'ID kategori tidak valid.' });
    }

    try {
      await container.financialService.deleteBudgetCategory(id);
      return { success: true, message: 'Kategori berhasil dihapus.' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus kategori.';
      return fail(400, { errorMessage: message });
    }
  }
};
