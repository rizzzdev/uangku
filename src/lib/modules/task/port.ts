import type { AsyncTaskJobEntity, TaskJobStatusEnum } from './types';

export interface TaskLifecyclePort {
	createJob(jobType: string): Promise<AsyncTaskJobEntity>;
	getJobById(jobId: string): Promise<AsyncTaskJobEntity | null>;
	updateJobProgress(
		jobId: string,
		status: TaskJobStatusEnum,
		progressPercent: number,
		resultPayload?: unknown,
		errorMessage?: string | null
	): Promise<AsyncTaskJobEntity>;
}
