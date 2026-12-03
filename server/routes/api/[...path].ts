// Relais vers Laravel : le navigateur ne connaît qu’une origine, les cookies restent HttpOnly.
// Laravel sur un autre hôte (O2Switch) : la clé partagée prouve que l’appel vient de ce relais.
export default defineEventHandler((event) => {
  const { apiOrigin, apiProxyKey } = useRuntimeConfig(event)
  return proxyRequest(event, apiOrigin.replace(/\/$/, '') + event.path, {
    // Placé en dernier : remplace toute valeur envoyée par le navigateur.
    headers: { 'x-vme-proxy-key': apiProxyKey || '' },
    fetchOptions: { redirect: 'manual' },
    onResponse: (current) => removeResponseHeader(current, 'x-powered-by'),
  })
})
