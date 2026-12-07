import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { LocalTesseractOcrAdapter } from '#lib/modules/storage/receipt-ocr';

const ocrAdapter = new LocalTesseractOcrAdapter();

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const formData = await request.formData();
	const receiptFile = formData.get('receipt');
	if (!(receiptFile instanceof File) || receiptFile.size === 0) {
		return json({ error: 'File struk wajib dilampirkan.' }, { status: 400 });
	}

	const arrayBuffer = await receiptFile.arrayBuffer();
	const imageBuffer = Buffer.from(arrayBuffer);
	const extraction = await ocrAdapter.extractFromImage(imageBuffer);

	return json({ extraction });
};
