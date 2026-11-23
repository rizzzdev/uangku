import type { AsyncTaskJobEntity, TaskJobStatusEnum, TaskLifecyclePort } from '#lib/modules/task';

export class MockTaskLifecycleAdapter implements TaskLifecyclePort {
  private readonly asyncTasks: Map<string, AsyncTaskJobEntity> = new Map();

  async createJob(jobType: string): Promise<AsyncTaskJobEntity> {
    const jobId = `task-job-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newJob: AsyncTaskJobEntity = {
      id: jobId,
      jobType,
      status: 'PENDING',
      progressPercent: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.asyncTasks.set(jobId, newJob);

    // Simulate async progress in background
    setTimeout(() => {
      const current = this.asyncTasks.get(jobId);
      if (current) {
        current.status = 'PROCESSING';
        current.progressPercent = 50;
        current.updatedAt = new Date();
      }
    }, 500);

    setTimeout(() => {
      const current = this.asyncTasks.get(jobId);
      if (current) {
        current.status = 'COMPLETED';
        current.progressPercent = 100;
        current.resultPayload = { downloadUrl: `/reports/export-${jobId}.pdf` };
        current.updatedAt = new Date();
      }
    }, 1500);

    return newJob;
  }

  async getJobById(jobId: string): Promise<AsyncTaskJobEntity | null> {
    const job = this.asyncTasks.get(jobId);
    return job ? { ...job } : null;
  }

  async updateJobProgress(
    jobId: string,
    status: TaskJobStatusEnum,
    progressPercent: number,
    resultPayload?: unknown,
    errorMessage?: string | null
  ): Promise<AsyncTaskJobEntity> {
    const job = this.asyncTasks.get(jobId);
    if (!job) {
      throw new Error(`Async task dengan ID ${jobId} tidak ditemukan.`);
    }

    job.status = status;
    job.progressPercent = progressPercent;
    job.resultPayload = resultPayload;
    job.errorMessage = errorMessage || null;
    job.updatedAt = new Date();

    return { ...job };
  }
}
