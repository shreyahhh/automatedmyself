"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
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

const SECTION_LABEL: Record<"profile" | "preferences" | "stories" | "resume", string> = {
  profile: "Profile",
  preferences: "Job preferences",
  stories: "Stories",
  resume: "Resume",
};

export function ProfileEditor({ profile, preferences, stories, resume, isSample }: Props) {
  const { toast } = useToast();
  const [p, setP] = useState(profile);
  const [prefs, setPrefs] = useState(preferences);
  const [storiesText, setStoriesText] = useState(stories);
  const [resumeText, setResumeText] = useState(resume);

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
    toast(`${SECTION_LABEL[section]} saved`);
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
                  <Label htmlFor={`profile-${key}`}>{label}</Label>
                  <Input
                    id={`profile-${key}`}
                    value={(p[key] as string) ?? ""}
                    onChange={(e) => setP({ ...p, [key]: e.target.value })}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <Label htmlFor="profile-years-of-experience">Years of experience</Label>
                <Input
                  id="profile-years-of-experience"
                  type="number"
                  value={p.years_of_experience ?? 0}
                  onChange={(e) => setP({ ...p, years_of_experience: Number(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="profile-notice-period">Notice period (days)</Label>
                <Input
                  id="profile-notice-period"
                  type="number"
                  value={p.notice_period_days ?? 0}
                  onChange={(e) => setP({ ...p, notice_period_days: Number(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="profile-current-ctc">Current CTC (LPA, optional)</Label>
                <Input
                  id="profile-current-ctc"
                  type="number"
                  value={p.current_ctc_lpa ?? ""}
                  onChange={(e) => setP({ ...p, current_ctc_lpa: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="profile-expected-ctc">Expected CTC (LPA, optional)</Label>
                <Input
                  id="profile-expected-ctc"
                  type="number"
                  value={p.expected_ctc_lpa ?? ""}
                  onChange={(e) => setP({ ...p, expected_ctc_lpa: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label htmlFor="profile-relocate-cities">Cities willing to relocate to (comma separated)</Label>
                <Input
                  id="profile-relocate-cities"
                  value={csv(p.relocate_cities)}
                  onChange={(e) => setP({ ...p, relocate_cities: parseCsv(e.target.value) })}
                />
              </div>
              <div className="col-span-2 pt-2">
                <Button onClick={() => save("profile")}>Save profile</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardContent className="grid grid-cols-2 gap-3 pt-4">
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-posted-within">Posted within (hours)</Label>
                <Input
                  id="prefs-posted-within"
                  type="number"
                  value={prefs.posted_within_hours}
                  onChange={(e) => setPrefs({ ...prefs, posted_within_hours: Number(e.target.value) })}
                />
              </div>
              <div />
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-roles">Roles (comma separated)</Label>
                <Input
                  id="prefs-roles"
                  value={csv(prefs.roles)}
                  onChange={(e) => setPrefs({ ...prefs, roles: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-exclude-keywords">Exclude keywords (comma separated)</Label>
                <Input
                  id="prefs-exclude-keywords"
                  value={csv(prefs.exclude_keywords)}
                  onChange={(e) => setPrefs({ ...prefs, exclude_keywords: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-min-experience">Min experience (years)</Label>
                <Input
                  id="prefs-min-experience"
                  type="number"
                  value={prefs.experience_years.min}
                  onChange={(e) =>
                    setPrefs({ ...prefs, experience_years: { ...prefs.experience_years, min: Number(e.target.value) } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-max-experience">Max experience (years)</Label>
                <Input
                  id="prefs-max-experience"
                  type="number"
                  value={prefs.experience_years.max}
                  onChange={(e) =>
                    setPrefs({ ...prefs, experience_years: { ...prefs.experience_years, max: Number(e.target.value) } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-locations">Locations (comma separated)</Label>
                <Input
                  id="prefs-locations"
                  value={csv(prefs.locations)}
                  onChange={(e) => setPrefs({ ...prefs, locations: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-work-modes">Work modes (comma separated)</Label>
                <Input
                  id="prefs-work-modes"
                  value={csv(prefs.work_modes)}
                  onChange={(e) => setPrefs({ ...prefs, work_modes: parseCsv(e.target.value) })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-min-salary">Min salary (INR LPA, optional)</Label>
                <Input
                  id="prefs-min-salary"
                  type="number"
                  value={prefs.salary_lpa.min ?? ""}
                  onChange={(e) =>
                    setPrefs({ ...prefs, salary_lpa: { ...prefs.salary_lpa, min: e.target.value ? Number(e.target.value) : null } })
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="prefs-max-salary">Max salary (INR LPA, optional)</Label>
                <Input
                  id="prefs-max-salary"
                  type="number"
                  value={prefs.salary_lpa.max ?? ""}
                  onChange={(e) =>
                    setPrefs({ ...prefs, salary_lpa: { ...prefs.salary_lpa, max: e.target.value ? Number(e.target.value) : null } })
                  }
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label htmlFor="prefs-blocked-companies">Blocked companies (comma separated)</Label>
                <Input
                  id="prefs-blocked-companies"
                  value={csv(prefs.companies_block)}
                  onChange={(e) => setPrefs({ ...prefs, companies_block: parseCsv(e.target.value) })}
                />
              </div>
              <div className="col-span-2 pt-2">
                <Button onClick={() => save("preferences")}>Save preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stories">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-4">
              <Label htmlFor="profile-stories" className="sr-only">
                Stories
              </Label>
              <Textarea id="profile-stories" rows={20} value={storiesText} onChange={(e) => setStoriesText(e.target.value)} />
              <div>
                <Button onClick={() => save("stories")}>Save stories</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resume">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-4">
              <p className="text-xs text-muted-foreground" id="resume-md-hint">
                Editing the Markdown resume here. To use a PDF instead, drop a <code>resume.pdf</code> into{" "}
                <code>data/profile/</code> — it takes priority and is parsed automatically.
              </p>
              <Label htmlFor="profile-resume" className="sr-only">
                Resume (Markdown)
              </Label>
              <Textarea
                id="profile-resume"
                aria-describedby="resume-md-hint"
                rows={24}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
              />
              <div>
                <Button onClick={() => save("resume")}>Save resume</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
