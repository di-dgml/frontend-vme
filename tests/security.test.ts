import { describe, expect, it } from 'vitest'
import { addNonce, contentSecurityPolicy } from '../server/utils/csp'
import { forwardedFor } from '../server/utils/forwarded'
import { parseResetHash, passwordRules } from '../app/utils/password'
import { toApiError } from '../app/utils/errors'
import { auditDetails, formatDateTime } from '../app/utils/audit'

describe('CSP', () => {
  it('n’autorise ni script en ligne libre ni eval', () => {
    const policy = contentSecurityPolicy('abc')
    expect(policy).not.toContain('unsafe')
    expect(policy).toContain("default-src 'none'")
    expect(policy).toContain("script-src 'self' 'nonce-abc'")
    expect(policy).toContain("frame-ancestors 'none'")
  })
  it('ajoute le jeton une seule fois à chaque balise', () => {
    const [once] = addNonce(['<script type="module"></script><style></style><scripted>'], 'n')
    expect(once).toBe(
      '<script nonce="n" type="module"></script><style nonce="n"></style><scripted>',
    )
    expect(addNonce([once!], 'autre')).toEqual([once])
  })
})

describe('adresse du client', () => {
  it('ignore un en-tête envoyé par un client distant', () => {
    expect(forwardedFor('203.0.113.9', '10.0.0.1')).toBe('203.0.113.9')
    expect(forwardedFor('::ffff:203.0.113.9', '10.0.0.1')).toBe('203.0.113.9')
  })
  it('croit l’en-tête réécrit par la plateforme (Vercel)', () => {
    expect(forwardedFor('10.1.2.3', '10.0.0.1', '203.0.113.9')).toBe('203.0.113.9')
    expect(forwardedFor('10.1.2.3', undefined, ' 2001:db8::1 , 10.0.0.1')).toBe('2001:db8::1')
  })
  it('ignore un en-tête de plateforme qui n’est pas une adresse', () => {
    expect(forwardedFor('10.1.2.3', undefined, 'pas-une-adresse')).toBe('10.1.2.3')
    expect(forwardedFor('10.1.2.3', undefined, '')).toBe('10.1.2.3')
  })
  it('croit le frontal local', () => {
    expect(forwardedFor('127.0.0.1', '203.0.113.9')).toBe('203.0.113.9')
    expect(forwardedFor('::1')).toBe('::1')
  })
})

describe('mot de passe', () => {
  const valid = (value: string) => passwordRules(value).every((rule) => rule.valid)
  it('applique les règles du serveur', () => {
    expect(valid('Motdepasse-Test-2026!')).toBe(true)
    for (const weak of ['Court-1aA!', 'sans-majuscule-1', 'SANS-MINUSCULE-1', 'SansSymbole12345'])
      expect(valid(weak)).toBe(false)
  })
  it('lit le lien de réinitialisation', () => {
    expect(parseResetHash('#token=abc&email=a%40example.test')).toEqual({
      token: 'abc',
      email: 'a@example.test',
    })
    expect(parseResetHash('#token=abc')).toBeNull()
    expect(parseResetHash('')).toBeNull()
  })
})

describe('erreurs', () => {
  it('garde le message et les erreurs de champ de l’API', () => {
    const error = toApiError({
      statusCode: 422,
      data: { message: 'M', errors: { email: ['E1', 'E2'] } },
    })
    expect(error).toEqual({
      status: 422,
      message: 'M',
      code: undefined,
      fields: { email: 'E1' },
      lists: { email: ['E1', 'E2'] },
    })
  })
  it('ne montre aucun détail technique', () => {
    expect(toApiError(new Error('ECONNREFUSED 127.0.0.1:8280')).message).toBe(
      'Erreur de communication avec le serveur.',
    )
    expect(toApiError({ statusCode: 502, data: '<html>' }).message).toBe(
      'L’opération n’a pas pu aboutir.',
    )
  })
})

describe('journal', () => {
  it('affiche l’heure de Porto-Novo', () => {
    expect(formatDateTime('2026-11-22T12:00:00+00:00')).toContain('13:00:00')
  })
  it('masque les empreintes d’adresse', () => {
    expect(auditDetails({ email_hash: 'x', reason: 'unknown' })).toBe('reason : unknown')
  })
})
