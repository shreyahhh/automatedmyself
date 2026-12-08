"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Profile, JobPreferences } from "@/lib/profile";

interface Props {
  profile: Profile;
  preferences: JobPreferences;
  stories: string;
  resume: string;
  isSample: boolean;
}

function csv(list: string[] | undefined): string {
  return (list ?? []).join(", ");
}
function parseCsv(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProfileEditor({ profile, preferences, stories, resume, isSample }: Props) {
  const [p, setP] = useState(profile);
  const [prefs, setPrefs] = useState(preferences);
  const [storiesText, setStoriesText] = useState(stories);
  const [resumeText, setResumeText] = useState(resume);
  const [status, setStatus] = useState<Record<string, string>>({});

  async function save(section: "profile" | "preferences" | "stories" | "resume") {
    const body: Record<string, unknown> = {};
    if (section === "profile") body.profile = p;
    if (section === "preferences") body.preferences = prefs;
    if (section === "stories") body.stories = storiesText;
    if (section === "resume") body.resume = resumeText;
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setStatus((s) => ({ ...s, [section]: "Saved" }));
    setTimeout(() => setStatus((s) => ({ ...s, [section]: "" })), 1500);
  }

  return (
    <div className="flex flex-col gap-4">
      {isSample && (
        <Badge variant="warning" className="w-fit">
          Showing sample data from data/profile.example — save any tab to create your own data/profile/ files.
        </Badge>
      )}
      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Job preferences</TabsTrigger>
          <TabsTrigger value="stories">Stories</TabsTrigger>
          <TabsTrigger value="resume">Resume</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardContent className="grid grid-cols-2 gap-3 pt-4">
              {(
                [
                  ["name", "Name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["location", "Location"],
                  ["linkedin", "LinkedIn URL"],
                  ["github", "GitHub username"],
                  ["portfolio", "Portfolio URL"],
                  ["work_authorization", "Work authorization"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1">
                  <Label>{label}</Label>
                  <Input
                    value={(p[key] as string) ?? ""}
                    onChange={(e) => setP({ ...p, [key]: e.target.value })}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <Label>Years of experience</Label>
                <Input
                  type="number"
                  value={p.years_of_experience ?? 0}
                  onChange={(e) => setP({ ...p, years_of_experience: Number(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Notice period (days)</Label>
                <Input
                  type="number"
                  value={p.notice_period_days ?? 0}
                  onChange={(e) => setP({ ...p, notice_period_days: Number(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Current CTC (LPA, optional)</Label>
                <Input
                  type="number"
                  value={p.current_ctc_lpa ?? ""}
                  onChange={(e) => setP({ ...p, current_ctc_lpa: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Expected CTC (LPA, optional)</Label>
                <Input
                  type="number"
                  value={p.expected_ctc_lpa ?? ""}
                  onChange={(e) => setP({ ...p, expected_ctc_lpa: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label>Cities willing to relocate to (comma separated)</Label>
                <Input
                  value={csv(p.relocate_cities)}
                  onChange={(e) => setP({ ...p, relocate_cities: parseCsv(e.target.value) })}
                />
              </div>
              <div className="col-span-2 flex items-center gap-3 pt-2">
                <Button onClick={() => save("profile")}>Save profile</Button>
                <span className="text-xs text-muted-foreground">{status.profile}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardContent className="grid grid-cols-2 gap-3 pt-4">
              <div className="flex flex-col gap-1">
                <Label>Posted within (hours)</Label>
                <Input
                  type="number"
                  value={prefs.posted_within_hours}
                  onChange={(e) => setPrefs({ ...prefs, posted_within_hours: Number(e.target.value) })}
                />
              </div>
              <div />
              <div className="flex flex-col gap-1">
                <Label>Roles (comma separated)</Label>
                <Input value={csv(prefs.roles)} onChange={(e) => setPrefs({ ...prefs, roles: parseCsv(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Exclude keywords (comma separated)</Label>
                <Input
                  value={csv(prefs.exclude_keywords)}
                  onChange={(e) => setPrefs({ ...prefs, exclude_keywords: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Min experience (years)</Label>
                <Input
                  type="number"
                  value={prefs.experience_years.min}
                  onChange={(e) =>
                    setPrefs({ ...prefs, experience_years: { ...prefs.experience_years, min: Number(e.target.value) } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Max experience (years)</Label>
                <Input
                  type="number"
                  value={prefs.experience_years.max}
                  onChange={(e) =>
                    setPrefs({ ...prefs, experience_years: { ...prefs.experience_years, max: Number(e.target.value) } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Locations (comma separated)</Label>
                <Input
                  value={csv(prefs.locations)}
                  onChange={(e) => setPrefs({ ...prefs, locations: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Work modes (comma separated)</Label>
                <Input
                  value={csv(prefs.work_modes)}
                  onChange={(e) => setPrefs({ ...prefs, work_modes: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Min salary (INR LPA, optional)</Label>
                <Input
                  type="number"
                  value={prefs.salary_lpa.min ?? ""}
                  onChange={(e) =>
                    setPrefs({ ...prefs, salary_lpa: { ...prefs.salary_lpa, min: e.target.value ? Number(e.target.value) : null } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Max salary (INR LPA, optional)</Label>
                <Input
                  type="number"
                  value={prefs.salary_lpa.max ?? ""}
                  onChange={(e) =>
                    setPrefs({ ...prefs, salary_lpa: { ...prefs.salary_lpa, max: e.target.value ? Number(e.target.value) : null } })
                  }
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label>Blocked companies (comma separated)</Label>
                <Input
                  value={csv(prefs.companies_block)}
                  onChange={(e) => setPrefs({ ...prefs, companies_block: parseCsv(e.target.value) })}
                />
              </div>
              <div className="col-span-2 flex items-center gap-3 pt-2">
                <Button onClick={() => save("preferences")}>Save preferences</Button>
                <span className="text-xs text-muted-foreground">{status.preferences}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stories">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-4">
              <Textarea rows={20} value={storiesText} onChange={(e) => setStoriesText(e.target.value)} />
              <div className="flex items-center gap-3">
                <Button onClick={() => save("stories")}>Save stories</Button>
                <span className="text-xs text-muted-foreground">{status.stories}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resume">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-4">
              <p className="text-xs text-muted-foreground">
                Editing the Markdown resume here. To use a PDF instead, drop a <code>resume.pdf</code> into{" "}
                <code>data/profile/</code> — it takes priority and is parsed automatically.
              </p>
              <Textarea rows={24} value={resumeText} onChange={(e) => setResumeText(e.target.value)} />
              <div className="flex items-center gap-3">
                <Button onClick={() => save("resume")}>Save resume</Button>
                <span className="text-xs text-muted-foreground">{status.resume}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
