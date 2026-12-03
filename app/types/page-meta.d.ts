import type { Feature, Permission } from './api'

declare module '#app' {
  interface PageMeta {
    /** Droit requis pour afficher la page ; le serveur le contrôle de toute façon. */
    permission?: Permission
    /** Module activable requis (fermé : page introuvable, comme côté serveur). */
    feature?: Feature
  }
}

export {}
