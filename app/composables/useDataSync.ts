import { gzipSync, gunzipSync, strFromU8 } from 'fflate'
import type { ProfileSyncData } from '~/utils/profileData'

type SyncData = ProfileSyncData

export type SyncFailureReason = 'auth' | 'empty' | 'missing' | 'error'

// Slot -> last update time of its cloud backup file
export type RemoteBackups = Map<number, string>

export interface SyncResult {
  success: boolean
  reason?: SyncFailureReason
}

export const useDataSync = () => {
  const getSupabase = useSupabaseClient()
  const { user } = useAuth()
  const { loadData, loadWardrobe, loadBannerWishlist } = useIndexedDB()
  const { activeSlot, slots, setLastSync } = useProfileSlots()

  const BUCKET_NAME = 'gongeo.us'
  const SLOT_FILE_PATTERN = /^pull-data(?:-(\d+))?\.json\.gz$/

  // Generate file path for user's data
  const getUserDataPath = (userId: string, slot = activeSlot.value): string => {
    if (slot === 1) {
      return `${userId}/pull-data.json.gz`
    }
    return `${userId}/pull-data-${slot}.json.gz`
  }

  const buildProfileMeta = (slot: number): SyncData['profile'] => {
    const slotData = slots.value[slot - 1]
    if (!slotData?.exists) return undefined
    const label = slotData.label?.trim()
    if (!label) return undefined
    return { label }
  }

  // Compress data using gzip
  const compressData = (data: SyncData): Uint8Array => {
    const jsonString = JSON.stringify(data)
    return gzipSync(new TextEncoder().encode(jsonString))
  }

  // Decompress gzip data
  const decompressData = (compressedData: Uint8Array): SyncData => {
    const jsonString = strFromU8(gunzipSync(compressedData))
    return JSON.parse(jsonString)
  }

  // Read one profile's local data from IndexedDB in backup form
  const loadLocalSyncData = async (slot: number): Promise<SyncData> => {
    const rawData = await loadData(slot)
    const wardrobe = await loadWardrobe(slot)
    const bannerWishlist = await loadBannerWishlist(slot)
    return {
      pulls: rawData.pulls,
      edits: rawData.edits,
      evo: rawData.evo,
      pearpal: rawData.pearpal,
      starCrownBox: rawData.starCrownBox,
      wardrobe,
      ...(bannerWishlist ? { bannerWishlist } : {}),
      profile: buildProfileMeta(slot),
    }
  }

  // Write a backup file for one profile, replacing any existing cloud copy
  const uploadSyncData = async (
    slot: number,
    syncData: SyncData
  ): Promise<SyncResult> => {
    if (!user.value?.id) {
      return { success: false, reason: 'auth' }
    }
    if (!hasProfileSyncData(syncData)) {
      return { success: false, reason: 'empty' }
    }

    try {
      const filePath = getUserDataPath(user.value.id, slot)
      const supabase = await getSupabase()
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, compressData(syncData), {
          contentType: 'application/gzip',
          upsert: true, // Overwrite existing file
          cacheControl: '0',
        })

      if (uploadError) {
        return { success: false, reason: 'error' }
      }

      setLastSync(slot, new Date().toISOString())
      return { success: true }
    } catch {
      return { success: false, reason: 'error' }
    }
  }

  // Cloud backups by slot, mapped to each file's last update time. Null when
  // the cloud could not be reached, so callers never mistake a network error
  // for "no backup".
  const listRemoteBackups = async (): Promise<RemoteBackups | null> => {
    if (!user.value?.id) {
      return new Map()
    }

    try {
      const supabase = await getSupabase()
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .list(user.value.id, { limit: 10 })

      if (error || !data) {
        return null
      }

      const backups: RemoteBackups = new Map()
      for (const item of data) {
        const match = SLOT_FILE_PATTERN.exec(item.name)
        if (!match) continue
        const slot = match[1] ? Number(match[1]) : 1
        if (!Number.isFinite(slot)) continue
        if (slot < 1 || slot > MAX_PROFILES) continue
        backups.set(slot, item.updated_at ?? '')
      }
      return backups
    } catch {
      return null
    }
  }

  // Download data from Supabase Storage. Pass an existing listing to avoid
  // listing the bucket again for every profile.
  const downloadData = async (
    slotOverride?: number,
    knownBackups?: RemoteBackups
  ): Promise<SyncResult & { data?: SyncData }> => {
    if (!user.value?.id) {
      return { success: false, reason: 'auth' }
    }

    try {
      const slot = slotOverride ?? activeSlot.value
      const backups = knownBackups ?? (await listRemoteBackups())
      if (!backups) {
        return { success: false, reason: 'error' }
      }
      if (!backups.has(slot)) {
        return { success: false, reason: 'missing' }
      }

      // The object URL stays the same across uploads, so the browser can serve
      // an old cached copy. Tie the cache key to the file's last update.
      const supabase = await getSupabase()
      const { data } = await supabase.storage
        .from(BUCKET_NAME)
        .download(getUserDataPath(user.value.id, slot), {
          cacheNonce: backups.get(slot) || String(Date.now()),
        })

      if (!data) {
        return { success: false, reason: 'error' }
      }

      // Convert blob to array buffer and then to Uint8Array
      const arrayBuffer = await data.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)

      // Decompress the data
      const syncData = decompressData(uint8Array)

      return { success: true, data: syncData }
    } catch {
      return { success: false, reason: 'error' }
    }
  }

  // Clear cloud data (delete from Supabase Storage)
  const clearCloudData = async (
    slotOverride?: number
  ): Promise<{ success: boolean }> => {
    if (!user.value?.id) {
      return { success: false }
    }

    try {
      const slot = slotOverride ?? activeSlot.value
      const filePath = getUserDataPath(user.value.id, slot)
      const backups = await listRemoteBackups()
      if (!backups) {
        return { success: false }
      }

      // Treat missing remote files as already cleared.
      if (!backups.has(slot)) {
        return { success: true }
      }

      // Delete from Supabase Storage
      const supabase = await getSupabase()
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([filePath])
      if (error) {
        return { success: false }
      }

      return { success: true }
    } catch {
      return { success: false }
    }
  }

  return {
    loadLocalSyncData,
    uploadSyncData,
    downloadData,
    listRemoteBackups,
    clearCloudData,
  }
}
