import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY");
}

/** Remove leftover Supabase Auth sessions — they override the anon key and cause "JWT expired" 401s */
export const clearStaleSupabaseAuth = (): void => {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("sb-") && key.includes("auth")) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    /* ignore storage errors */
  }
};

clearStaleSupabaseAuth();

/**
 * This app uses custom login (admission ID + RPC), not Supabase Auth.
 * Do not persist Supabase Auth sessions or requests will send expired user JWTs.
 */
export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

const isJwtError = (message: string) =>
  message.toLowerCase().includes("jwt") || message.toLowerCase().includes("expired");

/** Call RPC with anon key; retry once after clearing stale Supabase Auth tokens */
export const supabaseRpc = async <T>(
  fn: string,
  args?: Record<string, unknown>,
): Promise<{ data: T | null; error: { message: string } | null }> => {
  let result = await supabase.rpc(fn, args);
  if (result.error && isJwtError(result.error.message)) {
    clearStaleSupabaseAuth();
    result = await supabase.rpc(fn, args);
  }
  return { data: result.data as T | null, error: result.error };
};
