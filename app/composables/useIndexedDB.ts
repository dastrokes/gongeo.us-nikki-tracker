import type { ProfileSyncData } from '~/utils/profileData'

const DB_NAME = 'gongeousDB'
const DB_VERSION = 7
const PULLS_STORE = 'pullsByBanner'
const EDITS_STORE = 'editsByBanner'
const EVO_STORE = 'evoByBanner'
const PEARPAL_STORE = 'pearpalByBanner'
const STAR_CROWN_BOX_STORE = 'starCrownBoxByBanner'
const WARDROBE_STORE = 'wardrobeByProfile'
const WISHLIST_STORE = 'bannerWishlistByProfile'

const { runWithRecovery } = createIndexedDBConnection({
  dbName: DB_NAME,
  dbVersion: DB_VERSION,
  connectionLabel: 'Tracker',
  healthCheckStoreNames: [
    PULLS_STORE,
    EDITS_STORE,
    EVO_STORE,
    PEARPAL_STORE,
    STAR_CROWN_BOX_STORE,
    WARDROBE_STORE,
    WISHLIST_STORE,
  ],
  retryIntervalMs: 1000,
  maxRetries: 3,
  openDBCallbacks: {
    upgrade(db) {
      if (!db.objectStoreNames.contains(PULLS_STORE)) {
        db.createObjectStore(PULLS_STORE)
      }

      if (!db.objectStoreNames.contains(EDITS_STORE)) {
        db.createObjectStore(EDITS_STORE)
      }

      if (!db.objectStoreNames.contains(EVO_STORE)) {
        db.createObjectStore(EVO_STORE)
      }

      if (!db.objectStoreNames.contains(PEARPAL_STORE)) {
        db.createObjectStore(PEARPAL_STORE)
      }

      if (!db.objectStoreNames.contains(STAR_CROWN_BOX_STORE)) {
        db.createObjectStore(STAR_CROWN_BOX_STORE)
      }

      if (!db.objectStoreNames.contains(WARDROBE_STORE)) {
        db.createObjectStore(WARDROBE_STORE)
      }

      if (!db.objectStoreNames.contains(WISHLIST_STORE)) {
        db.createObjectStore(WISHLIST_STORE)
      }
    },
  },
})
const runQueuedIndexedDBOperation = createIndexedDBOperationQueue()

export function useIndexedDB() {
  const pullsData = ref<Record<number, PullRecord[]>>({})
  const editsData = ref<Record<number, EditRecord[]>>({})
  const evoData = ref<Record<number, EvoRecord[]>>({})
  const isSaving = ref(false)
  const { activeSlot } = useProfileSlots()

  const resolveSlot = (slotOverride?: number) =>
    slotOverride ?? activeSlot.value ?? 1

  const resolveSlotKey = (storeName: string, slot: number): string => {
    if (slot === 1) return storeName
    return `${storeName}_${slot}`
  }

  const checkActiveSlot = (slot: number): boolean => slot === activeSlot.value

  const saveData = async (
    pullsByBanner: Record<number, PullRecord[]>,
    editsByBanner: Record<number, EditRecord[]>,
    evoByBanner: Record<number, EvoRecord[]> = {},
    slotOverride?: number
  ) => {
    const slot = resolveSlot(slotOverride)
    const isActiveSlot = checkActiveSlot(slot)

    // Update reactive state immediately for active slot saves only
    if (isActiveSlot) {
      pullsData.value = pullsByBanner
      editsData.value = editsByBanner
      evoData.value = evoByBanner
      isSaving.value = true
    }

    try {
      await runQueuedIndexedDBOperation(async () => {
        const pullsKey = resolveSlotKey(PULLS_STORE, slot)
        const editsKey = resolveSlotKey(EDITS_STORE, slot)
        const evoKey = resolveSlotKey(EVO_STORE, slot)
        await runWithRecovery('saveData', async (db) => {
          const existingData = await db.get(PULLS_STORE, pullsKey)
          const cleanPullData = JSON.parse(JSON.stringify(pullsByBanner))
          const mergedData = existingData
            ? { ...existingData, ...cleanPullData }
            : cleanPullData

          await db.put(PULLS_STORE, mergedData, pullsKey)
          await db.put(EDITS_STORE, editsByBanner, editsKey)
          await db.put(EVO_STORE, evoByBanner, evoKey)
        })
      })
    } catch (error) {
      console.error('Failed to save data:', error)
      throw error
    } finally {
      if (isActiveSlot) {
        isSaving.value = false
      }
    }
  }

  const loadData = async (
    slotOverride?: number
  ): Promise<{
    pulls: Record<number, PullRecord[]>
    edits: Record<number, EditRecord[]>
    evo: Record<number, EvoRecord[]>
    pearpal: Record<number, PearpalTrackerItem[]>
    starCrownBox: Record<number, StarCrownBoxReward[]>
  }> => {
    try {
      const slot = resolveSlot(slotOverride)
      const pullsKey = resolveSlotKey(PULLS_STORE, slot)
      const editsKey = resolveSlotKey(EDITS_STORE, slot)
      const evoKey = resolveSlotKey(EVO_STORE, slot)
      const pearpalKey = resolveSlotKey(PEARPAL_STORE, slot)
      const starCrownBoxKey = resolveSlotKey(STAR_CROWN_BOX_STORE, slot)

      const {
        pullsResult,
        editsResult,
        evoResult,
        pearpalResult,
        starCrownBoxResult,
      } = await runQueuedIndexedDBOperation(() =>
        runWithRecovery('loadData', async (db) => {
          const pullsResult = await db.get(PULLS_STORE, pullsKey)
          const editsResult = await db.get(EDITS_STORE, editsKey)
          const evoResult = await db.get(EVO_STORE, evoKey)
          const pearpalResult = await db.get(PEARPAL_STORE, pearpalKey)
          const starCrownBoxResult = await db.get(
            STAR_CROWN_BOX_STORE,
            starCrownBoxKey
          )
          return {
            pullsResult,
            editsResult,
            evoResult,
            pearpalResult,
            starCrownBoxResult,
          }
        })
      )

      if (checkActiveSlot(slot)) {
        pullsData.value = pullsResult
        editsData.value = editsResult
        evoData.value = evoResult
      }

      return {
        pulls: pullsResult || {},
        edits: editsResult || {},
        evo: evoResult || {},
        pearpal: pearpalResult || {},
        starCrownBox: starCrownBoxResult || {},
      }
    } catch (error) {
      console.error('Failed to load data:', error)
      throw error
    }
  }

  const savePearpalData = async (
    data: Record<number, PearpalTrackerItem[]>,
    slotOverride?: number
  ) => {
    try {
      // Test JSON serialization first
      try {
        const jsonString = JSON.stringify(data)
        const cleanData = JSON.parse(jsonString)

        const slot = resolveSlot(slotOverride)
        const pearpalKey = resolveSlotKey(PEARPAL_STORE, slot)
        await runQueuedIndexedDBOperation(() =>
          runWithRecovery('savePearpalData', async (db) => {
            const existingData = await db.get(PEARPAL_STORE, pearpalKey)
            const mergedData = existingData
              ? { ...existingData, ...cleanData }
              : cleanData

            await db.put(PEARPAL_STORE, mergedData, pearpalKey)
          })
        )
      } catch (jsonError) {
        console.error('JSON serialization failed:', jsonError)
        throw jsonError
      }
    } catch (error) {
      console.error('Failed to save raw pearpal tracker data:', error)
      throw error
    }
  }

  // Star Crown box rewards (Pearpal import or manual). Each banner in `data`
  // replaces that banner's stored rewards; an empty list removes the banner.
  const saveStarCrownBoxData = async (
    data: Record<number, StarCrownBoxReward[]>,
    slotOverride?: number
  ) => {
    try {
      const cleanData = JSON.parse(JSON.stringify(data))
      const slot = resolveSlot(slotOverride)
      const starCrownBoxKey = resolveSlotKey(STAR_CROWN_BOX_STORE, slot)
      await runQueuedIndexedDBOperation(() =>
        runWithRecovery('saveStarCrownBoxData', async (db) => {
          const existingData = await db.get(
            STAR_CROWN_BOX_STORE,
            starCrownBoxKey
          )
          const mergedData = Object.fromEntries(
            Object.entries({ ...(existingData ?? {}), ...cleanData }).filter(
              ([, rewards]) => Array.isArray(rewards) && rewards.length > 0
            )
          )
          await db.put(STAR_CROWN_BOX_STORE, mergedData, starCrownBoxKey)
        })
      )
    } catch (error) {
      console.error('Failed to save Star Crown box reward data:', error)
      throw error
    }
  }

  // Writes a whole profile in one transaction, so a failed restore changes
  // nothing. Reload the active profile's state afterwards.
  const replaceSlotData = async (data: ProfileSyncData, slot: number) => {
    const clean = JSON.parse(JSON.stringify(data)) as ProfileSyncData
    const records: [string, unknown][] = [
      [PULLS_STORE, clean.pulls],
      [EDITS_STORE, clean.edits],
      [EVO_STORE, clean.evo],
      [PEARPAL_STORE, clean.pearpal],
      [STAR_CROWN_BOX_STORE, clean.starCrownBox ?? {}],
      [WARDROBE_STORE, normalizeWardrobeData(clean.wardrobe)],
      [
        WISHLIST_STORE,
        clean.bannerWishlist && normalizeBannerWishlist(clean.bannerWishlist),
      ],
    ]

    await runQueuedIndexedDBOperation(() =>
      runWithRecovery('replaceSlotData', async (db) => {
        const tx = db.transaction(
          records.map(([storeName]) => storeName),
          'readwrite'
        )
        await Promise.all([
          ...records.map(([storeName, value]) => {
            const store = tx.objectStore(storeName)
            const key = resolveSlotKey(storeName, slot)
            return value === undefined
              ? store.delete(key)
              : store.put(value, key)
          }),
          tx.done,
        ])
      })
    )
  }

  const clearSlotData = async (slot: number) => {
    try {
      const pullsKey = resolveSlotKey(PULLS_STORE, slot)
      const editsKey = resolveSlotKey(EDITS_STORE, slot)
      const evoKey = resolveSlotKey(EVO_STORE, slot)
      const pearpalKey = resolveSlotKey(PEARPAL_STORE, slot)
      const starCrownBoxKey = resolveSlotKey(STAR_CROWN_BOX_STORE, slot)
      const wardrobeKey = resolveSlotKey(WARDROBE_STORE, slot)
      const wishlistKey = resolveSlotKey(WISHLIST_STORE, slot)

      await runQueuedIndexedDBOperation(() =>
        runWithRecovery('clearSlotData', async (db) => {
          await db.delete(PULLS_STORE, pullsKey)
          await db.delete(EDITS_STORE, editsKey)
          await db.delete(EVO_STORE, evoKey)
          await db.delete(PEARPAL_STORE, pearpalKey)
          await db.delete(STAR_CROWN_BOX_STORE, starCrownBoxKey)
          await db.delete(WARDROBE_STORE, wardrobeKey)
          await db.delete(WISHLIST_STORE, wishlistKey)
        })
      )

      if (slot === activeSlot.value) {
        pullsData.value = {}
        editsData.value = {}
        evoData.value = {}
        await useWardrobe().init({ force: true })
        await useBannerWishlist().init({ force: true })
      }
    } catch (error) {
      console.error('Failed to clear slot data:', error)
      throw error
    }
  }

  const loadWardrobe = async (slotOverride?: number): Promise<WardrobeData> => {
    try {
      const slot = resolveSlot(slotOverride)
      const wardrobeKey = resolveSlotKey(WARDROBE_STORE, slot)

      const result = await runQueuedIndexedDBOperation(() =>
        runWithRecovery('loadWardrobe', async (db) => {
          return db.get(WARDROBE_STORE, wardrobeKey)
        })
      )

      return normalizeWardrobeData(result)
    } catch (error) {
      console.error('Failed to load wardrobe data:', error)
      throw error
    }
  }

  const saveWardrobe = async (data: WardrobeData, slotOverride?: number) => {
    try {
      const slot = resolveSlot(slotOverride)
      const wardrobeKey = resolveSlotKey(WARDROBE_STORE, slot)
      const cleanData = normalizeWardrobeData(data)

      await runQueuedIndexedDBOperation(() =>
        runWithRecovery('saveWardrobe', async (db) => {
          await db.put(WARDROBE_STORE, cleanData, wardrobeKey)
        })
      )
    } catch (error) {
      console.error('Failed to save wardrobe data:', error)
      throw error
    }
  }

  const loadBannerWishlist = async (
    slotOverride?: number
  ): Promise<BannerWishlistData | null> => {
    try {
      const slot = resolveSlot(slotOverride)
      const wishlistKey = resolveSlotKey(WISHLIST_STORE, slot)

      const result = await runQueuedIndexedDBOperation(() =>
        runWithRecovery('loadBannerWishlist', async (db) => {
          return db.get(WISHLIST_STORE, wishlistKey)
        })
      )

      return result === undefined ? null : normalizeBannerWishlist(result)
    } catch (error) {
      console.error('Failed to load banner wish list data:', error)
      throw error
    }
  }

  const saveBannerWishlist = async (
    data: BannerWishlistData,
    slotOverride?: number
  ) => {
    try {
      const slot = resolveSlot(slotOverride)
      const wishlistKey = resolveSlotKey(WISHLIST_STORE, slot)
      const cleanData = normalizeBannerWishlist(data)

      await runQueuedIndexedDBOperation(() =>
        runWithRecovery('saveBannerWishlist', async (db) => {
          await db.put(WISHLIST_STORE, cleanData, wishlistKey)
        })
      )
    } catch (error) {
      console.error('Failed to save banner wish list data:', error)
      throw error
    }
  }

  return {
    pullsData,
    editsData,
    evoData,
    isSaving,
    saveData,
    loadData,
    clearSlotData,
    replaceSlotData,
    mergePullData,
    savePearpalData,
    saveStarCrownBoxData,
    loadWardrobe,
    saveWardrobe,
    loadBannerWishlist,
    saveBannerWishlist,
  }
}
