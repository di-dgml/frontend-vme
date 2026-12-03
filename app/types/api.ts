export type RoleName =
  | 'administrateur'
  | 'operateur_saisie_vm'
  | 'operateur_validation_vm'
  | 'operateur_saisie_vb'
  | 'operateur_validation_vb'

export type Permission =
  'administrer' | 'saisir_matiere' | 'valider_matiere' | 'saisir_batiment' | 'valider_batiment'

export interface CurrentUser {
  id: number
  last_name: string
  first_name: string
  email: string
  gender: string
  status: string
  status_label: string
  must_change_password: boolean
  roles: { name: RoleName; label: string }[]
  permissions: Permission[]
  active_role: RoleName | null
  /** Modules activables côté serveur (ex. contrats et factures de bail). */
  features?: { leases: boolean }
}

export interface AuditEvent {
  id: number
  action: string
  subject_type: string | null
  subject_id: string | null
  details: Record<string, unknown> | null
  ip_address: string | null
  user: { id: number; name: string } | null
  created_at: string
}

export interface Paginated<T> {
  data: T[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

export interface Role {
  name: RoleName
  label: string
}

export type UserStatus = 'inactive' | 'active' | 'suspended'

/** Compte vu par l’administrateur ; `can` ne sert qu’à l’affichage, le serveur décide. */
export interface AdminUser {
  id: number
  last_name: string
  first_name: string
  email: string
  gender: string
  status: UserStatus
  status_label: string
  roles: Role[]
  is_self: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
  created_by?: { id: number; name: string } | null
  can: {
    update: boolean
    delete: boolean
    suspend: boolean
    reactivate: boolean
    send_activation: boolean
  }
}

export interface UserInput {
  last_name: string
  first_name: string
  email: string
  gender: string
  roles: RoleName[]
}

export interface ReferenceOption {
  id: number
  sigle: string
  name: string
}

export interface AdministrativeUnit extends ReferenceOption {
  section_id: number
  section?: ReferenceOption
  created_by?: string | null
  updated_by?: string | null
  created_at: string
  updated_at: string
}

export interface Section extends ReferenceOption {
  units_count?: number
  units?: AdministrativeUnit[]
  created_by?: string | null
  updated_by?: string | null
  created_at: string
  updated_at: string
}

export interface Article {
  id: number
  code: string
  family: string
  description: string
  unit: string
  lower_price: number | null
  upper_price: number
  year: string
  off_catalogue: boolean
  created_by?: string | null
  updated_by?: string | null
  created_at: string
  updated_at: string
}

export interface ArticleInput {
  code: string
  family: string
  description: string
  unit: string
  lower_price: string
  upper_price: string
  year: string
}

export type ArticleImportType = 'repertoire' | 'hors_repertoire'

export interface ArticleImport {
  id: number
  type: ArticleImportType
  type_label: string
  year: string
  original_name: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  status_label: string
  finished: boolean
  imported: number
  ignored: number
  replaced: number
  message: string | null
  errors: string[]
  ignored_rows: string[]
  user?: string | null
  created_at: string
  finished_at: string | null
}

export type MaterialListStatus = 'not_validated' | 'in_waiting' | 'validated' | 'refused'

/** Montants en texte : un total peut dépasser la précision des nombres JavaScript. */
export interface MaterialList {
  id: number
  name: string
  status: MaterialListStatus
  status_label: string
  reference_number: string | null
  total_amount: string
  items_count: number
  version: number
  unit?: { id: number; sigle: string; name: string; section: ReferenceOption | null }
  owner?: string | null
  is_mine: boolean
  created_at: string
  updated_at: string
  submitted_at: string | null
  validated_at: string | null
  rejected_at?: string | null
  rejection_reason?: string | null
  committee?: CommitteeMember[]
  can: {
    update: boolean
    delete: boolean
    submit: boolean
    decide: boolean
    committee: boolean
    validate_directly: boolean
  }
}

export interface CommitteeMember {
  last_name: string
  first_names: string
  title: string
}

export interface MaterialListItem {
  id: number
  article_id: number
  year: string
  code: string
  family: string
  description: string
  unit: string
  unit_price: number
  quantity: number
  total: string
}

export type BuildingMode = 'trades' | 'historical'

export interface UnitSummary {
  id: number
  sigle: string
  name: string
  section: ReferenceOption | null
}

/** Montants en texte : précision au-delà des nombres JavaScript. */
export interface BuildingProject {
  id: number
  name: string
  status: MaterialListStatus
  status_label: string
  reference_number: string | null
  total_intrinsic_value: string
  buildings_count: number
  version: number
  unit?: UnitSummary
  owner?: string | null
  is_mine: boolean
  buildings?: Building[]
  created_at: string
  updated_at: string
  submitted_at: string | null
  validated_at: string | null
  rejected_at?: string | null
  rejection_reason?: string | null
  committee?: CommitteeMember[]
  can: {
    update: boolean
    delete: boolean
    submit: boolean
    decide: boolean
    committee: boolean
    validate_directly: boolean
  }
}

export interface BuildingReference {
  id: number | null
  code: string | null
  description: string | null
  year: string | null
  unit_price: number
}

export interface Building {
  id: number
  building_project_id: number
  project?: { id: number; name: string; status: MaterialListStatus } | null
  unit?: UnitSummary
  title: string
  area: string
  construction_year: number
  evaluation_year: number
  age: number
  mode: BuildingMode
  mode_label: string
  numerator: number | null
  denominator: number | null
  depreciation_rate: string
  surface_cost: string
  new_value: string
  intrinsic_value: string
  depreciation_value: string
  reference: BuildingReference | null
  trades?: { title: string; cost: string; surface_cost: string }[]
  created_at: string
  updated_at: string
}

export interface BuildingPreview {
  age: number
  depreciation_rate: string
  surface_cost: string
  new_value: string
  intrinsic_value: string
  depreciation_value: string
  numerator: number | null
  denominator: number | null
  trades: { title: string; cost: string; surface_cost: string }[]
  reference: {
    id: number
    code: string
    description: string
    year: string
    unit_price: number
  } | null
}

export interface DashboardSummary {
  users: { total: number; active: number; inactive: number; suspended: number }
  articles: number
  sections: number
  units: number
  activity: {
    year: number
    material_lists_waiting: number
    material_lists_validated: number
    building_projects_waiting: number
    building_projects_validated: number
  }
  articles_by_month: { month: string; label: string; count: number }[]
  users_by_role: { role: RoleName; label: string; count: number }[]
}

export interface Backup {
  id: string
  status: 'queued' | 'creating' | 'ready' | 'failed'
  status_label: string
  trigger: 'manual' | 'scheduled' | 'pre_restore' | 'pre_import'
  trigger_label: string
  user: string | null
  bytes: number | null
  sha256: string | null
  error: string | null
  created_at: string
  finished_at: string | null
  verified_at: string | null
}

export interface BackupSettings {
  enabled: boolean
  frequency: 'daily' | 'weekly'
  weekday: number
  time: string
  timezone: string
}

export type Feature = 'leases'

export interface Contract {
  id: number
  reference: string
  last_name: string
  first_name: string
  lessor: string
  object: string | null
  effective_date: string
  invoices_count?: number
  created_by?: string | null
  updated_by?: string | null
  created_at: string
  updated_at: string
}

export type InvoicePeriod = 'T1' | 'T2' | 'T3' | 'T4'

export interface Invoice {
  id: number
  contract?: { id: number; reference: string; lessor: string }
  contract_id: number
  year: number
  period: InvoicePeriod
  number: string
  invoice_date: string
  amount: string
  validated: boolean
  validated_at: string | null
  validated_by?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
}

/** Notification affichée dans l’application (texte composé par le serveur, affiché en texte brut). */
export interface AppNotification {
  id: string
  event: 'submitted' | 'validated' | 'rejected' | null
  domain: 'materials' | 'buildings' | null
  message: string
  path: string | null
  read_at: string | null
  created_at: string
}
