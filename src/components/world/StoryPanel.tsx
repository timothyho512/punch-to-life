import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { NarrativeSegment, StoryChoice } from "@/lib/types";

interface Props {
  storyFeed: NarrativeSegment[];
  choices: StoryChoice[];
  onChoice: (choiceId: string) => void;
  onAction: (text: string) => void;
  loading: boolean;
}

export function StoryPanel({ storyFeed, choices, onChoice, onAction, loading }: Props) {
  const [actionText, setActionText] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [storyFeed]);

  const handleAction = () => {
    if (!actionText.trim()) return;
    onAction(actionText.trim());
    setActionText("");
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Story feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto space-y-3 min-h-0 pr-1">
        {storyFeed.map((seg, i) => (
          <div
            key={i}
            className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
              seg.type === "dialogue"
                ? "glass border-l-2 border-primary ml-4"
                : "bg-muted/30"
            }`}
          >
            {seg.speaker && (
              <p className="text-xs font-semibold text-primary mb-1">{seg.speaker}</p>
            )}
            <p>{seg.text}</p>
          </div>
        ))}
      </div>

      {/* Choice buttons */}
      {choices.length > 0 && (
        <div className="space-y-2">
          {choices.map((choice) => (
            <Button
              key={choice.id}
              variant="outline"
              className="w-full justify-start text-left text-sm h-auto py-3 glass hover:border-primary/50 hover:bg-primary/5"
              disabled={loading}
              onClick={() => onChoice(choice.id)}
            >
              {choice.text}
            </Button>
          ))}
        </div>
      )}

      {/* Freeform action */}
      <div className="flex gap-2">
        <Input
          placeholder="Type an action…"
          value={actionText}
          onChange={(e) => setActionText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAction()}
          className="glass"
          disabled={loading}
        />
        <Button size="icon" onClick={handleAction} disabled={!actionText.trim() || loading}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
