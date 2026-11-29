export interface ApprovalRequest {
  type: "approval_request";
  id: string;
  name: string;
  display_name?: string;
  arguments: string;
  supports_session_approval?: boolean;
  url: string;
}

export interface AgentContent {
  type: string;
  text?: string;
}

export interface AgentOutput {
  type: string;
  id?: string;
  role?: string;
  content?: AgentContent[];
  status?: string;
  name?: string;
  display_name?: string;
  arguments?: string;
  supports_session_approval?: boolean;
  url?: string;
}

export interface AgentResponse {
  id: string;
  status: string;
  conversation?: {
    id: string;
  };
  output?: AgentOutput[];
}

export interface AgentResult {
  text: string;
  conversationId: string | null;
  approvals: ApprovalRequest[];
}

export type ApprovalDecision = "approve" | "reject";
