import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '#lib/db';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import {
	applyCategorizationRules,
	isDuplicateCandidate,
	parseCsvRows,
	parseIndonesianAmount,
	parseIndonesianDate,
	type CsvImportCandidate
} from '#lib/modules/financial/csv-importer-helper';
import type { CategorizationRuleEntity } from '#lib/modules/financial/types';

export const POST: RequestHandler = async ({ locals, request }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const body = (await request.json()) as {
		csvText?: string;
		dateColumn?: number;
		descriptionColumn?: number;
		amountColumn?: number;
		hasHeader?: boolean;
	};

	const csvText = body.csvText ?? '';
	const rows = parseCsvRows(csvText);
	if (rows.length === 0) {
		return json({ error: 'File CSV kosong atau tidak terbaca.' }, { status: 400 });
	}

	const startIndex = body.hasHeader === false ? 0 : 1;
	const dateCol = body.dateColumn ?? 0;
	const descCol = body.descriptionColumn ?? 1;
	const amountCol = body.amountColumn ?? 2;

	const [existingTxResult, rawRules] = await Promise.all([
		userContextStorage.run({ userId: currentUser.id }, () =>
			container.financialService.getTransactions({ page: 1, limit: 2000 })
		),
		prisma.categorizationRule.findMany({
			where: { createdBy: currentUser.id, deletedAt: null },
			orderBy: { priority: 'desc' }
		})
	]);

	const rules: CategorizationRuleEntity[] = rawRules.map((rule) => ({
		id: rule.id,
		keyword: rule.keyword,
		categoryId: rule.categoryId,
		accountId: rule.accountId,
		flowType: rule.flowType,
		priority: rule.priority,
		createdAt: rule.createdAt,
		updatedAt: rule.updatedAt
	}));

	const candidates: CsvImportCandidate[] = [];
	for (let rowIndex = startIndex; rowIndex < rows.length; rowIndex++) {
		const row = rows[rowIndex];
		const parsedDate = parseIndonesianDate(row[dateCol] ?? '');
		const { amount, hintType } = parseIndonesianAmount(row[amountCol] ?? '');
		const description = (row[descCol] ?? '').trim();

		if (!parsedDate || amount <= 0 || !description) continue;

		const matchedRule = applyCategorizationRules(description, rules);
		const isDuplicate = isDuplicateCandidate(
			{ transactionDate: parsedDate, amount, description },
			existingTxResult.data
		);

		candidates.push({
			rowIndex,
			transactionDate: parsedDate,
			type: hintType ?? (matchedRule?.flowType === 'INCOME' ? 'INCOME' : 'EXPENSE'),
			amount,
			description,
			suggestedCategoryId: matchedRule?.categoryId ?? null,
			suggestedAccountId: matchedRule?.accountId ?? null,
			isDuplicate
		});
	}

	return json({
		totalRows: rows.length - startIndex,
		candidates,
		headers: startIndex === 1 ? rows[0] : []
	});
};
