import { prisma } from '#lib/db';
import type { AsyncTaskJobEntity, TaskJobStatusEnum, TaskLifecyclePort } from '#lib/modules/task';

export class DbTaskLifecycleAdapter implements TaskLifecyclePort {
	async createJob(jobType: string): Promise<AsyncTaskJobEntity> {
		const createdJobRecord = await prisma.asyncTaskJob.create({
			data: {
				jobType,
				status: 'PENDING',
				progressPercent: 0
			}
		});

		return {
			id: createdJobRecord.id,
			jobType: createdJobRecord.jobType,
			status: createdJobRecord.status,
			progressPercent: createdJobRecord.progressPercent,
			resultPayload: createdJobRecord.resultPayload ?? undefined,
			errorMessage: createdJobRecord.errorMessage,
			createdAt: createdJobRecord.createdAt,
			updatedAt: createdJobRecord.updatedAt
		};
	}

	async getJobById(jobId: string): Promise<AsyncTaskJobEntity | null> {
		const foundJobRecord = await prisma.asyncTaskJob.findFirst({
			where: {
				id: jobId,
				deletedAt: null
			}
		});

		if (!foundJobRecord) {
			return null;
		}

		return {
			id: foundJobRecord.id,
			jobType: foundJobRecord.jobType,
			status: foundJobRecord.status,
			progressPercent: foundJobRecord.progressPercent,
			resultPayload: foundJobRecord.resultPayload ?? undefined,
			errorMessage: foundJobRecord.errorMessage,
			createdAt: foundJobRecord.createdAt,
			updatedAt: foundJobRecord.updatedAt
		};
	}

	async updateJobProgress(
		jobId: string,
		status: TaskJobStatusEnum,
		progressPercent: number,
		resultPayload?: unknown,
		errorMessage?: string | null
	): Promise<AsyncTaskJobEntity> {
		const updatedJobRecord = await prisma.asyncTaskJob.update({
			where: { id: jobId },
			data: {
				status,
				progressPercent,
				resultPayload:
					resultPayload !== undefined ? JSON.parse(JSON.stringify(resultPayload)) : undefined,
				errorMessage: errorMessage || null
			}
		});

		return {
			id: updatedJobRecord.id,
			jobType: updatedJobRecord.jobType,
			status: updatedJobRecord.status,
			progressPercent: updatedJobRecord.progressPercent,
			resultPayload: updatedJobRecord.resultPayload ?? undefined,
			errorMessage: updatedJobRecord.errorMessage,
			createdAt: updatedJobRecord.createdAt,
			updatedAt: updatedJobRecord.updatedAt
		};
	}
}
