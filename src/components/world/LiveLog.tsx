import { useEffect, useRef, useState } from "react";
import { Info, AlertTriangle, XCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { LogEntry } from "@/lib/types";

interface Props {
  logs: LogEntry[];
}

const levelIcon = {
  info: <Info className="h-3.5 w-3.5 text-primary shrink-0" />,
  warn: <AlertTriangle className="h-3.5 w-3.5 text-accent shrink-0" />,
  error: <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />,
};

export function LiveLog({ logs }: Props) {
  const [autoScroll, setAutoScroll] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs, autoScroll]);

  return (
    <div className="glass rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
        <span className="text-xs font-medium text-muted-foreground">Live Logs</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Auto-scroll</span>
          <Switch checked={autoScroll} onCheckedChange={setAutoScroll} className="scale-75" />
        </div>
      </div>
      <div className="h-48 overflow-y-auto p-3 font-mono text-xs space-y-1">
        {logs.map((log, i) => (
          <div key={i} className="flex items-start gap-2">
            {levelIcon[log.level]}
            <span className="text-muted-foreground shrink-0">
              {new Date(log.ts).toLocaleTimeString()}
            </span>
            <span className={log.level === "error" ? "text-destructive" : "text-foreground"}>
              {log.msg}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
