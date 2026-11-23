import type { FileStoragePort, StoredFileMetadata } from '#lib/modules/storage';

export class InMemoryFileStorageAdapter implements FileStoragePort {
  private readonly storedFilesMap: Map<string, { buffer: Buffer; meta: StoredFileMetadata }> = new Map();

  async uploadReceiptImage(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<StoredFileMetadata> {
    const fileId = `receipt-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const publicUrl = `/uploads/receipts/${fileId}-${sanitizedFileName}.webp`;

    const metadata: StoredFileMetadata = {
      fileId,
      originalFileName: fileName,
      contentType: 'image/webp',
      fileSizeBytes: fileBuffer.length,
      publicUrl
    };

    this.storedFilesMap.set(publicUrl, {
      buffer: fileBuffer,
      meta: metadata
    });

    return metadata;
  }

  async deleteStoredFile(publicUrl: string): Promise<void> {
    this.storedFilesMap.delete(publicUrl);
  }
}
