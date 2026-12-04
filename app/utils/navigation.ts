import type { CurrentUser, Feature, Permission, RoleName } from '../types/api'
import { effectivePermissions } from './roles'

export interface NavItem {
  label: string
  to: string
  icon: string
  /** Module activable : l’entrée n’apparaît que s’il est ouvert. */
  feature?: Feature
  permission?: Permission
}

type Exists = (path: string) => boolean

const ADMIN: NavItem[] = [
  { label: 'Tableau de bord', to: '/admin', icon: 'dashboard' },
  { label: 'Statistiques avancées', to: '/admin/statistiques', icon: 'statistics' },
  { label: 'Rôles & habilitations', to: '/admin/roles', icon: 'shield' },
  { label: 'Utilisateurs', to: '/admin/utilisateurs', icon: 'users' },
  { label: 'Sections', to: '/admin/sections', icon: 'sections' },
  { label: 'Articles', to: '/admin/articles', icon: 'articles' },
  { label: 'Matières', to: '/admin/matieres', icon: 'materials' },
  { label: 'Bâtiments', to: '/admin/batiments', icon: 'buildings' },
  { label: 'Contrats', to: '/admin/contrats', icon: 'contracts', feature: 'leases' },
  { label: 'Factures', to: '/admin/factures', icon: 'invoices', feature: 'leases' },
  { label: 'Sauvegardes', to: '/admin/sauvegardes', icon: 'backups' },
  { label: 'Journal d’audit', to: '/admin/journal', icon: 'activity' },
]

const MATERIALS: NavItem[] = [
  { label: 'Tableau de bord', to: '/tableau-de-bord', icon: 'dashboard' },
  { label: 'Nouvelle valorisation', to: '/matieres/valorisation', icon: 'plus' },
  { label: 'Projets en cours', to: '/matieres/projets', icon: 'materials' },
  { label: 'Listes valorisées', to: '/matieres/valorisees', icon: 'check' },
]

const BUILDINGS: NavItem[] = [
  { label: 'Tableau de bord', to: '/tableau-de-bord', icon: 'dashboard' },
  { label: 'Nouveau projet', to: '/batiments/projets/nouveau', icon: 'plus' },
  { label: 'Nouveau bâtiment', to: '/batiments/nouveau', icon: 'buildings' },
  { label: 'Projets en cours', to: '/batiments/projets', icon: 'materials' },
  { label: 'Projets valorisés', to: '/batiments/valorises', icon: 'check' },
]

const BY_ROLE: Record<RoleName, NavItem[]> = {
  administrateur: ADMIN,
  operateur_saisie_vm: MATERIALS,
  operateur_validation_vm: MATERIALS,
  operateur_saisie_vb: BUILDINGS,
  operateur_validation_vb: BUILDINGS,
}

/** Menu du rôle actif, limité aux modules déjà livrés. Il n’accorde aucun droit. */
export function menuFor(user: CurrentUser, exists: Exists): NavItem[] {
  const own = user.roles.some((role) => role.name === user.active_role)
  const items = own && user.active_role ? BY_ROLE[user.active_role] : []
  const permissions = effectivePermissions(user)
  const open = (item: NavItem) =>
    (!item.feature || user.features?.[item.feature] === true) &&
    (!item.permission || permissions.includes(item.permission))
  return items.filter(
    (item) =>
      exists(item.to) &&
      open(item) &&
      (user.active_role !== 'administrateur' || permissions.includes('administrer')),
  )
}

/** Chaque rôle rejoint son tableau de bord après connexion ou changement de rôle. */
export function homePath(user: CurrentUser, exists: Exists): string {
  if (user.must_change_password) return '/mot-de-passe'
  if (user.roles.length > 1 && !user.active_role) return '/choix-role'
  const targets: Record<RoleName, string> = {
    administrateur: '/admin',
    operateur_validation_vm: '/tableau-de-bord',
    operateur_saisie_vm: '/tableau-de-bord',
    operateur_validation_vb: '/tableau-de-bord',
    operateur_saisie_vb: '/tableau-de-bord',
  }
  const target = user.active_role ? targets[user.active_role] : undefined
  return target && exists(target) ? target : '/'
}

/** N’accepte qu’un chemin interne : évite une redirection vers un autre site. */
export function safeReturn(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > 500) return null
  if (value.startsWith('//') || /[\\\s]/.test(value) || hasControl(value)) return null
  return value.startsWith('/api/') || value.startsWith('/connexion') ? null : value
}

function hasControl(value: string): boolean {
  return [...value].some((char) => char.charCodeAt(0) < 32)
}

const PUBLIC_PAGES = ['/connexion', '/mot-de-passe-oublie', '/reinitialisation', '/activation']
/** Pages à lien unique : affichées même si une session est ouverte. */
const LINK_PAGES = ['/reinitialisation', '/activation']

export interface AccessTarget {
  path: string
  fullPath: string
  permission?: Permission
  feature?: Feature
}

/** Décision de navigation : null = afficher, chemin = rediriger, 403 = refuser, 404 = module fermé. */
export function decideAccess(
  user: CurrentUser | null,
  target: AccessTarget,
  exists: Exists,
): string | 403 | 404 | null {
  const path = target.path.length > 1 ? target.path.replace(/\/+$/, '') : target.path
  const isPublic = PUBLIC_PAGES.includes(path)
  if (!user) {
    if (isPublic) return null
    const back = path === '/' ? null : safeReturn(target.fullPath)
    return back ? `/connexion?retour=${encodeURIComponent(back)}` : '/connexion'
  }
  if (LINK_PAGES.includes(path)) return null
  if (isPublic) return homePath(user, exists)
  if (user.must_change_password) return path === '/mot-de-passe' ? null : '/mot-de-passe'
  if (user.roles.length > 1 && !user.active_role && path !== '/mot-de-passe')
    return path === '/choix-role' ? null : '/choix-role'
  if (path === '/choix-role' && user.roles.length < 2) return '/'
  if (target.permission && !effectivePermissions(user).includes(target.permission)) return 403
  if (target.feature && user.features?.[target.feature] !== true) return 404
  return null
}
