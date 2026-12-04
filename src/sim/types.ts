export type Genre = 'Thriller' | 'Drama' | 'Action' | 'Comedy' | 'Horror' | 'Sci-Fi'
export type Role = 'Writer' | 'Director' | 'Actor'
export type Phase =
  | 'Draft'
  | 'Development'
  | 'Pre-production'
  | 'Filming'
  | 'Post-production'
  | 'Ready'
  | 'Released'
  | 'Catalog'
  | 'Shelved'
export type Campaign = 'Grassroots' | 'Spotlight' | 'Blockbuster'
export type Difficulty = 'Relaxed' | 'Standard' | 'Executive' | 'Sandbox'
export type Rating = 'G' | 'PG' | 'PG-13' | 'R'
export type Audience = 'Mainstream' | 'Families' | 'Genre fans' | 'Prestige'
export interface Script {
  id: string
  title: string
  genre: Genre
  subgenre: string
  logline: string
  budget: number
}
export interface Talent {
  id: string
  name: string
  role: Role
  genre: Genre
  craft: number
  starPower: number
  fee: number
  availableFrom: number
}
export interface BoxWeek {
  week: number
  domestic: number
  international: number
  receipts: number
}
export interface Project {
  id: string
  scriptId: string
  title: string
  genre: Genre
  logline: string
  budget: number
  phase: Phase
  stageWeek: number
  stageWeeks: number
  createdWeek: number
  rating?: Rating
  targetAudience?: Audience
  cast: Partial<Record<Role, string>>
  stageBooked: boolean
  campaign: Campaign | null
  releaseWeek: number | null
  releasedAt: number | null
  closedAt: number | null
  spent: number
  committed: number
  gross: number
  opening: number
  receipts: number
  library: number
  critic: number | null
  audience: number | null
  quality: number | null
  boxOffice: BoxWeek[]
}
export interface JournalRow {
  id: string
  week: number
  dueWeek: number
  category:
    | 'Development'
    | 'Talent'
    | 'Stage'
    | 'Production'
    | 'Termination'
    | 'Marketing'
    | 'Theatrical'
    | 'Library'
    | 'Overhead'
    | 'Financing'
    | 'Interest'
  projectId: string | null
  amount: number
  paid: boolean
  description: string
}
export interface RivalRelease {
  id: string
  studio: string
  title: string
  genre: Genre
  week: number
  score: number
  gross: number
}
export interface Award {
  year: number
  category: string
  title: string
  studio: string
  projectId: string | null
}
export interface Notice {
  id: string
  week: number
  text: string
}
export interface GameState {
  schemaVersion: 1
  revision: number
  seed: number
  studioName: string
  executive: string
  difficulty: Difficulty
  weekIndex: number
  openingCash: number
  cash: number
  debt: number
  loanStart: number | null
  reputation: number
  prestige: number
  xp: number
  level: number
  dp: number
  projects: Project[]
  talent: Talent[]
  demand: Record<Genre, number>
  rivals: RivalRelease[]
  journal: JournalRow[]
  awards: Award[]
  notices: Notice[]
}
export interface CareerOptions {
  studioName?: string
  executive?: string
  seed?: number
  difficulty?: Difficulty
}
export type Command =
  | {
      type: 'CREATE_PROJECT'
      scriptId: string
      title?: string
      budget?: number
      genre?: Genre
      logline?: string
      rating?: Rating
      targetAudience?: Audience
    }
  | { type: 'RENAME_PROJECT'; projectId: string; title: string }
  | { type: 'SET_BUDGET'; projectId: string; budget: number }
  | { type: 'DEVELOP' | 'BOOK_STAGE' | 'GREENLIGHT' | 'SHELVE'; projectId: string }
  | { type: 'CAST'; projectId: string; talentId: string }
  | { type: 'CAMPAIGN'; projectId: string; campaign: Campaign }
  | { type: 'SCHEDULE'; projectId: string; week: number }
  | { type: 'ADVANCE_WEEK' | 'DRAW_LOAN' | 'RESTRUCTURE' }
export type CommandResult =
  { ok: true; state: GameState; message: string } | { ok: false; state: GameState; message: string }
