/**
 * Supabase Client — Mobile app
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://gsabzcwgpaalebwnbqnr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdzYWJ6Y3dncGFhbGVid25icW5yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg4ODA5OTMsImV4cCI6MjA4NDQ1Njk5M30.HcbtexbpoY9Gqu10-wUX71TuIuHZrAOnFQb7dIW3onE";

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
);

