import type { AppNotification } from '~/types/api'

/**
 * Compteur de notifications non lues, partagé entre la cloche et la page « Notifications ».
 * Les notifications sont celles du rôle actif (filtrage côté serveur).
 */
export const useNotifications = () => {
  const unread = useState('vme-notifications-unread', () => 0)
  const api = useApi()

  async function refreshCount() {
    try {
      unread.value = (await api<{ unread: number }>('/notifications/unread-count')).unread
    } catch {
      // Interrogation périodique : un échec ponctuel (réseau, session expirée) est ignoré.
    }
  }

  async function markRead(notification: AppNotification) {
    if (notification.read_at) return
    const answer = await api<{ data: AppNotification }>(`/notifications/${notification.id}/read`, {
      method: 'POST',
    })
    notification.read_at = answer.data.read_at
    unread.value = Math.max(0, unread.value - 1)
  }

  async function markAllRead() {
    await api('/notifications/read-all', { method: 'POST' })
    unread.value = 0
  }

  return { unread, refreshCount, markRead, markAllRead }
}
