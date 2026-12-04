import type { CurrentUser, Permission, RoleName } from '../types/api'

export const ROLE_GUIDE: Record<
  RoleName,
  { label: string; description: string; permissions: Permission[] }
> = {
  administrateur: {
    label: 'Administrateur',
    description: 'Gestion des comptes, référentiels, statistiques et journal d’audit.',
    permissions: ['administrer'],
  },
  operateur_saisie_vm: {
    label: 'Saisie des matières',
    description: 'Prépare les listes de matières et les soumet à validation.',
    permissions: ['saisir_matiere'],
  },
  operateur_validation_vm: {
    label: 'Validation des matières',
    description: 'Consulte, contrôle et statue sur les listes de matières.',
    permissions: ['saisir_matiere', 'valider_matiere'],
  },
  operateur_saisie_vb: {
    label: 'Saisie des bâtiments',
    description: 'Prépare les projets et les évaluations des bâtiments.',
    permissions: ['saisir_batiment'],
  },
  operateur_validation_vb: {
    label: 'Validation des bâtiments',
    description: 'Consulte, contrôle et statue sur les projets de bâtiments.',
    permissions: ['saisir_batiment', 'valider_batiment'],
  },
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  administrer: 'Administration',
  saisir_matiere: 'Consulter et saisir les matières',
  valider_matiere: 'Valider les matières',
  saisir_batiment: 'Consulter et saisir les bâtiments',
  valider_batiment: 'Valider les bâtiments',
}

/** L’affichage est borné à la fois par le rôle actif et les droits renvoyés par l’API. */
export function effectivePermissions(user: CurrentUser): Permission[] {
  if (!user.active_role || !user.roles.some((role) => role.name === user.active_role)) return []
  return (
    ROLE_GUIDE[user.active_role]?.permissions.filter((permission) =>
      user.permissions.includes(permission),
    ) ?? []
  )
}

export function roleWarnings(roles: RoleName[]): string[] {
  const warnings: string[] = []
  if (roles.includes('administrateur'))
    warnings.push('Ce compte pourra administrer les utilisateurs et les données de la plateforme.')
  if (roles.includes('operateur_saisie_vm') && roles.includes('operateur_validation_vm'))
    warnings.push(
      'Ce compte cumule saisie et validation des matières. Vérifiez la séparation des tâches.',
    )
  if (roles.includes('operateur_saisie_vb') && roles.includes('operateur_validation_vb'))
    warnings.push(
      'Ce compte cumule saisie et validation des bâtiments. Vérifiez la séparation des tâches.',
    )
  return warnings
}
