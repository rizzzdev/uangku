import type { AppAdapters } from './prototype';
import { PrismaAuthAdapter } from './PrismaAuthAdapter';
import { PrismaFinancialAdapter } from './PrismaFinancialAdapter';
import { DiskFileStorageAdapter } from './DiskFileStorageAdapter';
import { DbTaskLifecycleAdapter } from './DbTaskLifecycleAdapter';

export const productionAdapters: AppAdapters = {
	authAdapter: new PrismaAuthAdapter(),
	financialAdapter: new PrismaFinancialAdapter(),
	fileStorageAdapter: new DiskFileStorageAdapter(),
	taskLifecycleAdapter: new DbTaskLifecycleAdapter()
};
