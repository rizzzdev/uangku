export type TaskJobStatusEnum = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface AsyncTaskJobEntity {
  id: string;
  jobType: string;
  status: TaskJobStatusEnum;
  progressPercent: number;
  resultPayload?: unknown;
  errorMessage?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
