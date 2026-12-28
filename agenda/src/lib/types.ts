export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type Priority = 'low' | 'medium' | 'high'
export type ProjectStatus = 'active' | 'paused' | 'done'

export interface Company {
  id: string
  name: string
  color: string
  note: string
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  company_id: string
  name: string
  description: string
  status: ProjectStatus
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  project_id: string
  title: string
  notes: string
  status: TaskStatus
  priority: Priority
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface Subtask {
  id: string
  task_id: string
  title: string
  is_done: boolean
  position: number
  created_at: string
  updated_at: string
}

export interface Attachment {
  id: string
  task_id: string
  file_name: string
  storage_path: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export type GoalStatus = 'active' | 'done'
export type GoalCategory = 'home' | 'car' | 'finance' | 'health' | 'family' | 'work' | 'travel' | 'other'

/** Osobný cieľ na konkrétny rok. Percento sa počíta z krokov. */
export interface Goal {
  id: string
  title: string
  /** Prečo je cieľ dôležitý – osobná poznámka. */
  why: string
  category: GoalCategory
  year: number
  target_date: string | null
  status: GoalStatus
  cover_image_id: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface GoalStep {
  id: string
  goal_id: string
  title: string
  is_done: boolean
  due_date: string | null
  position: number
  created_at: string
  updated_at: string
}

/** Fotka ako vizualizácia cieľa. */
export interface GoalImage {
  id: string
  goal_id: string
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  width: number
  height: number
  created_at: string
}

/** Fotka v koláži na pozadí aplikácie. */
export interface BackdropImage {
  id: string
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  width: number
  height: number
  position: number
  created_at: string
}

/** Človek, ktorému chcem poďakovať: za čo, kedy sa to stalo a kedy som poďakovanie poslal. */
export interface Thanks {
  id: string
  person: string
  reason: string
  happened_on: string | null
  message: string
  /** Deň odoslania poďakovania; null = ešte čaká. */
  sent_on: string | null
  created_at: string
  updated_at: string
}

export type DebtorKind = 'person' | 'company'

/** Pohľadávka voči dlžníkovi. */
export interface Debt {
  id: string
  debtor: string
  kind: DebtorKind
  reason: string
  /** Istina v eurách. */
  amount: number
  due_date: string | null
  /** Úrok z omeškania – ročná sadzba v percentách. */
  interest_rate: number
  note: string
  /** Deň úhrady; null = stále dlhuje. */
  paid_on: string | null
  created_at: string
  updated_at: string
}

/** Vedľajší náklad spojený s vymáhaním dlhu. */
export interface DebtCost {
  id: string
  debt_id: string
  title: string
  amount: number
  incurred_on: string | null
  created_at: string
}

export type LoanDirection = 'owe' | 'owed'

/** Úver alebo pôžička so splátkovým kalendárom. */
export interface Loan {
  id: string
  name: string
  /** Banka alebo človek na druhej strane. */
  counterparty: string
  /** owe = splácam ja, owed = splácajú mne. */
  direction: LoanDirection
  /** Skupina, podľa ktorej sa zoznam delí na sekcie; prázdna = bez skupiny. */
  category: string
  principal: number
  interest_rate: number
  note: string
  created_at: string
  updated_at: string
}

/** Jedna splátka kalendára. */
export interface LoanPayment {
  id: string
  loan_id: string
  due_date: string
  amount: number
  /** Deň zaplatenia; null = ešte nezaplatená. */
  paid_on: string | null
  created_at: string
}

/** Položka majetku: budova, auto, stroj, náradie… */
export interface Asset {
  id: string
  name: string
  /** Skupina v zozname (napr. „Majetok firemný – budovy“); prázdna = bez skupiny. */
  category: string
  /** Komu majetok patrí – napríklad názov firmy; prázdne = neuvedené. */
  owner: string
  quantity: number
  /** Hodnota celého riadku v eurách (pri viacerých kusoch spolu); 0 = nezadaná. */
  value: number
  note: string
  created_at: string
  updated_at: string
}

/** Všetky údaje používateľa – malé množstvo, držíme ich celé v pamäti. */
export interface Snapshot {
  companies: Company[]
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  attachments: Attachment[]
  goals: Goal[]
  goal_steps: GoalStep[]
  goal_images: GoalImage[]
  backdrop_images: BackdropImage[]
  thanks: Thanks[]
  debts: Debt[]
  debt_costs: DebtCost[]
  loans: Loan[]
  loan_payments: LoanPayment[]
  assets: Asset[]
}

export type TableName = keyof Snapshot

export const EMPTY_SNAPSHOT: Snapshot = {
  companies: [],
  projects: [],
  tasks: [],
  subtasks: [],
  attachments: [],
  goals: [],
  goal_steps: [],
  goal_images: [],
  backdrop_images: [],
  thanks: [],
  debts: [],
  debt_costs: [],
  loans: [],
  loan_payments: [],
  assets: [],
}

/** Údaje uložené staršou verziou aplikácie nemusia obsahovať novšie tabuľky. */
export function normalizeSnapshot(data: Partial<Snapshot>): Snapshot {
  return { ...EMPTY_SNAPSHOT, ...data }
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Nezačatá',
  in_progress: 'Rozpracovaná',
  done: 'Dokončená',
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Nízka',
  medium: 'Stredná',
  high: 'Vysoká',
}

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'Aktívny',
  paused: 'Pozastavený',
  done: 'Dokončený',
}

export const GOAL_CATEGORY_LABEL: Record<GoalCategory, string> = {
  home: 'Bývanie',
  car: 'Auto',
  finance: 'Financie',
  health: 'Zdravie',
  family: 'Rodina',
  work: 'Práca',
  travel: 'Cestovanie',
  other: 'Iné',
}

export const GOAL_CATEGORIES = Object.keys(GOAL_CATEGORY_LABEL) as GoalCategory[]

export const COMPANY_COLORS = [
  '#1f5f5b',
  '#2b5fa8',
  '#7a4bb0',
  '#b0457c',
  '#b3432f',
  '#b5791b',
  '#5d7a23',
  '#56606b',
] as const
