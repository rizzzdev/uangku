import type { TaskLifecyclePort } from './port';
import type { AsyncTaskJobEntity, TaskJobStatusEnum } from './types';

export class TaskLifecycleService {
  private readonly taskLifecyclePort: TaskLifecyclePort;

  constructor(taskLifecyclePort: TaskLifecyclePort) {
    this.taskLifecyclePort = taskLifecyclePort;
  }

  async createJob(jobType: string): Promise<AsyncTaskJobEntity> {
    return await this.taskLifecyclePort.createJob(jobType);
  }

  async getJob(jobId: string): Promise<AsyncTaskJobEntity | null> {
    return await this.taskLifecyclePort.getJobById(jobId);
  }

  async updateProgress(
    jobId: string,
    status: TaskJobStatusEnum,
    progressPercent: number,
    resultPayload?: unknown,
    errorMessage?: string | null
  ): Promise<AsyncTaskJobEntity> {
    return await this.taskLifecyclePort.updateJobProgress(jobId, status, progressPercent, resultPayload, errorMessage);
  }
}
