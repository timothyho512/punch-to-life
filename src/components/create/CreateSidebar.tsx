import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const templates = [
  "Fantasy tavern",
  "Sci-fi hangar",
  "Haunted manor",
  "Cozy studio",
  "Cyberpunk alley",
];

export function CreateSidebar() {
  return (
    <div className="flex flex-col gap-6">
      <Card className="glass">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-display flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            Templates
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {templates.map((t) => (
            <button
              key={t}
              className="text-xs px-3 py-1.5 rounded-full border border-border hover:border-primary/50 hover:bg-primary/10 text-muted-foreground hover:text-foreground transition-colors"
            >
              {t}
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
