import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";

let client: SupabaseClient | null = null;

/**
 * Server-only client authenticated with the service role key — never import this
 * from a "use client" component. The bucket must be created PRIVATE in the
 * Supabase dashboard (see SETUP.md); this key bypasses RLS entirely, which is what
 * lets a single-user local app skip building real multi-user auth.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new Error("SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY are not set — see SETUP.md.");
  }
  if (!client) {
    client = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });
  }
  return client;
}
