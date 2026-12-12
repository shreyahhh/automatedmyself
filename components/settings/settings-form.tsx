"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";
import type { AppSettings } from "@/lib/settings";

export function SettingsForm({ initial }: { initial: AppSettings }) {
  const [settings, setSettings] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function update(partial: Partial<AppSettings>) {
    const next = { ...settings, ...partial };
    setSettings(next);
    startTransition(async () => {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Data mode</CardTitle>
          <CardDescription>
            Mock mode uses fixtures everywhere (jobs, GitHub, email, calendar) and never calls the network.
            Turn it off once you&apos;ve added real credentials to <code>.env</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Switch
            id="mockMode"
            checked={settings.mockMode}
            onCheckedChange={(checked) => update({ mockMode: checked })}
          />
          <Label htmlFor="mockMode">{settings.mockMode ? "Mock mode (on)" : "Live mode (on)"}</Label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>LLM provider</CardTitle>
          <CardDescription>
            Used for cover letters, screening answers, cold emails and posts. Ignored while mock mode is on.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 max-w-xs">
          <Label htmlFor="settings-llm-provider" className="sr-only">
            LLM provider
          </Label>
          <Select
            id="settings-llm-provider"
            value={settings.llmProvider}
            onChange={(e) => update({ llmProvider: e.target.value as AppSettings["llmProvider"] })}
          >
            <option value="mock">Mock (canned text)</option>
            <option value="ollama">Ollama (local, free)</option>
            <option value="copy-prompt">Copy-prompt (paste into claude.ai etc.)</option>
          </Select>
          {settings.llmProvider === "ollama" && (
            <p className="text-xs text-muted-foreground">
              Model: <code>{settings.ollamaModel}</code> (set <code>OLLAMA_MODEL</code> in <code>.env</code> to change it). See SETUP.md to install Ollama.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default tone</CardTitle>
          <CardDescription>Default tone for newly generated content. Each item can still be regenerated with a different tone.</CardDescription>
        </CardHeader>
        <CardContent className="max-w-xs">
          <Label htmlFor="settings-default-tone" className="sr-only">
            Default tone
          </Label>
          <Select
            id="settings-default-tone"
            value={settings.tone}
            onChange={(e) => update({ tone: e.target.value as AppSettings["tone"] })}
          >
            <option value="concise">Concise</option>
            <option value="warm">Warm</option>
            <option value="formal">Formal</option>
          </Select>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {isPending ? "Saving…" : saved ? "Saved." : ""}
      </p>
    </div>
  );
}
