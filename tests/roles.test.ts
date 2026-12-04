import { describe, expect, it } from 'vitest'
import type { CurrentUser } from '../app/types/api'
import { effectivePermissions, roleWarnings } from '../app/utils/roles'
import { decideAccess } from '../app/utils/navigation'
const user: CurrentUser = {
  id: 1,
  last_name: 'Test',
  first_name: 'VME',
  email: 'test@example.test',
  gender: 'Masculin',
  status: 'active',
  status_label: 'Actif',
  must_change_password: false,
  roles: [
    { name: 'administrateur', label: 'Admin' },
    { name: 'operateur_saisie_vm', label: 'Saisie' },
  ],
  active_role: 'operateur_saisie_vm',
  permissions: ['administrer', 'saisir_matiere'],
}
describe('rôle actif', () => {
  it('ne cumule pas les droits de tous les rôles attribués', () => {
    expect(effectivePermissions(user)).toEqual(['saisir_matiere'])
    expect(
      decideAccess(
        user,
        { path: '/admin/roles', fullPath: '/admin/roles', permission: 'administrer' },
        () => true,
      ),
    ).toBe(403)
  })
  it('ne crée jamais une permission absente du serveur', () => {
    expect(effectivePermissions({ ...user, permissions: [] })).toEqual([])
    expect(effectivePermissions({ ...user, active_role: 'operateur_validation_vb' })).toEqual([])
  })
  it('signale les cumuls de responsabilités', () => {
    expect(roleWarnings(['operateur_saisie_vm', 'operateur_validation_vm'])).toHaveLength(1)
    expect(roleWarnings(['operateur_saisie_vm'])).toEqual([])
  })
})
