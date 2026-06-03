export type TaskCategory = "School" | "Work" | "Health" | "Chore" | "Personal" | "Other";
export type Priority = "Low" | "Medium" | "High";
export type RiskLevel = "Green" | "Yellow" | "Red" | "Black";
export type TaskStatus = "Not Started" | "In Progress" | "Done" | "Missed";
export type EnergyLevel = "Low" | "Medium" | "High";
export type StressLevel = "Low" | "Medium" | "High";

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  dueDate: string;
  estimatedMinutes: number;
  priority: Priority;
  risk: RiskLevel;
  nextAction: string;
  status: TaskStatus;
}

export interface PlanBlock {
  time: string;
  action: string;
  reason: string;
  taskId?: string;
}

export interface DailyPlan {
  todayMission: string;
  availableMinutes: number;
  energy: EnergyLevel;
  stress: StressLevel;
  blocks: PlanBlock[];
  explanation: string;
}

export interface RiskAlert {
  taskTitle: string;
  taskId: string;
  risk: RiskLevel;
  reason: string;
  intervention: string;
}

export interface DecisionOption {
  option: string;
  score: number;
  reason: string;
}

export interface DecisionResult {
  recommendation: string;
  options: DecisionOption[];
}

export interface RecoveryStep {
  time: string;
  action: string;
}

export interface RecoveryPlan {
  taskTitle: string;
  goal: string;
  steps: RecoveryStep[];
  mindset: string;
}

export interface DailyDebriefResult {
  completed: number;
  missed: number;
  moved: number;
  total: number;
  pattern: string;
  tomorrowAdvice: string;
}

export interface DailyConstraints {
  availableMinutes: number;
  energy: EnergyLevel;
  stress: StressLevel;
}

export type AgentLogLevel = "info" | "warning" | "success" | "action";

export interface AgentLogEntry {
  level: AgentLogLevel;
  message: string;
}

export interface AgentRunResult {
  tasks: Task[];
  plan: DailyPlan;
  riskAlerts: RiskAlert[];
  recoveryPlans: RecoveryPlan[];
  topRecommendation: string;
  activityLog: AgentLogEntry[];
}
