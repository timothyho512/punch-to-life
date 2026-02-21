"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createWorld, getWorldStatus, getWorldPackage } from "@/lib/api";
import { useWorldStore } from "@/stores/worldStore";

export function PromptComposer() {
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("fantasy");
  const [visualStyle, setVisualStyle] = useState("realistic");
  const [worldSize, setWorldSize] = useState("room");
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const router = useRouter();
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    setWorldId,
    setStage,
    setSteps,
    addLogs,
    setWorldPackage,
    appendNarrative,
    setChoices,
    reset,
  } = useWorldStore();

  const isValid = prompt.trim().length >= 10;

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    setLoadingMsg("Creating story…");
    reset();

    try {
      const worldId = await createWorld({
        prompt,
        genre,
        visualStyle,
        worldSize,
        images: [],
      });
      setWorldId(worldId);
      setStage("generating");
      setLoadingMsg("Generating your story…");

      // Poll until ready
      pollRef.current = setInterval(async () => {
        try {
          const status = await getWorldStatus(worldId);
          setSteps(status.steps);
          addLogs(status.logs);

          // Update loading message based on current step
          const running = status.steps.find((s) => s.status === "running");
          if (running) setLoadingMsg(running.label + "…");

          if (status.state === "ready") {
            if (pollRef.current) clearInterval(pollRef.current);
            const pkg = await getWorldPackage(worldId);
            setWorldPackage(pkg);
            appendNarrative([
              { type: "narration", text: pkg.initialStory.narrative },
            ]);
            setChoices(pkg.initialStory.choices);
            setStage("live");
            router.push(`/world/${worldId}`);
          }
          if (status.state === "failed") {
            if (pollRef.current) clearInterval(pollRef.current);
            setLoading(false);
            setLoadingMsg("Generation failed. Please try again.");
          }
        } catch {
          // keep polling
        }
      }, 2000);
    } catch {
      setLoading(false);
      setLoadingMsg("");
    }
  };

  return (
    <>
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      )}
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-display font-bold mb-1">
            Create a story
          </h1>
          <p className="text-sm text-muted-foreground">
            Describe the story you want to bring to life
          </p>
        </div>

        <Textarea
          placeholder="A dimly lit fantasy tavern with a roaring fireplace, mysterious patrons, and a secret door behind the bar..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="min-h-[140px] glass resize-none text-base"
          disabled={loading}
        />
        {prompt.length > 0 && prompt.length < 10 && (
          <p className="text-xs text-destructive">
            Prompt must be at least 10 characters
          </p>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Genre
            </label>
            <Select value={genre} onValueChange={setGenre} disabled={loading}>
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
            <Select
              value={visualStyle}
              onValueChange={setVisualStyle}
              disabled={loading}
            >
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
            <Select
              value={worldSize}
              onValueChange={setWorldSize}
              disabled={loading}
            >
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

        <Button
          size="lg"
          disabled={!isValid || loading}
          onClick={handleSubmit}
          className="glow-primary"
        >
          <Send className="mr-2 h-4 w-4" />
          Generate story
        </Button>
      </div>
    </>
  );
}
