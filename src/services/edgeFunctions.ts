import { requireSupabase } from '@/services/supabase';

/** Invoke a backend function and surface its JSON error message when available. */
export async function invokeEdgeFunction<T>(
  name: string,
  body: BodyInit | Record<string, unknown>,
): Promise<T> {
  const { data, error } = await requireSupabase().functions.invoke<T>(name, { body });

  if (error) {
    let message = error.message;
    const response = (error as { context?: Response }).context;
    if (response instanceof Response) {
      try {
        const payload = await response.clone().json() as { error?: string };
        if (payload.error) message = payload.error;
      } catch {
        // Retain the SDK error message when the response is empty or not JSON.
      }
    }
    throw new Error(message);
  }

  if (data == null) throw new Error(`${name} returned no response.`);
  return data;
}
