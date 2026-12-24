export type PaymentStatus = 'paid' | 'pending';

export type FilterMode = 'all' | 'pending' | 'paid';

export type SortMode = 'order' | 'name' | 'pending-first';

export interface Participant {
  id: string;
  name: string;
  shares: number;
  status: PaymentStatus;
  sortOrder?: number;
  createdAt: number;
}

export interface PoolConfig {
  title: string;
  drawYear: string;
  quotaValue: number;
}

export interface PoolState {
  config: PoolConfig;
  participants: Participant[];
}

export interface PoolSummary {
  participantCount: number;
  paidCount: number;
  pendingCount: number;
  totalShares: number;
  paidShares: number;
  pendingShares: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  progressPercent: number;
  allPaid: boolean;
}
