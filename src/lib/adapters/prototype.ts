import type { AuthPort } from '#lib/modules/auth';
import type { FinancialDataPort } from '#lib/modules/financial';
import type { FileStoragePort } from '#lib/modules/storage';
import type { TaskLifecyclePort } from '#lib/modules/task';
import { InMemoryAuthAdapter } from './InMemoryAuthAdapter';
import { InMemoryFinancialAdapter } from './InMemoryFinancialAdapter';
import { InMemoryFileStorageAdapter } from './InMemoryFileStorageAdapter';
import { MockTaskLifecycleAdapter } from './MockTaskLifecycleAdapter';

export interface AppAdapters {
  authAdapter: AuthPort;
  financialAdapter: FinancialDataPort;
  fileStorageAdapter: FileStoragePort;
  taskLifecycleAdapter: TaskLifecyclePort;
}

export const prototypeAdapters: AppAdapters = {
  authAdapter: new InMemoryAuthAdapter(),
  financialAdapter: new InMemoryFinancialAdapter(),
  fileStorageAdapter: new InMemoryFileStorageAdapter(),
  taskLifecycleAdapter: new MockTaskLifecycleAdapter()
};
