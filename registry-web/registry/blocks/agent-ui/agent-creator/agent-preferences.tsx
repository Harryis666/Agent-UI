"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";

import { useEffect, useState } from "react";
import { Bell, Globe, Play, Volume2 } from "lucide-react";
import { SettingsCard } from "@/registry/blocks/agent-ui/agent-creator/settings-rows";
import { Button } from "@/registry/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select";
import { Switch } from "@/registry/ui/switch";
import { SegmentedControl, SegmentedControlItem } from "@/registry/ui/segmented-control";
import {
  AGENT_LANGUAGES,
  AGENT_SPEECH_RATES,
  normalizeAgentPreferences,
  type Agent,
  type AgentPreferences,
} from "@/registry/blocks/agent-ui/agent-creator/data";

const PREVIEW_TEXT: Record<AgentPreferences["language"], string> = {
  auto: "Hello! Ready when you are.", en: "Hello! Ready when you are.",
  tr: "Merhaba! Hazır olduğunda başlayabiliriz.", es: "¡Hola! Podemos empezar cuando quieras.",
  fr: "Bonjour ! Nous pouvons commencer quand vous voulez.", de: "Hallo! Wir können anfangen, wenn du bereit bist.",
  ja: "こんにちは！準備ができたら始めましょう。", pt: "Olá! Podemos começar quando quiser.",
};

/** Uses device voices for preview; preferences also travel with the agent to onRespond. */
export function AgentPreferencesPanel({ agent, onChange }: { agent: Agent; onChange: (agent: Agent) => void }) {
  const localize = useTemplateCopy();
  const preferences = normalizeAgentPreferences(agent.preferences ?? null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [canPreview, setCanPreview] = useState(false);
  const update = (patch: Partial<AgentPreferences>) => onChange({ ...agent, preferences: { ...preferences, ...patch } });

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const refresh = () => {
      setCanPreview(true);
      setVoices(synth.getVoices().filter((voice) => voice.localService));
    };
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => { synth.removeEventListener("voiceschanged", refresh); synth.cancel(); };
  }, []);

  const matchingVoices = voices.filter((voice) => preferences.language === "auto" || voice.lang.toLowerCase().startsWith(preferences.language));
  const selectedVoice = voices.find((voice) => (preferences.voice === "alice" ? voice.name.toLowerCase() === "alice" : voice.voiceURI === preferences.voice));
  const selectedVoiceKey = preferences.voice === "alice" ? selectedVoice?.voiceURI ?? "system" : preferences.voice || "off";
  const choices = matchingVoices.slice(0, 12);
  if (selectedVoice && !choices.includes(selectedVoice)) choices.push(selectedVoice);
  const preview = () => {
    if (!canPreview || !preferences.voice) return;
    const utterance = new SpeechSynthesisUtterance(PREVIEW_TEXT[preferences.language]);
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = preferences.speed;
    utterance.lang = preferences.language === "auto" ? selectedVoice?.lang ?? navigator.language : preferences.language;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return localize(<div data-slot="agent-preferences" className="mt-4 flex flex-col gap-3 pb-3">
    <SettingsCard className="px-3">
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-3">
        <span className="flex items-center gap-2 text-sm text-foreground"><Globe size={20} className="text-muted-foreground" aria-hidden />Language</span>
        <Select
          value={preferences.language}
          onValueChange={(key) => update({ language: key as AgentPreferences["language"] })}
        >
          <SelectTrigger size="sm" aria-label="Agent language" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AGENT_LANGUAGES.map((language) => (
              <SelectItem key={language.id} value={language.id}>{language.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3 py-3">
        <Bell size={20} className="shrink-0 text-muted-foreground" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm text-foreground">Notifications</span>
          <p className="text-xs text-muted-foreground">Show a notice when a reply is ready.</p>
        </div>
        <Switch
          aria-label="Notify when this agent finishes"
          size="sm"
          checked={preferences.notifications}
          onCheckedChange={(notifications) => update({ notifications })}
        />
      </div>
    </SettingsCard>
    <SettingsCard className="gap-3 p-3 pt-2">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm text-foreground"><Volume2 size={20} className="text-muted-foreground" aria-hidden />Voice</span>
        <div className="flex min-w-0 items-center gap-1">
          {preferences.voice && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Preview voice"
              disabled={!canPreview}
              className="bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted active:text-foreground"
              onClick={preview}
            >
              <Play size={14} />
            </Button>
          )}
          <Select
            value={selectedVoiceKey}
            onValueChange={(key) => update({ voice: key === "off" ? "" : String(key) })}
            disabled={!canPreview}
          >
            <SelectTrigger size="sm" aria-label="Agent voice" className="w-auto min-w-0 max-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="w-60">
              <SelectItem value="off">Off</SelectItem>
              <SelectItem value="system">System voice</SelectItem>
              {choices.map((voice) => (
                <SelectItem key={voice.voiceURI} value={voice.voiceURI}>{voice.name}</SelectItem>
              ))}
              {preferences.voice && preferences.voice !== "system" && preferences.voice !== "alice" && !selectedVoice && (
                <SelectItem value={preferences.voice}>Saved voice</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Playback speed</span>
        <SegmentedControl
          aria-label="Playback speed"
          className="w-full"
          selectedKeys={[String(preferences.speed)]}
          onSelectionChange={(keys) => {
            const key = Array.from(keys)[0];
            if (key !== undefined) update({ speed: Number(key) });
          }}
        >
          {AGENT_SPEECH_RATES.map((speed) => (
            <SegmentedControlItem key={speed} id={String(speed)} className="min-w-0 flex-1 px-1">
              {speed}×
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
    </SettingsCard>
  </div>);
}
