import type { Campaign, Genre, RivalRelease, Role, Script, Talent } from './types.ts'

export const million = 100_000_000
export const genres: Genre[] = ['Thriller', 'Drama', 'Action', 'Comedy', 'Horror', 'Sci-Fi']
export const roles: Role[] = ['Writer', 'Director', 'Actor']
export const campaignCosts: Record<Campaign, number> = {
  Grassroots: 250_000_00,
  Spotlight: 850_000_00,
  Blockbuster: 2_250_000_00,
}
export const stageCost = 180_000_00
export const weeklyOverhead = 25_000_00
export const creditLimit = 3 * million
export const scripts: Script[] = [
  {
    id: 'harbor-point',
    title: 'Harbor Point',
    genre: 'Thriller',
    subgenre: 'Mystery thriller',
    budget: 5 * million,
    logline:
      'When a lighthouse goes dark, a harbor pilot finds a missing ship in the records of a town that swears it never arrived.',
  },
  {
    id: 'second-chances',
    title: 'Second Chances',
    genre: 'Drama',
    subgenre: 'Character drama',
    budget: 3 * million,
    logline:
      'Two former sweethearts reunite to save their neighborhood cinema and spend one last summer deciding what is worth holding on to.',
  },
  {
    id: 'black-ridge',
    title: 'Black Ridge',
    genre: 'Action',
    subgenre: 'Action thriller',
    budget: 9 * million,
    logline:
      'A mountain rescue pilot and a stranded surveyor race an approaching storm through the abandoned passes of Black Ridge.',
  },
]

export const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value))

// Version 1 random stream. FNV-1a over UTF-16 code units, followed by a 32-bit avalanche.
// The tuple is the whole stream address; independent uses never advance a shared counter.
export function roll(seed: number, system: string, id: string, week = 0): number {
  const key = [seed >>> 0, system, id, week].join('|')
  let value = 2166136261
  for (let i = 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619)
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b)
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

const names: Record<Role, string[]> = {
  Actor: [
    'Mara Vale',
    'Elias Venn',
    'June Calder',
    'Rafi Arden',
    'Noa Bell',
    'Kit Sabin',
    'Anika Shore',
    'Sol Maren',
    'Leonie Birch',
    'Tavi Reese',
    'Nessa Clay',
    'Jonas Reed',
    'Esme Lark',
    'Dorian Moss',
    'Cleo Voss',
    'Beck Mercer',
    'Imani Faye',
    'Theo Rook',
    'Ada Wynn',
    'Rowan Gale',
  ],
  Director: [
    'Mae Linton',
    'Arlo Fen',
    'Nia Hollis',
    'Bastian Cole',
    'Suri March',
    'Ellis Dune',
    'Tessa North',
    'Remi Ash',
  ],
  Writer: [
    'Lena Pike',
    'Otis Hale',
    'Mina West',
    'Ira Fell',
    'Cora Finch',
    'Luca Hartwell',
    'Robin Lake',
    'Nell Verne',
  ],
}

export function createTalent(seed: number): Talent[] {
  return (['Actor', 'Director', 'Writer'] as Role[]).flatMap((role) =>
    names[role].map((name, index) => {
      const id = role.toLowerCase() + '-' + (index + 1)
      const craft = Math.round(44 + roll(seed, 'craft', id) * 46)
      const starPower = Math.round(20 + roll(seed, 'star', id) * 68)
      const scale = role === 'Actor' ? 1.4 : role === 'Director' ? 0.95 : 0.46
      const fee = Math.round((55 + 0.13 * (craft - 40) ** 2 + 0.09 * (starPower - 15) ** 2) * scale) * 100_000
      return {
        id,
        name,
        role,
        genre: genres[index % genres.length],
        craft,
        starPower,
        fee,
        availableFrom:
          index < 3 || roll(seed, 'booking', id) > 0.28 ? 0 : 1 + Math.floor(roll(seed, 'return', id) * 8),
      }
    }),
  )
}

const rivalStudios = ['Silverline Studios', 'Meridian Film Co.', 'Blue Harbor Pictures']
const rivalTitles = [
  [
    'The Glass Orchard',
    'Deep Water Signal',
    'Low Country',
    'A Winter Agreement',
    'Starlight Drive',
    'Field of Echoes',
    'The North Arcade',
    'One More Tomorrow',
  ],
  [
    'Neon Current',
    'Every Other Sunday',
    'Summer in Flight',
    'The Blue Room',
    'Dead Reckoning Road',
    'The Still Hours',
    'Wide Open City',
    'Quiet Company',
  ],
  [
    'Last Light Station',
    'Wild Coast',
    'The Last Letter',
    'After the Flood',
    'Borrowed Moon',
    'Window Seat',
    'Far From August',
    'Lightning House',
  ],
]

export function rivalsForYear(seed: number, yearIndex: number): RivalRelease[] {
  const result: RivalRelease[] = []
  for (let quarter = 0; quarter < 4; quarter++) {
    for (let studio = 0; studio < 3; studio++) {
      const id = 'rival-' + yearIndex + '-' + quarter + '-' + studio
      const turn = yearIndex * 4 + quarter
      const title = rivalTitles[studio][turn % 8] + (turn < 8 ? '' : ' ' + (Math.floor(turn / 8) + 1))
      result.push({
        id,
        studio: rivalStudios[studio],
        title,
        genre: genres[Math.floor(roll(seed, 'rival-genre', id) * genres.length)],
        week: yearIndex * 52 + quarter * 13 + 2 + studio * 4 + Math.floor(roll(seed, 'rival-date', id) * 3),
        score: Math.round(48 + 38 * roll(seed, 'rival-merit', id)),
        gross: 0,
      })
    }
  }
  return result.sort((a, b) => a.week - b.week || a.id.localeCompare(b.id))
}
