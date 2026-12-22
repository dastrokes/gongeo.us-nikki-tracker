import type { SupabaseClient } from '@supabase/supabase-js'

let clientPromise: Promise<SupabaseClient> | null = null

/** Returns a getter for the voting client; see useSupabaseClient. */
export const useVoteSupabaseClient = () => {
  const { voteSupabaseUrl, voteSupabasePublishableKey } =
    useRuntimeConfig().public

  return () => {
    clientPromise ??= import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(voteSupabaseUrl, voteSupabasePublishableKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false,
          },
        })
      )
      .catch((error) => {
        clientPromise = null
        throw error
      })

    return clientPromise
  }
}
