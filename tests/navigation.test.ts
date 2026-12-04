import { describe, expect, it } from 'vitest'
import type { CurrentUser, RoleName } from '../app/types/api'
import { decideAccess, homePath, menuFor, safeReturn } from '../app/utils/navigation'

const all = () => true
const user = (roles: RoleName[], patch: Partial<CurrentUser> = {}): CurrentUser => ({
  id: 1,
  last_name: 'Nom',
  first_name: 'Prénom',
  email: 'a@example.test',
  gender: 'Masculin',
  status: 'active',
  status_label: 'Actif',
  must_change_password: false,
  roles: roles.map((name) => ({ name, label: name })),
  permissions: roles.includes('administrateur') ? ['administrer'] : ['saisir_matiere'],
  active_role: roles.length === 1 ? roles[0]! : null,
  ...patch,
})
const go = (path: string, permission?: 'administrer') => ({ path, fullPath: path, permission })

describe('safeReturn', () => {
  it('accepte un chemin interne', () => {
    expect(safeReturn('/admin/journal?page=2')).toBe('/admin/journal?page=2')
  })
  it.each([
    'https://attaquant.example',
    '//attaquant.example',
    '/\\attaquant.example',
    '/\tattaquant',
    'javascript:alert(1)',
    '/api/me',
    '/connexion?retour=/',
    '',
    undefined,
    ['/a'],
  ])('refuse %j', (value) => {
    expect(safeReturn(value)).toBeNull()
  })
})

describe('decideAccess', () => {
  it('renvoie un visiteur vers la connexion en gardant la page demandée', () => {
    expect(decideAccess(null, go('/admin/journal'), all)).toBe(
      '/connexion?retour=%2Fadmin%2Fjournal',
    )
    expect(decideAccess(null, go('/'), all)).toBe('/connexion')
  })
  it('laisse les pages publiques aux visiteurs', () => {
    for (const path of [
      '/connexion',
      '/mot-de-passe-oublie',
      '/reinitialisation',
      '/activation',
      '/connexion/',
    ])
      expect(decideAccess(null, go(path), all)).toBeNull()
  })
  it('affiche les pages à lien unique même avec une session ouverte', () => {
    const forced = user(['operateur_saisie_vm'], { must_change_password: true })
    expect(decideAccess(forced, go('/activation'), all)).toBeNull()
    expect(decideAccess(user(['administrateur']), go('/reinitialisation'), all)).toBeNull()
  })
  it('protège l’administration des comptes', () => {
    const page = go('/admin/utilisateurs/3/modifier', 'administrer')
    expect(decideAccess(user(['operateur_validation_vb']), page, all)).toBe(403)
    expect(decideAccess(null, page, all)).toBe(
      '/connexion?retour=%2Fadmin%2Futilisateurs%2F3%2Fmodifier',
    )
  })
  it('impose le changement de mot de passe avant tout', () => {
    const forced = user(['administrateur'], { must_change_password: true })
    expect(decideAccess(forced, go('/admin/journal', 'administrer'), all)).toBe('/mot-de-passe')
    expect(decideAccess(forced, go('/choix-role'), all)).toBe('/mot-de-passe')
    expect(decideAccess(forced, go('/mot-de-passe'), all)).toBeNull()
  })
  it('impose le choix du rôle quand il y en a plusieurs', () => {
    const several = user(['administrateur', 'operateur_saisie_vm'])
    expect(decideAccess(several, go('/'), all)).toBe('/choix-role')
    expect(decideAccess(several, go('/choix-role'), all)).toBeNull()
  })
  it('refuse une page sans le droit requis', () => {
    expect(
      decideAccess(user(['operateur_saisie_vm']), go('/admin/journal', 'administrer'), all),
    ).toBe(403)
    expect(
      decideAccess(user(['administrateur']), go('/admin/journal', 'administrer'), all),
    ).toBeNull()
  })
})

describe('menus et page d’arrivée', () => {
  it('ouvre le tableau de bord du rôle actif', () => {
    expect(homePath(user(['administrateur']), all)).toBe('/admin')
    for (const role of [
      'operateur_validation_vm',
      'operateur_saisie_vm',
      'operateur_validation_vb',
      'operateur_saisie_vb',
    ] as RoleName[]) {
      expect(homePath(user([role]), all)).toBe('/tableau-de-bord')
      expect(menuFor(user([role]), all)).toContainEqual({
        label: 'Tableau de bord',
        to: '/tableau-de-bord',
        icon: 'dashboard',
      })
    }
  })
  it('revient à l’accueil si le module n’est pas livré', () => {
    expect(homePath(user(['administrateur']), () => false)).toBe('/')
  })
  it('ne montre que le menu d’un rôle réellement détenu', () => {
    const labels = (value: CurrentUser) => menuFor(value, all).map((item) => item.label)
    expect(labels(user(['operateur_saisie_vm']))).toContain('Nouvelle valorisation')
    expect(labels(user(['operateur_saisie_vm'], { active_role: 'administrateur' }))).toEqual([])
  })
})

describe('modules activables', () => {
  const admin = (leases: boolean) => user(['administrateur'], { features: { leases } })
  it('masque Contrats et Factures tant que le module est fermé', () => {
    const labels = (value: CurrentUser) => menuFor(value, all).map((item) => item.label)
    expect(labels(admin(false))).not.toContain('Contrats')
    expect(labels(user(['administrateur']))).not.toContain('Factures')
    expect(labels(admin(true))).toEqual(expect.arrayContaining(['Contrats', 'Factures']))
  })
  it('refuse la page d’un module fermé (404)', () => {
    const target = {
      path: '/admin/factures',
      fullPath: '/admin/factures',
      feature: 'leases' as const,
    }
    expect(decideAccess(admin(false), target, all)).toBe(404)
    expect(decideAccess(admin(true), target, all)).toBeNull()
  })
})
