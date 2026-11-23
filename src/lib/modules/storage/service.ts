import type { FileStoragePort } from './port';
import type { StoredFileMetadata } from './types';

export class FileStorageService {
  private readonly fileStoragePort: FileStoragePort;

  constructor(fileStoragePort: FileStoragePort) {
    this.fileStoragePort = fileStoragePort;
  }

  async uploadReceipt(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<StoredFileMetadata> {
    return await this.fileStoragePort.uploadReceiptImage(fileBuffer, fileName, mimeType);
  }

  async deleteFile(publicUrl: string): Promise<void> {
    await this.fileStoragePort.deleteStoredFile(publicUrl);
  }
}
