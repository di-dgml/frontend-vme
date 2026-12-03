import { describe, expect, it } from 'vitest'
import { backupKind, formatBytes, scheduleLabel } from '../app/utils/backups'

describe('sauvegardes', () => {
  it('formate les tailles', () => {
    expect(formatBytes(null)).toBe('—')
    expect(formatBytes(512)).toBe('512 octets')
    expect(formatBytes(1536).replace(/\s/g, ' ')).toBe('1,5 Ko')
    expect(formatBytes(5 * 1024 ** 3)).toBe('5 Go')
  })

  it('décrit la planification', () => {
    expect(scheduleLabel({ enabled: true, frequency: 'weekly', weekday: 0, time: '02:00' })).toBe(
      'Chaque dimanche à 02:00 (heure de Porto-Novo)',
    )
    expect(scheduleLabel({ enabled: true, frequency: 'daily', weekday: 0, time: '23:15' })).toBe(
      'Chaque jour à 23:15 (heure de Porto-Novo)',
    )
    expect(scheduleLabel({ enabled: false, frequency: 'daily', weekday: 0, time: '02:00' })).toBe(
      'Sauvegarde automatique désactivée',
    )
  })

  it('associe un badge au statut', () => {
    expect(backupKind('ready')).toBe('success')
    expect(backupKind('failed')).toBe('error')
    expect(backupKind('creating')).toBe('warning')
  })
})
