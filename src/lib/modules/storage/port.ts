import type { StoredFileMetadata } from './types';

export interface FileStoragePort {
	uploadReceiptImage(
		fileBuffer: Buffer,
		fileName: string,
		mimeType: string
	): Promise<StoredFileMetadata>;
	deleteStoredFile(publicUrl: string): Promise<void>;
}
