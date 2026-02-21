import { CheckCircle, Circle, Loader2, XCircle } from "lucide-react";
import type { WorkflowStep } from "@/lib/types";

interface Props {
  steps: WorkflowStep[];
}

const statusIcon = {
  queued: <Circle className="h-4 w-4 text-muted-foreground" />,
  running: <Loader2 className="h-4 w-4 text-primary animate-spin" />,
  done: <CheckCircle className="h-4 w-4 text-green-500" />,
  failed: <XCircle className="h-4 w-4 text-destructive" />,
};

export function WorkflowTimeline({ steps }: Props) {
  return (
    <div className="space-y-1">
      {steps.map((step, i) => (
        <div
          key={step.key}
          className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
            step.status === "running" ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/30"
          }`}
        >
          <div className="relative">
            {statusIcon[step.status]}
            {i < steps.length - 1 && (
              <div className={`absolute left-1/2 top-full h-3 w-px -translate-x-1/2 ${
                step.status === "done" ? "bg-green-500/50" : "bg-border"
              }`} />
            )}
          </div>
          <span className={`text-sm font-medium ${
            step.status === "running" ? "text-primary" : step.status === "done" ? "text-foreground" : "text-muted-foreground"
          }`}>
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}
