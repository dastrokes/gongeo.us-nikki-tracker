// Regenerates data/percentile.json from the raw banner stats in D1 `gongeous-stats`.
// Mirrors generate_percentile_data() in gongeo.us-db-backup
// (sql/supabase/generate-percentile-data.sql) and its user_banner_stats_view merge.
// Requires a Wrangler login with access to the D1 database (`npx wrangler login`).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, '..')
const percentilePath = path.join(repoRoot, 'data', 'percentile.json')
const D1_DATABASE = 'gongeous-stats'
const LUCK_MIN_ITEMS = 3
const LABELS = Array.from({ length: 21 }, (_, index) => index * 5)
const REQUIRED_METRICS = [
  'avg_5star_pulls',
  'avg_5star_pulls_banner',
  'avg_4star_pulls_type2',
  'avg_4star_pulls_type2_banner',
  'avg_4star_pulls_type3',
  'avg_4star_pulls_type3_banner',
  'total_pulls_per_user',
]
const INDENT = '  '

const STAT_COLUMNS = [
  'uid',
  'region',
  'banner_type',
  'total_pulls',
  'total_4star_items',
  'total_5star_items',
  'total_4star_pulls',
  'total_5star_pulls',
]
const columnsOf = (alias) =>
  STAT_COLUMNS.map((column) => `${alias}.${column}`).join(', ')

// One row per (uid, region, banner_id): keep the game row unless the PearPal
// row has more pulls, matching the tracker's own merge and the backup workflow.
const MERGED_ROWS = `merged AS (
  SELECT ${columnsOf('g')} FROM user_banner_stats g
  LEFT JOIN user_banner_stats_pearpal p
    ON p.uid = g.uid AND p.region = g.region AND p.banner_id = g.banner_id
  WHERE p.uid IS NULL OR g.total_pulls >= p.total_pulls
  UNION ALL
  SELECT ${columnsOf('p')} FROM user_banner_stats_pearpal p
  LEFT JOIN user_banner_stats g
    ON g.uid = p.uid AND g.region = p.region AND g.banner_id = p.banner_id
  WHERE g.uid IS NULL OR p.total_pulls > g.total_pulls
)`

const USER_TOTALS_SQL = `WITH ${MERGED_ROWS}
SELECT
  SUM(total_pulls) AS total_pulls,
  SUM(CASE WHEN banner_type = 2 THEN total_5star_pulls END) AS pulls_5star,
  SUM(CASE WHEN banner_type = 2 THEN total_5star_items END) AS items_5star,
  SUM(CASE WHEN banner_type = 2 THEN total_4star_pulls END) AS pulls_4star_type2,
  SUM(CASE WHEN banner_type = 2 THEN total_4star_items END) AS items_4star_type2,
  SUM(CASE WHEN banner_type = 3 THEN total_4star_pulls END) AS pulls_4star_type3,
  SUM(CASE WHEN banner_type = 3 THEN total_4star_items END) AS items_4star_type3
FROM merged
GROUP BY uid, region`

const BANNER_ROWS_SQL = `WITH ${MERGED_ROWS}
SELECT
  banner_type,
  total_5star_pulls AS pulls_5star,
  total_5star_items AS items_5star,
  total_4star_pulls AS pulls_4star,
  total_4star_items AS items_4star
FROM merged
WHERE (banner_type = 2 AND (total_5star_items >= ${LUCK_MIN_ITEMS} OR total_4star_items >= ${LUCK_MIN_ITEMS}))
  OR (banner_type = 3 AND total_4star_items >= ${LUCK_MIN_ITEMS})`

const queryD1 = (sql) => {
  const command = sql.replace(/\s+/g, ' ').trim()
  if (command.includes('"')) {
    throw new Error('D1 query must not contain double quotes')
  }

  // Run through the shell so npx resolves on Windows; the query is one quoted argument.
  const result = spawnSync(
    `npx --yes wrangler@4 d1 execute ${D1_DATABASE} --remote --json --command "${command}"`,
    {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 1 << 30,
      shell: true,
    }
  )

  if (result.status !== 0) {
    throw new Error(
      `wrangler d1 execute failed (exit ${result.status}):\n${result.stderr || result.stdout}`
    )
  }

  const output = result.stdout
  const parsed = JSON.parse(output.slice(output.indexOf('[')))
  if (!parsed[0]?.success || !Array.isArray(parsed[0].results)) {
    throw new Error(`Unexpected wrangler output:\n${output}`)
  }

  return parsed[0].results
}

// Same as PostgreSQL percentile_cont: linear interpolation at fraction * (n - 1).
const percentileCont = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length === 0) {
    throw new Error('Cannot compute percentiles from an empty data set')
  }

  return LABELS.map((label) => {
    const position = (label / 100) * (sorted.length - 1)
    const lower = Math.floor(position)
    const upper = Math.ceil(position)
    const value =
      sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower)
    return [label, Math.round((value + Number.EPSILON) * 100) / 100]
  })
}

const pullsPerItem = (rows, pullsKey, itemsKey, include = () => true) =>
  rows
    .filter((row) => include(row) && row[itemsKey] >= LUCK_MIN_ITEMS)
    .map((row) => row[pullsKey] / row[itemsKey])

const formatMetricPoints = (points) => {
  return [
    '[',
    ...points.map(
      ([percentile, threshold], index) =>
        `${INDENT.repeat(3)}[${percentile}, ${threshold}]${
          index < points.length - 1 ? ',' : ''
        }`
    ),
    `${INDENT.repeat(2)}]`,
  ].join('\n')
}

const formatPercentileData = (value) => {
  const metricEntries = REQUIRED_METRICS.map(
    (key) =>
      `${INDENT.repeat(2)}${JSON.stringify(key)}: ${formatMetricPoints(
        value.metrics[key]
      )}`
  )

  return [
    '{',
    `${INDENT}"metrics": {`,
    ...metricEntries.map((entry, index) =>
      index < metricEntries.length - 1 ? `${entry},` : entry
    ),
    `${INDENT}},`,
    `${INDENT}"generated_at": ${JSON.stringify(value.generated_at)}`,
    '}',
    '',
  ].join('\n')
}

const users = queryD1(USER_TOTALS_SQL)
const banners = queryD1(BANNER_ROWS_SQL)
const isType = (type) => (row) => row.banner_type === type

const data = {
  generated_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  metrics: {
    avg_5star_pulls: percentileCont(
      pullsPerItem(users, 'pulls_5star', 'items_5star')
    ),
    avg_5star_pulls_banner: percentileCont(
      pullsPerItem(banners, 'pulls_5star', 'items_5star', isType(2))
    ),
    avg_4star_pulls_type2: percentileCont(
      pullsPerItem(users, 'pulls_4star_type2', 'items_4star_type2')
    ),
    avg_4star_pulls_type2_banner: percentileCont(
      pullsPerItem(banners, 'pulls_4star', 'items_4star', isType(2))
    ),
    avg_4star_pulls_type3: percentileCont(
      pullsPerItem(users, 'pulls_4star_type3', 'items_4star_type3')
    ),
    avg_4star_pulls_type3_banner: percentileCont(
      pullsPerItem(banners, 'pulls_4star', 'items_4star', isType(3))
    ),
    total_pulls_per_user: percentileCont(users.map((user) => user.total_pulls)),
  },
}

fs.writeFileSync(percentilePath, formatPercentileData(data), 'utf8')

console.log(
  [
    'Updated data/percentile.json',
    `from D1 ${D1_DATABASE}`,
    `(users=${users.length}, banner rows=${banners.length}).`,
    `generated_at=${data.generated_at}`,
  ].join(' ')
)
