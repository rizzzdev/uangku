import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import type { FileStoragePort, StoredFileMetadata } from '#lib/modules/storage';

export class DiskFileStorageAdapter implements FileStoragePort {
	private readonly uploadsReceiptsDirectory: string;

	constructor() {
		this.uploadsReceiptsDirectory = path.resolve(process.cwd(), 'uploads', 'receipts');
	}

	private async ensureUploadDirectoryExists(): Promise<void> {
		try {
			await fs.mkdir(this.uploadsReceiptsDirectory, { recursive: true });
		} catch {
			// Directory already exists or cannot be created
		}
	}

	async uploadReceiptImage(
		fileBuffer: Buffer,
		originalFileName: string,
		mimeType: string
	): Promise<StoredFileMetadata> {
		await this.ensureUploadDirectoryExists();

		const uniqueFileId = `receipt-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
		const baseFileNameWithoutExtension = path
			.parse(originalFileName)
			.name.replace(/[^a-zA-Z0-9.-]/g, '_');
		const diskFileName = `${uniqueFileId}-${baseFileNameWithoutExtension}.webp`;
		const targetFilePath = path.resolve(this.uploadsReceiptsDirectory, diskFileName);

		let compressedWebpBuffer: Buffer;
		try {
			compressedWebpBuffer = await sharp(fileBuffer)
				.resize({
					width: 1200,
					withoutEnlargement: true,
					fit: 'inside'
				})
				.webp({ quality: 80 })
				.toBuffer();
		} catch (compressionError) {
			const caughtErrorMessage =
				compressionError instanceof Error
					? compressionError.message
					: 'Format gambar tidak didukung.';
			throw new Error(`Gagal mengompres gambar bukti struk ke format WebP: ${caughtErrorMessage}`);
		}

		await fs.writeFile(targetFilePath, compressedWebpBuffer);

		const publicUrl = `/uploads/receipts/${diskFileName}`;

		return {
			fileId: uniqueFileId,
			originalFileName,
			contentType: 'image/webp',
			fileSizeBytes: compressedWebpBuffer.length,
			publicUrl
		};
	}

	async deleteStoredFile(publicUrl: string): Promise<void> {
		if (!publicUrl) {
			return;
		}

		const safeFileName = path.basename(publicUrl);
		const targetFilePath = path.resolve(this.uploadsReceiptsDirectory, safeFileName);

		try {
			await fs.unlink(targetFilePath);
		} catch {
			// Ignore if file doesn't exist
		}
	}
}
