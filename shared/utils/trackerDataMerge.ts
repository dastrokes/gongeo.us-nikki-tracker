export const mergePullData = (
  existingData: Record<number, PullRecord[]>,
  newData: Record<number, PullRecord[]>
): Record<number, PullRecord[]> => {
  const mergedData: Record<number, PullRecord[]> = { ...existingData }

  Object.entries(newData).forEach(([bannerIdStr, newPulls]) => {
    const bannerId = Number(bannerIdStr)
    const existingPulls = mergedData[bannerId] ?? []

    if (existingPulls.length === 0) {
      mergedData[bannerId] = [...newPulls]
      return
    }

    const existingNewest = existingPulls[0]![0]
    const existingOldest = existingPulls.at(-1)![0]
    const existingTimestamps = new Set(existingPulls.map(([ts]) => ts))
    const toPrepend: PullRecord[] = []
    const toAppend: PullRecord[] = []

    for (const [timestamp, itemId] of newPulls) {
      if (existingTimestamps.has(timestamp)) continue

      if (timestamp > existingNewest) {
        toPrepend.push([timestamp, itemId])
      } else if (timestamp < existingOldest) {
        toAppend.push([timestamp, itemId])
      }
    }

    mergedData[bannerId] = [...toPrepend, ...existingPulls, ...toAppend]
  })

  return mergedData
}

// Combine pulls from a backup of the same history. Unlike mergePullData, which
// extends the history with a fresh game import, this also fills gaps inside the
// existing date range. Both sides are newest first; pulls made together share a
// timestamp and keep their order.
export const combinePullData = (
  existingData: Record<number, PullRecord[]>,
  backupData: Record<number, PullRecord[]>
): Record<number, PullRecord[]> => {
  const combined: Record<number, PullRecord[]> = { ...existingData }

  Object.entries(backupData).forEach(([key, backupPulls]) => {
    const bannerId = Number(key)
    const existingPulls = existingData[bannerId] ?? []
    const existingTimestamps = new Set(existingPulls.map(([time]) => time))
    const additions = backupPulls.filter(
      ([time]) => !existingTimestamps.has(time)
    )
    combined[bannerId] = [...existingPulls, ...additions].sort(
      ([left], [right]) => (left === right ? 0 : left > right ? -1 : 1)
    )
  })

  return combined
}

export const mergeEditData = (
  existingEdits: Record<number, EditRecord[]>,
  newEdits: Record<number, EditRecord[]>
): Record<number, EditRecord[]> => {
  const mergedEdits: Record<number, EditRecord[]> = { ...existingEdits }

  Object.entries(newEdits).forEach(([bannerIdStr, newEditRecords]) => {
    const bannerId = Number(bannerIdStr)
    const existingRecords = mergedEdits[bannerId] ?? []
    const existingItemIds = new Set(existingRecords.map(([, itemId]) => itemId))

    mergedEdits[bannerId] = [
      ...existingRecords,
      ...newEditRecords.filter(([, itemId]) => !existingItemIds.has(itemId)),
    ]
  })

  return mergedEdits
}

// Evolution only goes up, so each outfit keeps its highest level.
export const mergeEvoData = (
  localRecords: Record<number, EvoRecord[]>,
  remoteRecords: Record<number, EvoRecord[]>
): Record<number, EvoRecord[]> => {
  const merged: Record<number, EvoRecord[]> = { ...localRecords }

  Object.entries(remoteRecords).forEach(([key, remoteRows]) => {
    const bannerId = Number(key)
    const levels = new Map(merged[bannerId] ?? [])
    remoteRows.forEach(([outfitId, level]) => {
      levels.set(outfitId, Math.max(levels.get(outfitId) ?? 0, level))
    })
    merged[bannerId] = [...levels]
  })

  return merged
}

// Rows for the same pull can differ in detail: imports before 3.0 lack the Star
// Crown counter. Match them by pull number and result, and keep the fuller row.
export const mergePearpalData = (
  localRecords: Record<number, PearpalTrackerItem[]>,
  remoteRecords: Record<number, PearpalTrackerItem[]>
): Record<number, PearpalTrackerItem[]> => {
  const merged: Record<number, PearpalTrackerItem[]> = { ...localRecords }

  Object.entries(remoteRecords).forEach(([key, remoteRows]) => {
    const bannerId = Number(key)
    const rows = new Map<string, PearpalTrackerItem>()
    for (const row of [...(merged[bannerId] ?? []), ...remoteRows]) {
      const rowKey = `${row.pool_cnt}|${row.result}`
      const existing = rows.get(rowKey)
      if (!existing || Object.keys(row).length > Object.keys(existing).length) {
        rows.set(rowKey, row)
      }
    }
    merged[bannerId] = [...rows.values()]
  })

  return merged
}

// Box rewards only accumulate, so both sides are combined. Each box slot holds
// one piece, and a piece comes from a box at most once per set, so a row is
// dropped when its slot or its piece and set is already taken (local rows
// first). Pearpal rows list every box of a banner, so once either side has
// them the banner's manual rows are dropped.
export const mergeStarCrownBoxData = (
  localRecords: Record<number, StarCrownBoxReward[]> | undefined,
  remoteRecords: Record<number, StarCrownBoxReward[]> | undefined
): Record<number, StarCrownBoxReward[]> => {
  const merged: Record<number, StarCrownBoxReward[]> = {}
  const bannerIds = new Set([
    ...Object.keys(localRecords ?? {}),
    ...Object.keys(remoteRecords ?? {}),
  ])

  bannerIds.forEach((key) => {
    const bannerId = Number(key)
    const rows = [
      ...(localRecords?.[bannerId] ?? []),
      ...(remoteRecords?.[bannerId] ?? []),
    ].filter(isStarCrownBoxReward)
    const hasPearpalRows = rows.some((row) => row.source === 'pearpal')
    const kept: StarCrownBoxReward[] = []
    const takenSlots = new Set<number>()
    const takenPieceSets = new Set<string>()

    rows.forEach((row) => {
      if (hasPearpalRows && row.source !== 'pearpal') return
      const slot = getValidStarCrownBoxIndex(row)
      const pieceSet = `${row.itemId}|${row.round}`
      if (takenPieceSets.has(pieceSet)) return
      if (slot !== null && takenSlots.has(slot)) return
      if (slot !== null) takenSlots.add(slot)
      takenPieceSets.add(pieceSet)
      kept.push(row)
    })

    if (kept.length > 0) merged[bannerId] = kept
  })

  return merged
}
