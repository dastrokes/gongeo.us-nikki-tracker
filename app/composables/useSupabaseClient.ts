import type { SupabaseClient } from '@supabase/supabase-js'

let clientPromise: Promise<SupabaseClient> | null = null

/**
 * Returns a getter for the shared client. The library is large and nothing on
 * screen waits for it, so it loads on first use instead of with the page.
 */
export const useSupabaseClient = () => {
  const { supabaseUrl, supabasePublishableKey } = useRuntimeConfig().public

  return () => {
    clientPromise ??= import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(supabaseUrl, supabasePublishableKey)
      )
      .catch((error) => {
        // Let the next call try again after a failed download.
        clientPromise = null
        throw error
      })

    return clientPromise
  }
}
