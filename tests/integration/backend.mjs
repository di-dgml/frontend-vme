// Recette HTTP réelle via le relais Nuxt. Réservée à l’instance locale de recette.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const base = process.env.VME_ACCEPTANCE_URL || 'http://127.0.0.1:4280'
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
  throw new Error('Recette limitée à localhost.')
const runtime = resolve(process.cwd(), '../.runtime')
const accounts = JSON.parse(readFileSync(resolve(runtime, 'acceptance-accounts.json'), 'utf8'))
const report = []
const state = { started_at: new Date().toISOString(), backend: 'di-dgml/vme:refonte-backend', base }
const suffix = Date.now().toString()
const members = [{ last_name: 'RECETTE', first_names: 'Locale', title: 'Président' }]

class Client {
  cookies = new Map()
  async raw(path, options = {}) {
    const headers = {
      Accept: 'application/json',
      Origin: base,
      Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      ...options.headers,
    }
    const response = await fetch(base + '/api' + path, { ...options, headers, redirect: 'manual' })
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0],
        at = pair.indexOf('=')
      this.cookies.set(pair.slice(0, at), pair.slice(at + 1))
    }
    return response
  }
  async request(method, path, body, expected = 200) {
    const headers = {}
    if (method !== 'GET') {
      const csrf = await this.raw('/csrf')
      assert.equal(csrf.status, 200, 'CSRF disponible')
      headers['X-CSRF-TOKEN'] = (await csrf.json()).token
    }
    const isForm = body instanceof FormData
    if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
    const response = await this.raw(path, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
    const contentType = response.headers.get('content-type') || ''
    const data = contentType.includes('json')
      ? await response.json()
      : Buffer.from(await response.arrayBuffer())
    if (response.status === 429) {
      const seconds = Math.min(60, Number(response.headers.get('retry-after') || 60))
      console.log(`Limite de débit respectée : attente ${seconds}s pour ${path}`)
      await new Promise((done) => setTimeout(done, (seconds + 1) * 1000))
      return this.request(method, path, body, expected)
    }
    assert.ok(
      (Array.isArray(expected) ? expected : [expected]).includes(response.status),
      `${method} ${path} : ${response.status}, attendu ${expected}. ${data.message || ''} ${JSON.stringify(data.errors || {})}`,
    )
    report.push({ method, path, status: response.status })
    return data
  }
  async login(account) {
    const answer = await this.request('POST', '/login', {
      email: account.email,
      password: account.password,
    })
    assert.equal(answer.data.id, account.id)
    if (account.roles.length > 1)
      await this.request('PUT', '/me/active-role', { role: account.roles[0] })
    return this
  }
}

async function run() {
  const guest = new Client()
  await guest.request('GET', '/me', undefined, 401)
  const unprotected = await guest.raw('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: accounts.admin.email, password: accounts.admin.password }),
  })
  assert.equal(unprotected.status, 419, 'Une connexion sans CSRF est refusée')
  const admin = await new Client().login(accounts.admin)
  const operator = await new Client().login(accounts.matieres)
  const validator = await new Client().login(accounts.validation_matieres)
  const builder = await new Client().login(accounts.batiments)
  const buildingValidator = await new Client().login(accounts.validation_batiments)
  await operator.request('GET', '/admin/users', undefined, 403)
  await operator.request('PUT', '/me/active-role', { role: 'administrateur' }, 422)
  await admin.request('GET', '/admin/roles')
  const section = (
    await admin.request(
      'POST',
      '/admin/sections',
      { sigle: `REC-${suffix}`, name: `Section nationale de recette ${suffix}` },
      201,
    )
  ).data
  state.section = section.id
  const unit = (
    await admin.request(
      'POST',
      '/admin/units',
      {
        section_id: section.id,
        sigle: `UA-${suffix}`,
        name: `Unité administrative de recette ${suffix}`,
      },
      201,
    )
  ).data
  state.unit = unit.id
  const articleBody = {
    family: 'Mobilier de bureau',
    description: `Bureau de recette ${suffix}`,
    unit: 'Unité',
    lower_price: 500,
    upper_price: 1000,
    year: new Date().getFullYear(),
  }
  const article = (await admin.request('POST', '/admin/articles', articleBody, 201)).data
  state.article = article.id
  await admin.request('PUT', `/admin/articles/${article.id}`, {
    ...articleBody,
    code: article.code,
    description: `Bureau contrôlé ${suffix}`,
  })
  const listBody = { name: `Matières - recette ${suffix}`, administrative_unit_id: unit.id }
  const material = (await operator.request('POST', '/material-lists', listBody, 201)).data
  await operator.request(
    'POST',
    `/material-lists/${material.id}/items`,
    { article_id: article.id, quantity: 0 },
    422,
  )
  let listed = (
    await operator.request('POST', `/material-lists/${material.id}/items`, {
      article_id: article.id,
      quantity: 2,
    })
  ).data
  assert.equal(listed.total_amount, '2000')
  const items = (await operator.request('GET', `/material-lists/${material.id}/items`)).data
  listed = (
    await operator.request('PUT', `/material-lists/${material.id}/items/${items[0].id}`, {
      quantity: 3,
      version: listed.version,
    })
  ).data
  assert.equal(listed.total_amount, '3000')
  await operator.request('POST', `/material-lists/${material.id}/submit`, { members })
  const validated = (await validator.request('POST', `/material-lists/${material.id}/validate`, {}))
    .data
  assert.equal(validated.status, 'validated')
  assert.ok(validated.reference_number)
  state.material_validated = material.id
  await operator.request('PUT', `/material-lists/${material.id}`, listBody, 403)
  for (const format of ['csv', 'pdf']) {
    const exported = await admin.request(
      'GET',
      `/admin/material-lists/${material.id}/export?format=${format}`,
    )
    assert.ok(Buffer.isBuffer(exported) && exported.length > 20, `Export matières ${format}`)
  }
  const draft = (
    await operator.request(
      'POST',
      '/material-lists',
      { ...listBody, name: `Matières en cours ${suffix}` },
      201,
    )
  ).data
  await operator.request('POST', `/material-lists/${draft.id}/items`, {
    article_id: article.id,
    quantity: 1,
  })
  state.material_draft = draft.id
  const rejected = (
    await operator.request(
      'POST',
      '/material-lists',
      { ...listBody, name: `Matières refusées ${suffix}` },
      201,
    )
  ).data
  await operator.request('POST', `/material-lists/${rejected.id}/items`, {
    article_id: article.id,
    quantity: 1,
  })
  await operator.request('POST', `/material-lists/${rejected.id}/submit`, { members })
  const refusal = await validator.request('POST', `/material-lists/${rejected.id}/reject`, {
    reason: 'Pièces justificatives à compléter pour la recette.',
  })
  assert.equal(refusal.data.status, 'refused')
  state.material_refused = rejected.id
  const projectBody = { name: `Bâtiments - recette ${suffix}`, administrative_unit_id: unit.id }
  const project = (await builder.request('POST', '/building-projects', projectBody, 201)).data
  const buildingBody = {
    building_project_id: project.id,
    administrative_unit_id: unit.id,
    title: 'Bâtiment de recette',
    area: '100',
    construction_year: 2000,
    evaluation_year: 2020,
    mode: 'trades',
    numerator: 1,
    denominator: 100,
    trades: Array(7).fill(1000000),
  }
  const preview = (await builder.request('POST', '/buildings/preview', buildingBody)).data
  assert.equal(preview.intrinsic_value, '5600000')
  const building = (await builder.request('POST', '/buildings', buildingBody, 201)).data
  assert.equal(building.intrinsic_value, preview.intrinsic_value)
  state.building_validated = building.id
  await builder.request('POST', `/building-projects/${project.id}/submit`, { members })
  assert.equal(
    (await buildingValidator.request('POST', `/building-projects/${project.id}/validate`, {})).data
      .status,
    'validated',
  )
  state.project_validated = project.id
  for (const format of ['csv', 'pdf']) {
    const exported = await admin.request(
      'GET',
      `/admin/building-projects/${project.id}/export?format=${format}`,
    )
    assert.ok(Buffer.isBuffer(exported) && exported.length > 20, `Export bâtiments ${format}`)
  }
  const projectDraft = (
    await builder.request(
      'POST',
      '/building-projects',
      { ...projectBody, name: `Bâtiments en cours ${suffix}` },
      201,
    )
  ).data
  state.project_draft = projectDraft.id
  state.building_draft = (
    await builder.request(
      'POST',
      '/buildings',
      { ...buildingBody, building_project_id: projectDraft.id, title: 'Bâtiment à modifier' },
      201,
    )
  ).data.id
  const contractBody = {
    reference: `BAIL-${suffix}`,
    last_name: 'RECETTE',
    first_name: 'Locale',
    object: 'Bail de recette locale',
    effective_date: '2026-01-01',
  }
  const contract = (await admin.request('POST', '/admin/contracts', contractBody, 201)).data
  state.contract = contract.id
  await admin.request('PUT', `/admin/contracts/${contract.id}`, {
    ...contractBody,
    object: 'Bail vérifié par recette',
  })
  const invoiceBody = {
    contract_id: contract.id,
    year: 2026,
    period: 'T1',
    number: `FAC-${suffix}`,
    invoice_date: '2026-03-01',
    amount: '150000',
  }
  const invoice = (await admin.request('POST', '/admin/invoices', invoiceBody, 201)).data
  await admin.request('POST', `/admin/invoices/${invoice.id}/validate`, {})
  await admin.request('PUT', `/admin/invoices/${invoice.id}`, invoiceBody, 403)
  state.invoice_draft = (
    await admin.request(
      'POST',
      '/admin/invoices',
      { ...invoiceBody, period: 'T2', number: `FAC2-${suffix}` },
      201,
    )
  ).data.id
  for (const format of ['csv', 'pdf'])
    assert.ok((await admin.request('GET', `/admin/invoices/export?format=${format}`)).length > 20)
  const userBody = {
    last_name: 'RECETTE',
    first_name: 'Compte créé',
    email: `compte-${suffix}@example.test`,
    gender: 'Féminin',
    roles: ['operateur_saisie_vm'],
  }
  const createdUser = (await admin.request('POST', '/admin/users', userBody, 201)).data
  state.user = createdUser.id
  await admin.request('PUT', `/admin/users/${createdUser.id}`, {
    ...userBody,
    roles: ['operateur_saisie_vm', 'operateur_validation_vm'],
  })
  await admin.request('POST', `/admin/users/${createdUser.id}/suspend`, {})
  await admin.request('POST', `/admin/users/${createdUser.id}/reactivate`, {})
  await admin.request('PUT', '/me', {
    last_name: 'RECETTE',
    first_name: 'Administrateur local',
    email: accounts.admin.email,
    gender: 'Masculin',
  })
  for (const path of [
    '/admin/dashboard',
    '/admin/users',
    '/admin/sections',
    '/admin/articles',
    '/admin/material-lists',
    '/admin/building-projects',
    '/admin/contracts',
    '/admin/invoices',
    '/admin/audit-events',
    '/admin/backups',
    '/notifications',
    '/notifications/unread-count',
  ])
    await admin.request('GET', path)
  const notifications = await operator.request('GET', '/notifications')
  assert.ok(notifications.data.length > 0, 'Notifications métier persistées par Laravel')
  await operator.request('POST', '/notifications/read-all', {})
  assert.equal((await operator.request('GET', '/notifications/unread-count')).unread, 0)
  const csv = new FormData()
  csv.set('type', 'repertoire')
  csv.set('year', '2026')
  csv.set(
    'file',
    new Blob(
      [
        `Code;Famille;Désignations;Unité de mesure;BI;BS\nREC-${suffix};Mobilier;Chaise importée ${suffix};Unité;1000;2000\n`,
      ],
      { type: 'text/csv' },
    ),
    'recette.csv',
  )
  state.article_import = (await admin.request('POST', '/admin/article-imports', csv, 202)).data.id
  const backupResponse = await admin.request('POST', '/admin/backups', {}, [200, 202])
  state.backup_requested = true
  state.backup = backupResponse.data.id
  state.backup_message = backupResponse.message
  let imported, backup
  for (let attempt = 0; attempt < 30; attempt++) {
    imported = (await admin.request('GET', `/admin/article-imports/${state.article_import}`)).data
    backup = (await admin.request('GET', '/admin/backups')).data.find(
      (row) => row.id === state.backup,
    )
    if (imported.finished && ['ready', 'failed'].includes(backup?.status)) break
    await new Promise((done) => setTimeout(done, 1000))
  }
  assert.equal(imported.status, 'completed', imported.message)
  assert.equal(imported.imported, 1)
  assert.equal(backup?.status, 'ready', backup?.error)
  const verified = (await admin.request('POST', `/admin/backups/${state.backup}/verify`, {})).data
  assert.ok(verified.verified_at)
  const archive = await admin.request('GET', `/admin/backups/${state.backup}/download`)
  assert.ok(Buffer.isBuffer(archive) && archive.length > 100)
  assert.equal(archive.subarray(0, 6).toString(), 'VMEBK1')
  state.import_completed = true
  state.backup_verified = true
  state.completed_at = new Date().toISOString()
  console.log(`Recette HTTP : ${report.length} réponses contrôlées via Nuxt et Laravel.`)
}

try {
  await run()
} catch (error) {
  state.error = error.message
  process.exitCode = 1
  console.error(error.message)
} finally {
  writeFileSync(resolve(runtime, 'acceptance-state.json'), JSON.stringify(state, null, 2))
  writeFileSync(
    resolve(runtime, 'acceptance-http-report.json'),
    JSON.stringify({ state, checks: report }, null, 2),
  )
}
