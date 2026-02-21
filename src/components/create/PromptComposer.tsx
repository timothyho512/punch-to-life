"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { startStory, refinePrompt } from "@/lib/api";
import { useWorldStore } from "@/stores/worldStore";
import type { StartResponse } from "@/lib/types";

interface ChatMessage {
  role: "user" | "agent";
  text: string;
}

export function PromptComposer() {
  const [input, setInput] = useState("");
  const [genre, setGenre] = useState("fantasy");
  const [visualStyle, setVisualStyle] = useState("realistic");
  const [worldSize, setWorldSize] = useState("room");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);

  const router = useRouter();
  const feedEndRef = useRef<HTMLDivElement>(null);

  const {
    setWorldId,
    setStage,
    setWorldPackage,
    setSkyboxUrl,
    appendNarrative,
    setChoices,
    reset,
  } = useWorldStore();

  // Auto-scroll chat feed
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleResponse = (response: StartResponse) => {
    if (response.state === "needs_refinement") {
      setMessages((prev) => [
        ...prev,
        { role: "agent", text: response.feedback },
      ]);
      setLoading(false);
    } else if (response.state === "ready") {
      setMessages((prev) => [
        ...prev,
        { role: "agent", text: "Your story is ready! Loading scene..." },
      ]);

      const worldId = response.worldId;
      setWorldId(worldId);
      setStage("live");
      appendNarrative([
        { type: "narration", text: response.initialStory.narrative },
      ]);
      setChoices(response.initialStory.choices);
      if (response.skyboxUrl) {
        setSkyboxUrl(response.skyboxUrl);
      }

      router.push(`/world/${worldId}`);
    } else if (response.state === "failed") {
      setError(response.error);
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setError(null);
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      let response: StartResponse;

      if (!hasSubmittedOnce) {
        // First submit — call startStory with full payload
        reset();
        setHasSubmittedOnce(true);
        response = await startStory({
          prompt: text,
          genre,
          visualStyle,
          worldSize,
          images: [],
        });
      } else {
        // Refinement round — send additional context
        response = await refinePrompt(text);
      }

      handleResponse(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to connect. Is the Python backend running?",
      );
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isValid = hasSubmittedOnce || input.trim().length >= 10;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-display font-bold mb-1">
          Create a story
        </h1>
        <p className="text-sm text-muted-foreground">
          Describe the story you want to bring to life
        </p>
      </div>

      {/* Genre / Style / Size — only shown before first submit */}
      {!hasSubmittedOnce && (
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Genre
            </label>
            <Select value={genre} onValueChange={setGenre}>
              <SelectTrigger className="glass">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fantasy">Fantasy</SelectItem>
                <SelectItem value="sci-fi">Sci-fi</SelectItem>
                <SelectItem value="modern">Modern</SelectItem>
                <SelectItem value="horror">Horror</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Visual style
            </label>
            <Select value={visualStyle} onValueChange={setVisualStyle}>
              <SelectTrigger className="glass">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="realistic">Realistic</SelectItem>
                <SelectItem value="stylized">Stylized</SelectItem>
                <SelectItem value="low-poly">Low poly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              World size
            </label>
            <Select value={worldSize} onValueChange={setWorldSize}>
              <SelectTrigger className="glass">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="room">Room</SelectItem>
                <SelectItem value="street">Street</SelectItem>
                <SelectItem value="district">District</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Chat feed */}
      {messages.length > 0 && (
        <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto rounded-lg border border-border/50 p-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2.5 text-sm ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {msg.role === "agent" && (
                  <Sparkles className="inline-block h-3.5 w-3.5 mr-1.5 -mt-0.5 opacity-70" />
                )}
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg px-4 py-2.5 text-sm flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Thinking...
              </div>
            </div>
          )}
          <div ref={feedEndRef} />
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Input area */}
      <div className="flex gap-2">
        <Textarea
          placeholder={
            hasSubmittedOnce
              ? "Add more detail about your story..."
              : "A dimly lit fantasy tavern with a roaring fireplace, mysterious patrons, and a secret door behind the bar..."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-[80px] glass resize-none text-base flex-1"
          disabled={loading}
        />
        <Button
          size="icon"
          disabled={!isValid || loading || !input.trim()}
          onClick={handleSubmit}
          className="glow-primary h-auto min-w-[48px]"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
      {!hasSubmittedOnce && input.length > 0 && input.length < 10 && (
        <p className="text-xs text-destructive -mt-4">
          Prompt must be at least 10 characters
        </p>
      )}
    </div>
  );
}
