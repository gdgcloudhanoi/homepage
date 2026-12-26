export type MosaicTile = { x: number; y: number; w: 1 | 2 | 3; h: 1 | 2 }

/** `tiles[i]` belongs to photo `i`. */
export type MosaicGrid = { columns: number; rows: number; tiles: MosaicTile[] }

export type MosaicLayout = {
  /** For phones: about 4 columns. */
  compact: MosaicGrid
  /** From tablets up: about 8 columns. */
  regular: MosaicGrid
}

// A run of `width` free columns, two rows tall. It holds 2x2 tiles and pairs of 1x1 tiles.
type Band = { x: number; y: number; width: number }

type Candidate = { columns: number; bands: Band[]; large: number; lastRow: boolean }

// About one 2x2 tile per this many photos.
const PHOTOS_PER_LARGE = 6

// Where the 2x2 tiles of a band sit in its spare columns, so that they don't line up vertically.
const SHIFTS = [0.5, 0, 1, 0.25]

/** The free space next to photos 1 and 2, and the rows those take up. */
function opening(columns: number): { second: MosaicTile; bands: Band[]; rows: number } {
  if (columns >= 5) {
    return {
      second: { x: 3, y: 0, w: 2, h: 2 },
      bands: [{ x: 5, y: 0, width: columns - 5 }],
      rows: 2,
    }
  }
  return {
    second: { x: columns - 2, y: 2, w: 2, h: 2 },
    bands: [
      { x: 3, y: 0, width: columns - 3 },
      { x: 0, y: 2, width: columns - 2 },
    ],
    rows: 4,
  }
}

const capacity = (bands: Band[]) =>
  bands.reduce((sum, { width }) => sum + Math.floor(width / 2), 0)

/** Every way to fill whole rows of a grid this wide with `count` photos. */
function candidates(count: number, columns: number): Candidate[] {
  const rest = count - 2
  const { bands: first, rows } = opening(columns)
  const found: Candidate[] = []

  for (let extra = 0; ; extra++) {
    const bands = [
      ...first,
      ...Array.from({ length: extra }, (_, i) => ({ x: 0, y: rows + 2 * i, width: columns })),
    ]
    const cells = bands.reduce((sum, { width }) => sum + 2 * width, 0)
    // From here on there are more cells than `rest` 2x2 tiles could cover.
    if (cells > 4 * rest) return found

    for (const lastRow of [false, true]) {
      // A 2x2 tile covers three cells more than a 1x1 tile.
      const large = (cells + (lastRow ? columns : 0) - rest) / 3
      if (Number.isInteger(large) && large >= 0 && large <= capacity(bands)) {
        found.push({ columns, bands, large, lastRow })
      }
    }
  }
}

/** Shares the 2x2 tiles out over the bands, in proportion to their width. */
function share(large: number, bands: Band[]) {
  const counts = bands.map(() => 0)
  for (let i = 0; i < large; i++) {
    let best = -1
    bands.forEach(({ width }, b) => {
      if (2 * (counts[b] + 1) > width) return
      if (best < 0 || (counts[b] + 1) / width < (counts[best] + 1) / bands[best].width) best = b
    })
    counts[best]++
  }
  return counts
}

function fillBand({ x, y, width }: Band, large: number, shift: number): MosaicTile[] {
  const tiles: MosaicTile[] = []
  const taken = new Set<number>()
  for (let i = 0; i < large; i++) {
    const column = 2 * i + Math.round(((width - 2 * large) * (i + shift)) / large)
    tiles.push({ x: x + column, y, w: 2, h: 2 })
    taken.add(column).add(column + 1)
  }
  for (let column = 0; column < width; column++) {
    if (taken.has(column)) continue
    tiles.push({ x: x + column, y, w: 1, h: 1 }, { x: x + column, y: y + 1, w: 1, h: 1 })
  }
  return tiles
}

function grid(count: number, preferred: number, widths: number[], widthCost: number): MosaicGrid {
  const lead: MosaicTile = { x: 0, y: 0, w: 3, h: 2 }
  if (count <= 0) return { columns: preferred, rows: 0, tiles: [] }
  // On a phone it takes the whole width. Wider, that is too large: it stays as big as among others.
  if (count === 1) return { columns: preferred === 4 ? 3 : preferred, rows: 2, tiles: [lead] }

  // Few photos can't fill the preferred width, so the grid gets narrower or wider for them.
  const cost = ({ columns, large }: Candidate) =>
    Math.abs(large - count / PHOTOS_PER_LARGE) + widthCost * Math.abs(columns - preferred)
  const best = widths
    .flatMap((columns) => candidates(count, columns))
    .reduce((a, b) => (cost(b) < cost(a) ? b : a))

  const { columns, bands, large, lastRow } = best
  const { second, rows } = opening(columns)
  const counts = share(large, bands)
  const rest = bands.flatMap((band, i) => fillBand(band, counts[i], SHIFTS[i % SHIFTS.length]))
  const end = Math.max(rows, ...bands.map(({ y }) => y + 2))
  if (lastRow) {
    for (let x = 0; x < columns; x++) rest.push({ x, y: end, w: 1, h: 1 })
  }
  rest.sort((a, b) => a.y - b.y || a.x - b.x)

  return { columns, rows: end + (lastRow ? 1 : 0), tiles: [lead, second, ...rest] }
}

/** Lays out `count` photos. Only the count matters: every tile crops its photo to fit. */
export function photoMosaicLayout(count: number): MosaicLayout {
  return {
    compact: grid(count, 4, [3, 4, 5, 6, 7], 3),
    regular: grid(count, 8, [5, 6, 7, 8, 9, 10], 2),
  }
}
