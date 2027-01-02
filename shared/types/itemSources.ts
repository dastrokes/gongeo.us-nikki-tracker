import type { Nuan5PinCategory } from '../utils/nuan5Map'
import type { ItemSketchChestLocation } from './itemSketches'

/** [currency item ID, amount] */
export type ItemSourceCost = [number, number]

/** How the game grants an item, generated from its config tables. */
export type ItemSourceDetail =
  | {
      k: 'mall'
      cost: ItemSourceCost[]
      /** A follow-up offer, such as an evolution sold after its base outfit. */
      after?: true
      /** A discount offered next to the regular price. */
      sale?: true
    }
  | { k: 'topup'; id: number; pts: number }
  | {
      k: 'pack'
      t: 'chain' | 'combo' | 'minibp' | 'drawbuy' | 'coinbank' | 'blindbox'
    }
  | { k: 'battlepass' }
  /** Treasured Journey, the lifetime top-up track: level and its points. */
  | { k: 'journey'; lv: number; pts: number }
  | { k: 'quest'; qt: number | null; id: string }
  | { k: 'styling'; id: number }
  | { k: 'reputation'; id: number; lv: number }
  | { k: 'building'; id: number; lv?: number; gift?: number }
  | { k: 'tailoring'; lv: number }
  | { k: 'babytitan'; lv: number }
  | { k: 'glowup'; base: number }
  | { k: 'gift' }
  | { k: 'evolution'; outfit: number }
  | { k: 'fishing' | 'taxi' | 'dice' | 'anomaly' | 'crystal' }
  // A monster's first defeat, or a camp boss's chest with the type of the
  // quest the boss is fought in.
  | { k: 'monster'; id: number; qt?: number }

export interface ItemSourceLocation extends ItemSketchChestLocation {
  /** The nuan5.pro pin to open; missing where it has none at this spot. */
  pin?: Nuan5PinCategory
}

/** Source details of catalog items and makeups, keyed by item ID. */
export interface ItemSourceCatalog {
  schemaVersion: 1
  items: Record<string, ItemSourceDetail[]>
  /**
   * Where a source is in the game, keyed like "quest:MS_101102_2": a quest's
   * start, or the place of an NPC.
   */
  locations?: Record<string, ItemSourceLocation>
}
