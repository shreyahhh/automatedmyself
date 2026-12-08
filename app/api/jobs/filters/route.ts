import { NextResponse } from "next/server";
import { getActiveFilters, updateActiveFilters, resetActiveFiltersToDefaults } from "@/lib/jobs/activeFilters";

export async function GET() {
  const filters = await getActiveFilters();
  return NextResponse.json({ filters });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (body.reset) {
    const filters = await resetActiveFiltersToDefaults();
    return NextResponse.json({ filters });
  }
  const filters = await updateActiveFilters(body);
  return NextResponse.json({ filters });
}
