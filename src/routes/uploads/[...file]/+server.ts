import fs from 'node:fs/promises';
import path from 'node:path';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const sanitizedPath = (params.file || '').replace(/\\/g, '/');
	const safeBaseName = path.basename(sanitizedPath);
	const uploadsDirectory = path.resolve(process.cwd(), 'uploads');

	// Check in receipts subdirectory first, then general uploads directory
	const receiptFilePath = path.resolve(uploadsDirectory, 'receipts', safeBaseName);
	const generalFilePath = path.resolve(uploadsDirectory, safeBaseName);

	let targetFilePath = receiptFilePath;
	try {
		await fs.access(receiptFilePath);
	} catch {
		targetFilePath = generalFilePath;
	}

	try {
		const fileBuffer = await fs.readFile(targetFilePath);
		const fileExtension = path.extname(safeBaseName).toLowerCase();
		let determinedContentType = 'application/octet-stream';

		if (fileExtension === '.webp') {
			determinedContentType = 'image/webp';
		} else if (fileExtension === '.png') {
			determinedContentType = 'image/png';
		} else if (fileExtension === '.jpg' || fileExtension === '.jpeg') {
			determinedContentType = 'image/jpeg';
		} else if (fileExtension === '.pdf') {
			determinedContentType = 'application/pdf';
		}

		return new Response(fileBuffer, {
			headers: {
				'Content-Type': determinedContentType,
				'Cache-Control': 'public, max-age=86400',
				'X-Content-Type-Options': 'nosniff'
			}
		});
	} catch {
		return new Response('File not found', { status: 404 });
	}
};
