import { prototypeAdapters, type AppAdapters } from '#lib/adapters';
import { AuthService } from '#lib/modules/auth';
import { FinancialService } from '#lib/modules/financial';
import { FileStorageService } from '#lib/modules/storage';
import { TaskLifecycleService } from '#lib/modules/task';

export class ApplicationContainer {
  public readonly authService: AuthService;
  public readonly financialService: FinancialService;
  public readonly fileStorageService: FileStorageService;
  public readonly taskLifecycleService: TaskLifecycleService;

  constructor(adapters: AppAdapters = prototypeAdapters) {
    this.authService = new AuthService(adapters.authAdapter);
    this.financialService = new FinancialService(adapters.financialAdapter);
    this.fileStorageService = new FileStorageService(adapters.fileStorageAdapter);
    this.taskLifecycleService = new TaskLifecycleService(adapters.taskLifecycleAdapter);
  }
}

// Global Singleton DI instance
export const container = new ApplicationContainer();
