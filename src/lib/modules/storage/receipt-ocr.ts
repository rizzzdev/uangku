import sharp from 'sharp';
import { parseIndonesianAmount, parseIndonesianDate } from '#lib/modules/financial/csv-importer-helper';

export interface ReceiptOcrExtraction {
	rawText: string;
	amount: number | null;
	date: string | null; // YYYY-MM-DD
	merchantName: string | null;
	confidenceNote: string;
}

export interface ReceiptOcrPort {
	extractFromImage(imageBuffer: Buffer): Promise<ReceiptOcrExtraction>;
}

/**
 * Mempersiapkan gambar struk belanja termal (grayscale, normalize kontras, sharpen)
 * memakai Sharp agar pembacaan OCR lokal lebih akurat.
 */
export async function preprocessReceiptForOcr(imageBuffer: Buffer): Promise<Buffer> {
	return await sharp(imageBuffer)
		.rotate()
		.resize({ width: 1600, withoutEnlargement: true })
		.grayscale()
		.normalize()
		.sharpen()
		.png()
		.toBuffer();
}

/**
 * Mengurai teks mentah hasil OCR struk belanja Indonesia menjadi nominal total, tanggal, dan nama merchant.
 */
export function parseIndonesianReceiptText(rawText: string): ReceiptOcrExtraction {
	const lines = rawText
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);

	// 1. Cari Merchant Name (baris awal yang bukan tanggal/telepon/NPWP)
	let merchantName: string | null = null;
	for (const line of lines.slice(0, 5)) {
		if (
			line.length >= 3 &&
			!/^(jl\.|jalan|telp|npwp|nota|struk|kasir|tanggal|\d{2}[/-]\d{2})/i.test(line)
		) {
			merchantName = line.slice(0, 60);
			break;
		}
	}

	// 2. Cari Total Bayar (prioritas keyword TOTAL / GRAND TOTAL / TOTAL BAYAR, abaikan SUBTOTAL/KEMBALI/PPN)
	let extractedAmount: number | null = null;
	const priorityLinePatterns = [
		/\b(grand\s*total|total\s*bayar|total\s*belanja|total\s*tagihan|jumlah\s*bayar)\b/i,
		/\btotal\b/i,
		/\b(qris|debit|kredit|bayar)\b/i
	];

	for (const pattern of priorityLinePatterns) {
		for (const line of lines) {
			if (
				pattern.test(line) &&
				!/\b(sub\s*total|subtotal|kembali|change|ppn|tax|pajak|diskon|discount|item|qty)\b/i.test(line)
			) {
				const numberCandidates = line.match(/(?:rp\.?\s*)?\d[\d.,]{2,}/gi);
				if (numberCandidates && numberCandidates.length > 0) {
					const lastCandidate = numberCandidates[numberCandidates.length - 1];
					const { amount } = parseIndonesianAmount(lastCandidate);
					if (amount > 0) {
						extractedAmount = amount;
						break;
					}
				}
			}
		}
		if (extractedAmount !== null) break;
	}

	// 3. Cari Tanggal Struk
	let extractedDate: string | null = null;
	for (const line of lines) {
		const dateMatch = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2})/.exec(line);
		if (dateMatch) {
			const parsed = parseIndonesianDate(dateMatch[1]);
			if (parsed) {
				extractedDate = parsed.toISOString().slice(0, 10);
				break;
			}
		}
	}

	return {
		rawText,
		amount: extractedAmount,
		date: extractedDate,
		merchantName,
		confidenceNote:
			extractedAmount !== null
				? 'Hasil OCR lokal — mohon periksa kembali sebelum menyimpan.'
				: 'Nominal total tidak terdeteksi otomatis — silakan isi manual.'
	};
}

/**
 * Adapter OCR Lokal 100% Tanpa API (menggunakan Sharp + tesseract.js jika tersedia).
 */
export class LocalTesseractOcrAdapter implements ReceiptOcrPort {
	async extractFromImage(imageBuffer: Buffer): Promise<ReceiptOcrExtraction> {
		const preprocessedBuffer = await preprocessReceiptForOcr(imageBuffer);
		try {
			// Dynamic import agar tesseract.js opsional dan tidak memblokir build jika belum terpasang
			const moduleName = 'tesseract.js';
			const tesseractModule = (await import(/* @vite-ignore */ moduleName)) as {
				recognize?: (
					image: Buffer,
					langs: string
				) => Promise<{ data?: { text?: string } }>;
			};
			if (typeof tesseractModule.recognize === 'function') {
				const result = await tesseractModule.recognize(preprocessedBuffer, 'ind+eng');
				return parseIndonesianReceiptText(result?.data?.text ?? '');
			}
		} catch {
			// Fallback aman jika tesseract.js belum terinstall di runtime
		}
		return parseIndonesianReceiptText('');
	}
}
