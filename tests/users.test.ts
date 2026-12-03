import { describe, expect, it } from 'vitest'
import { displayName, statusKind } from '../app/utils/users'
import { auditLabel } from '../app/utils/audit'

describe('displayName', () => {
  it('reprend la présentation de l’ancien VME', () => {
    expect(displayName({ last_name: 'koffi', first_name: 'aÏcha marie-claire' })).toBe(
      'KOFFI Aïcha Marie-Claire',
    )
  })
  it('n’interprète jamais le contenu', () => {
    expect(displayName({ last_name: '<b>x</b>', first_name: 'y' })).toBe('<B>X</B> Y')
  })
})

describe('statusKind', () => {
  it('associe une couleur à chaque statut', () => {
    expect(statusKind('active')).toBe('success')
    expect(statusKind('inactive')).toBe('warning')
    expect(statusKind('suspended')).toBe('error')
    expect(statusKind('autre')).toBe('neutral')
  })
})

describe('auditLabel', () => {
  it('traduit les actions du module Utilisateurs', () => {
    expect(auditLabel('user.roles_changed')).toBe('Rôles modifiés')
    expect(auditLabel('account.activated')).toBe('Compte activé')
    expect(auditLabel('unit.deleted')).toBe('Unité administrative supprimée')
    expect(auditLabel('inconnue')).toBe('inconnue')
  })
})
