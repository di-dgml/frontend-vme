import { decideAccess } from '~/utils/navigation'

// Confort d’affichage uniquement : chaque action est de nouveau contrôlée par Laravel.
export default defineNuxtRouteMiddleware(async (to) => {
  const { user, load, exists } = useAuth()
  await load()
  const decision = decideAccess(
    user.value,
    {
      path: to.path,
      fullPath: to.fullPath,
      permission: to.meta.permission,
      feature: to.meta.feature,
    },
    exists,
  )
  if (decision === 403)
    return abortNavigation(createError({ statusCode: 403, message: 'Droits insuffisants.' }))
  if (decision === 404)
    return abortNavigation(createError({ statusCode: 404, message: 'Page introuvable.' }))
  if (decision) return navigateTo(decision, { replace: true })
})
