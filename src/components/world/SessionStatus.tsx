import { Wifi, WifiOff, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  connectionStatus: "connected" | "disconnected";
  lastResponseTime: number | null;
  worldState: string;
}

export function SessionStatus({ connectionStatus, lastResponseTime, worldState }: Props) {
  return (
    <Card className="glass">
      <CardContent className="flex items-center gap-4 py-3 px-4 text-xs">
        <div className="flex items-center gap-1.5">
          {connectionStatus === "connected" ? (
            <Wifi className="h-3.5 w-3.5 text-green-500" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-destructive" />
          )}
          <span className="capitalize">{connectionStatus}</span>
        </div>
        {lastResponseTime && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{new Date(lastResponseTime).toLocaleTimeString()}</span>
          </div>
        )}
        <div className="ml-auto text-muted-foreground capitalize">{worldState}</div>
      </CardContent>
    </Card>
  );
}
