import type { ApprovalRequest } from '../types/approval';
import { validApproval } from './agent';
export const validateApproval = validApproval;
export async function getApprovalReview(a: ApprovalRequest, id: string) { if (!validApproval(a,id)) throw new Error('Expired approval'); return 'Local demo • Review before saving'; }
