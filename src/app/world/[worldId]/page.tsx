"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  SparkViewer,
  type SparkViewerHandle,
} from "@/components/world/SparkViewer";
import { Header } from "@/components/Header";
import { useWorldStore } from "@/stores/worldStore";
import { sendChoice } from "@/lib/api";

export default function WorldPage() {
  const params = useParams();
  const router = useRouter();
  const worldId = params.worldId as string;
  const sparkRef = useRef<SparkViewerHandle>(null);
  const [choiceLoading, setChoiceLoading] = useState(false);

  const {
    stage,
    worldPackage,
    skyboxUrl,
    storyFeed,
    choices,
    isPaused,
    setSkyboxUrl,
    appendNarrative,
    setChoices,
    setLastResponseTime,
    reset,
  } = useWorldStore();

  // If user lands on /world without a ready world, redirect to create
  useEffect(() => {
    if (!worldPackage && stage !== "live") {
      router.push("/");
    }
  }, [worldPackage, stage, router]);

  // Poll for skybox URL in background
  useEffect(() => {
    if (skyboxUrl) return; // already have one
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/skybox");
        const data = await res.json();
        if (data.status === "ready" && data.url) {
          setSkyboxUrl(data.url);
          clearInterval(interval);
        } else if (data.status === "failed" || data.status === "idle") {
          // stop polling if failed or nothing is generating
          if (data.status === "failed") clearInterval(interval);
        }
      } catch {
        // keep polling
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [skyboxUrl, setSkyboxUrl]);

  const handleChoice = useCallback(
    async (choiceId: string) => {
      if (!worldId) return;
      setChoiceLoading(true);
      try {
        const res = await sendChoice(worldId, choiceId);
        appendNarrative(res.narrativeDelta);
        setChoices(res.nextChoices);
        setLastResponseTime(Date.now());
        if (res.sceneDelta) sparkRef.current?.applySceneDelta(res.sceneDelta);
      } finally {
        setChoiceLoading(false);
      }
    },
    [worldId, appendNarrative, setChoices, setLastResponseTime],
  );

  const handleEndStory = () => {
    reset();
    router.push("/");
  };

  if (stage !== "live" && !worldPackage) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-semibold">Loading world...</h1>
          <Button onClick={() => router.push("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Create
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background relative">
      <Header />
      <div className="flex-1 flex flex-col pt-16 pb-4 px-4 min-h-0">
        {/* Live stage - full screen, no scroll */}
        <div className="flex-1 min-h-0 relative">
          {/* Back button overlay */}
          <div className="absolute top-4 left-4 z-10">
            <Button
              variant="ghost"
              size="sm"
              className="glass"
              onClick={() => router.push("/")}
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          </div>
          <SparkViewer
            ref={sparkRef}
            isPaused={isPaused}
            imageUrl={skyboxUrl || worldPackage?.skybox?.equirectUrl}
          />
          {/* Narrative text overlay */}
          {storyFeed.length > 0 && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 w-[min(700px,90%)] max-h-[40%] overflow-y-auto">
              <div className="glass rounded-lg px-5 py-4 text-sm leading-relaxed space-y-2">
                {storyFeed.map((segment, i) => (
                  <p key={i} className={segment.type === "dialogue" ? "italic" : ""}>
                    {segment.speaker && (
                      <span className="font-semibold">{segment.speaker}: </span>
                    )}
                    {segment.text}
                  </p>
                ))}
              </div>
            </div>
          )}
          {/* Two choices overlaid at the bottom */}
          {choices.length > 0 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 grid grid-cols-2 gap-3 w-[min(600px,90%)]">
              {choices.slice(0, 2).map((choice) => (
                <Button
                  key={choice.id}
                  variant="outline"
                  className="glass hover:border-primary/50 hover:bg-primary/5 text-sm py-3 px-5 h-auto whitespace-normal text-center leading-snug"
                  disabled={choiceLoading}
                  onClick={() => handleChoice(choice.id)}
                >
                  {choice.text}
                </Button>
              ))}
            </div>
          )}
          {/* End story when no choices remain */}
          {choices.length === 0 && storyFeed.length > 0 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
              <Button onClick={handleEndStory} className="glow-primary">
                End Story
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
