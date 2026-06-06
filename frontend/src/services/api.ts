export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  annualIncome: number;
  creditScore: number;
}

export interface Document {
  id: string;
  fileName: string;
  documentType: string;
  storageUrl: string;
  uploadedAt: string;
}

export interface AssessmentResult {
  id: string;
  aiScore: number;
  decisionRecommendation: 'Approved' | 'ManualReview' | 'Rejected';
  explanation: string;
  confidenceScore: number;
  assessedAt: string;
}

export interface LoanApplicationDetail {
  id: string;
  amountRequested: number;
  termMonths: number;
  purpose: string;
  status: 'Submitted' | 'PendingAiAssessment' | 'UnderReview' | 'Approved' | 'Rejected';
  statusText: string;
  createdAt: string;
  updatedAt: string;
  customer: Customer;
  documents: Document[];
  assessmentResult: AssessmentResult | null;
}

export interface LoanApplicationSummary {
  id: string;
  customerName: string;
  customerEmail: string;
  amountRequested: number;
  termMonths: number;
  status: 'Submitted' | 'PendingAiAssessment' | 'UnderReview' | 'Approved' | 'Rejected';
  statusText: string;
  aiScore: number | null;
  decisionRecommendation: 'Approved' | 'ManualReview' | 'Rejected' | null;
  createdAt: string;
}

export interface StatusDistribution {
  status: string;
  count: number;
  percentage: number;
}

export interface MonthlyStat {
  month: string;
  count: number;
  volume: number;
}

export interface DashboardStats {
  totalApplications: number;
  totalAmountRequested: number;
  approvedCount: number;
  approvedAmount: number;
  rejectedCount: number;
  pendingCount: number;
  underReviewCount: number;
  averageAiScore: number;
  statusDistribution: StatusDistribution[];
  monthlyStats: MonthlyStat[];
}

const API_BASE_URL = '/api';

export const api = {
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await fetch(`${API_BASE_URL}/dashboard/stats`);
    if (!response.ok) throw new Error('Failed to fetch dashboard stats');
    return response.json();
  },

  async getLoanApplications(search?: string, status?: string): Promise<LoanApplicationSummary[]> {
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (status) query.append('status', status);

    const response = await fetch(`${API_BASE_URL}/loanapplications?${query.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch loan applications');
    return response.json();
  },

  async getLoanApplicationById(id: string): Promise<LoanApplicationDetail> {
    const response = await fetch(`${API_BASE_URL}/loanapplications/${id}`);
    if (!response.ok) throw new Error(`Failed to fetch application ${id}`);
    return response.json();
  },

  async createLoanApplication(data: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    annualIncome: number;
    creditScore: number;
    amountRequested: number;
    termMonths: number;
    purpose: string;
    documents: Array<{ fileName: string; documentType: string; storageUrl: string }>;
  }): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/loanapplications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to submit loan application');
    return response.text(); // returns the Guid string
  },

  async updateLoanStatus(id: string, status: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/loanapplications/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: parseInt(status) || status }),
    });
    if (!response.ok) throw new Error('Failed to update loan status');
  },

  async chatAboutLoan(id: string, message: string, history: Array<{ sender: 'user' | 'ai'; text: string }>): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/loanapplications/${id}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        historyJson: JSON.stringify(history),
      }),
    });
    if (!response.ok) throw new Error('Failed to converse with LendWise AI');
    const data = await response.json();
    return data.reply;
  }
};
