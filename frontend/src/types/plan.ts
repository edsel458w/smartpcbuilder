export interface PlanNode {
  id: string;
  operator: string;
  preconditions: string[];
  add: string[];
  delete: string[];
  bindings: Record<string, string>;
  status: "UNBOUND" | "BOUND" | "INVALID";
}

export interface PlanEdge {
  id: string;
  source: string;
  target: string;
  kind: "ORDERING" | "CAUSAL";
  predicate: string | null;
}

export interface PlanThreat {
  id: string;
  nodeId: string;
  causalEdgeId: string;
  predicate: string;
  status: "OPEN" | "RESOLVED";
  reason: string;
}

export interface PlanRepair {
  threatId: string;
  action: string;
  reason: string;
}

export interface PlanView {
  status: "UNBOUND" | "VALID" | "INVALID";
  complete: boolean;
  nodes: PlanNode[];
  edges: PlanEdge[];
  openGoals: string[];
  threats: PlanThreat[];
  repairs: PlanRepair[];
}
