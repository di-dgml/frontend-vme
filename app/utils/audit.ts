const LABELS: Record<string, string> = {
  'login.succeeded': 'Connexion réussie',
  'login.failed': 'Connexion refusée',
  'login.locked': 'Compte verrouillé',
  logout: 'Déconnexion',
  'role.selected': 'Choix du rôle',
  'password.changed': 'Mot de passe modifié',
  'password.reset_requested': 'Réinitialisation demandée',
  'password.reset': 'Mot de passe réinitialisé',
  'user.created': 'Utilisateur créé',
  'user.updated': 'Utilisateur modifié',
  'user.roles_changed': 'Rôles modifiés',
  'user.suspended': 'Utilisateur suspendu',
  'user.reactivated': 'Utilisateur réactivé',
  'user.deleted': 'Utilisateur supprimé',
  'user.activation_sent': 'Lien d’activation renvoyé',
  'user.activation_failed': 'Échec d’envoi du lien d’activation',
  'account.activated': 'Compte activé',
  'profile.updated': 'Profil modifié',
  'section.created': 'Section créée',
  'section.updated': 'Section modifiée',
  'section.deleted': 'Section supprimée',
  'unit.created': 'Unité administrative créée',
  'unit.updated': 'Unité administrative modifiée',
  'unit.deleted': 'Unité administrative supprimée',
  'legacy.imported': 'Reprise de l’ancien VME',
  'article.created': 'Article créé',
  'article.updated': 'Article modifié',
  'article.deleted': 'Article supprimé',
  'articles.import_requested': 'Import d’articles demandé',
  'articles.imported': 'Import d’articles traité',
  'contract.created': 'Contrat créé',
  'contract.updated': 'Contrat modifié',
  'contract.deleted': 'Contrat supprimé',
  'contracts.imported': 'Import de contrats',
  'invoice.created': 'Facture enregistrée',
  'invoice.updated': 'Facture modifiée',
  'invoice.validated': 'Facture validée',
  'invoice.deleted': 'Facture supprimée',
  'invoices.exported': 'Factures exportées',
  'backup.requested': 'Sauvegarde demandée',
  'backup.created': 'Sauvegarde créée',
  'backup.verified': 'Sauvegarde vérifiée',
  'backup.downloaded': 'Sauvegarde téléchargée',
  'backup.deleted': 'Sauvegarde supprimée',
  'backup.cleaned': 'Anciennes sauvegardes nettoyées',
  'backup.settings_updated': 'Planification des sauvegardes modifiée',
  'backup.restored': 'Sauvegarde restaurée',
  'material_list.created': 'Liste de matières créée',
  'material_list.updated': 'Liste de matières modifiée',
  'material_list.item_added': 'Article ajouté à une liste',
  'material_list.item_updated': 'Quantité modifiée dans une liste',
  'material_list.item_removed': 'Article retiré d’une liste',
  'material_list.cleared': 'Liste de matières vidée',
  'material_list.deleted': 'Liste de matières supprimée',
  'material_list.archived': 'Liste validée supprimée (archivée)',
  'material_list.submitted': 'Liste de matières soumise',
  'material_list.validated': 'Liste de matières validée',
  'material_list.rejected': 'Liste de matières retournée',
  'material_list.committee_updated': 'Commission modifiée',
  'material_list.exported': 'Liste de matières exportée',
  'building_project.created': 'Projet de bâtiments créé',
  'building_project.updated': 'Projet de bâtiments modifié',
  'building_project.deleted': 'Projet de bâtiments supprimé',
  'building_project.archived': 'Projet validé supprimé (archivé)',
  'building.created': 'Bâtiment créé',
  'building.updated': 'Bâtiment modifié',
  'building.deleted': 'Bâtiment supprimé',
  'building_project.submitted': 'Projet de bâtiments soumis',
  'building_project.validated': 'Projet de bâtiments validé',
  'building_project.rejected': 'Projet de bâtiments rejeté',
  'building_project.committee_updated': 'Commission modifiée (bâtiments)',
  'building_project.exported': 'Projet de bâtiments exporté',
}

export function auditLabel(action: string): string {
  return LABELS[action] ?? action
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'Africa/Porto-Novo',
  }).format(new Date(value))
}

export function auditDetails(details: Record<string, unknown> | null): string {
  if (!details) return ''
  return Object.entries(details)
    .filter(([key]) => key !== 'email_hash')
    .map(([key, value]) => `${key} : ${typeof value === 'object' ? JSON.stringify(value) : value}`)
    .join(' ; ')
}
