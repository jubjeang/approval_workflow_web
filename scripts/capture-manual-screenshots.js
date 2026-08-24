import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const root = process.cwd()
const chrome = process.env.MANUAL_BROWSER_PATH ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const baseUrl = 'http://localhost:86'
const apiBase = 'http://localhost:4003'
const appId = 3
const publicApprovalToken = 'B9F99307-9134-4B91-81B9-9C5A96CF306E'
let publicAcknowledgeToken = process.env.MANUAL_ACK_TOKEN || ''
const docsDir = path.join(root, 'docs', 'manual', 'screenshots')
const publicDir = path.join(root, 'public', 'manual', 'screenshots')
const tempDir = path.join(root, '.chrome-manual')

const readEnvValue = (filePath, key) => {
  if (!fs.existsSync(filePath)) return ''
  const line = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .find((entry) => entry.trim().startsWith(`${key}=`))
  if (!line) return ''
  return line.slice(line.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '')
}

const secret =
  process.env.JWT_SECRET || readEnvValue(path.join(root, '..', 'approval_workflow_api', '.env'), 'JWT_SECRET')

if (!secret) {
  throw new Error('JWT_SECRET is required. Set it in the environment or in ../approval_workflow_api/.env.')
}

const users = {
  requester: {
    user_id: 55,
    employee_id: 55,
    username: 'Sukanya.L',
    first_name: 'Sukanya',
    last_name: 'Lathikun',
    email: 'Sukanya.Lathikun@gfcs.co.th',
    department: 'IT',
    division_name: 'IT',
    app_id: appId,
    roles: ['Requester'],
    permissions: ['approval:comment', 'doc:cancel', 'doc:create', 'doc:edit_own', 'doc:view_own'],
  },
  approver: {
    user_id: 2,
    employee_id: 2,
    username: 'vrf.approver',
    first_name: 'IT_Manager',
    last_name: 'Manager',
    email: 'vrfapprover@guardforcecash.co.th',
    department: 'IT',
    division_name: 'IT',
    app_id: appId,
    roles: ['Approver'],
    permissions: ['approval:approve', 'approval:comment', 'approval:reject', 'doc:view_all', 'report:view'],
  },
  admin: {
    user_id: 1,
    employee_id: 1,
    username: 'nopphadol.p',
    first_name: 'Nopphadol',
    last_name: 'Phannaso',
    email: 'nopphadol.phannaso@gfcs.co.th',
    department: 'IT',
    division_name: 'IT',
    app_id: appId,
    roles: ['Admin'],
    permissions: [
      'approval:approve',
      'approval:comment',
      'approval:reject',
      'doc:cancel',
      'doc:create',
      'doc:edit_own',
      'doc:view_all',
      'doc:view_own',
      'report:view',
      'user:manage',
    ],
  },
}

const b64url = (value) =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

const signJwt = (payload) => {
  const now = Math.floor(Date.now() / 1000)
  const body = { ...payload, iat: now, exp: now + 8 * 60 * 60 }
  const data = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(body)}`
  const signature = crypto.createHmac('sha256', secret).update(data).digest('base64url')
  return `${data}.${signature}`
}

const quote = (value) => JSON.stringify(value)

const authScript = (userKey) => {
  const user = users[userKey]
  const token = signJwt(user)
  return [
    `localStorage.setItem('user', ${quote(JSON.stringify(user))});`,
    `localStorage.setItem('access_token', ${quote(token)});`,
    `localStorage.setItem('authToken', ${quote(token)});`,
  ].join('')
}

const sleepScript = (ms) => `await new Promise(r => setTimeout(r, ${ms}));`

const waitForSelectorScript = (selector, timeout = 12000) => `
  {
    const started = Date.now();
    while (Date.now() - started < ${timeout}) {
      const el = document.querySelector(${quote(selector)});
      if (el) break;
      await new Promise(r => setTimeout(r, 150));
    }
  }
`

const clickTextScript = (text, tag = 'button') => `
  {
    const el = [...document.querySelectorAll(${quote(tag)})]
      .find(node => (node.textContent || '').trim().includes(${quote(text)}));
    if (el) el.click();
  }
`

const openFirstRowScript = `
  {
    const openButton = [...document.querySelectorAll('button')]
      .find(node => /^(Open|Detail|View)$/i.test((node.textContent || '').trim()));
    if (openButton) {
      openButton.click();
    } else {
      const row = document.querySelector('tbody tr');
      if (row) row.click();
    }
  }
`

const resolveAcknowledgeToken = async () => {
  if (publicAcknowledgeToken) return publicAcknowledgeToken
  const apiRoot = path.join(root, '..', 'approval_workflow_api')
  const apiEnv = path.join(apiRoot, '.env')
  if (!fs.existsSync(apiEnv)) return ''

  const requireFromApi = createRequire(path.join(apiRoot, 'server.js'))
  const sql = requireFromApi('mssql')
  const config = {
    user: readEnvValue(apiEnv, 'DB_UN'),
    password: readEnvValue(apiEnv, 'DB_PW'),
    server: readEnvValue(apiEnv, 'DB_SERVER'),
    database: readEnvValue(apiEnv, 'DB_DATABASE'),
    options: { encrypt: false, trustServerCertificate: true, useUTC: false },
  }
  try {
    const pool = await sql.connect(config)
    const result = await pool.request().query(`
      SELECT TOP (1) AckToken
      FROM dbo.ApprovalFreeFormCc
      WHERE AckToken IS NOT NULL AND AckTokenExpiresAt > GETDATE()
      ORDER BY AckTokenExpiresAt DESC
    `)
    await pool.close()
    return String(result.recordset?.[0]?.AckToken || '')
  } catch (error) {
    console.warn(`Unable to locate a current acknowledgement token: ${error.message}`)
    return ''
  }
}

publicAcknowledgeToken = await resolveAcknowledgeToken()

const scenarios = [
  { file: '01-login.png', path: '/', wait: 2200, user: null },
  { file: '02-dashboard-requester.png', path: '/main', wait: 3500, user: 'requester' },
  { file: '03-dashboard-approver.png', path: '/main', wait: 3500, user: 'approver' },
  { file: '04-approval-requests.png', path: '/approvals', wait: 3500, user: 'requester' },
  { file: '15-document-type-picker.png', path: '/approvals/new', wait: 3500, user: 'requester' },
  {
    file: '05-create-document-modal.png',
    path: '/approvals',
    wait: 2600,
    user: 'requester',
    script: `${clickTextScript('Create Document')}${sleepScript(1200)}
      {
        const typeCard = document.querySelector('.picker-card');
        if (typeCard) typeCard.click();
      }
      ${sleepScript(2200)}`,
  },
  {
    file: '06-edit-returned-document.png',
    path: '/approvals',
    wait: 2600,
    user: 'requester',
    script: `
      {
        const search = document.querySelector('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
        if (search) {
          search.value = 'return';
          search.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      ${sleepScript(800)}
      {
        const editButton = [...document.querySelectorAll('button')]
          .find(node => /edit/i.test((node.textContent || '').trim()));
        if (editButton) editButton.click();
      }
      ${sleepScript(1600)}
    `,
  },
  { file: '07-pending-approvals.png', path: '/main/waiting', wait: 3500, user: 'admin' },
  {
    file: '08-pending-approval-detail.png',
    path: '/main/waiting',
    wait: 3000,
    user: 'admin',
    script: `${openFirstRowScript}${sleepScript(1800)}`,
  },
  { file: '09-approval-history.png', path: '/main/history', wait: 3500, user: 'admin' },
  {
    file: '10-history-detail.png',
    path: '/main/history',
    wait: 3000,
    user: 'admin',
    script: `${openFirstRowScript}${sleepScript(1800)}`,
  },
  {
    file: '11-public-approve.png',
    path: `/public/approve/${publicApprovalToken}`,
    wait: 3500,
    user: null,
  },
  { file: '12-template-list.png', path: '/admin/templates', wait: 3500, user: 'requester' },
  {
    file: '13-template-form.png',
    path: '/admin/templates',
    wait: 2600,
    user: 'requester',
    script: `${clickTextScript('Create Template')}${sleepScript(1800)}`,
  },
  { file: '14-user-management.png', path: '/admin/users', wait: 3600, user: 'admin' },
  {
    file: '22-user-organization-signature.png', path: '/admin/users', wait: 3600, user: 'admin',
    script: `${clickTextScript('Edit')}${sleepScript(1200)}
      {
        const body = document.querySelector('.modal-body');
        if (body) body.scrollTop = body.scrollHeight;
        const signature = document.querySelector('.signature-manage-row');
        if (signature) signature.scrollIntoView({ block: 'center' });
      }
      ${sleepScript(900)}`,
  },
  {
    file: '23-ad-user-sync.png', path: '/admin/users', wait: 3600, user: 'admin',
    script: `${clickTextScript('Sync from AD')}${sleepScript(3200)}`,
  },
  {
    file: '24-template-document-type-picker.png', path: '/admin/templates', wait: 2800, user: 'requester',
    script: `${clickTextScript('Create Template')}${sleepScript(1800)}`,
  },
  {
    file: '25-template-free-form.png', path: '/admin/templates', wait: 2800, user: 'requester',
    script: `${clickTextScript('Create Template')}${sleepScript(900)}
      {
        const cards = [...document.querySelectorAll('.picker-card')];
        const card = cards.find(node => /free\\s*form/i.test(node.textContent || '')) || cards[0];
        if (card) card.click();
      }
      ${sleepScript(2200)}`,
  },
  { file: '16-approver2-config.png', path: '/admin/approver2-config', wait: 3800, user: 'admin' },
  { file: '17-application-logs.png', path: '/admin/logs', wait: 3800, user: 'admin' },
  {
    file: '18-report-view.png',
    path: '/approvals',
    wait: 3500,
    user: 'requester',
    script: `
      {
        const search = document.querySelector('input[placeholder*="Search"]');
        if (search) {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(search, 'ADVANCE');
          search.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const searchButton = document.querySelector('.search-btn, button[aria-label="Search"]');
        if (searchButton) searchButton.click();
      }
      ${sleepScript(1800)}
      {
        const reportButton = document.querySelector('[title="Open report"], [aria-label="Open report"]');
        if (reportButton) reportButton.click();
      }
      ${sleepScript(3500)}
    `,
  },
  {
    file: '19-user-manual.png',
    path: '/main/manual',
    wait: 3000,
    user: 'requester',
  },
  {
    file: '21-attachments-security.png',
    path: '/approvals',
    wait: 2600,
    user: 'requester',
    script: `${clickTextScript('Create Document')}${sleepScript(1200)}
      {
        const typeCard = document.querySelector('.picker-card');
        if (typeCard) typeCard.click();
      }
      ${sleepScript(2200)}
      {
        const modalBody = document.querySelector('.modal-body');
        if (modalBody) modalBody.scrollTop = modalBody.scrollHeight;
        const attach = document.querySelector('.attach-section');
        if (attach) attach.scrollIntoView({ block: 'center' });
      }
      ${sleepScript(800)}`,
  },
  ...(publicAcknowledgeToken
    ? [{ file: '20-public-acknowledge.png', path: `/public/acknowledge/${publicAcknowledgeToken}`, wait: 3800, user: null }]
    : []),
]

const ensureApi = () => {
  try {
    execFileSync('curl.exe', ['-s', `${apiBase}/api/doc-types`], { stdio: 'pipe' })
  } catch {
    // Unauthorized is fine; this just verifies the server responds.
  }
}

const capture = (scenario) => {
  fs.mkdirSync(docsDir, { recursive: true })
  fs.mkdirSync(publicDir, { recursive: true })

  const docsPath = path.join(docsDir, scenario.file)
  const publicPath = path.join(publicDir, scenario.file)
  const scenarioTempDir = path.join(
    tempDir,
    `${path.parse(scenario.file).name}-${process.pid}-${Date.now()}`
  )
  const params = new URLSearchParams({
    path: scenario.path,
    wait: String(scenario.wait || 2500),
  })

  if (scenario.user) {
    const user = users[scenario.user]
    params.set('user', JSON.stringify(user))
    params.set('token', signJwt(user))
  }

  if (scenario.script) {
    params.set('script', scenario.script)
  }

  const args = [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-gpu-compositing',
    '--disable-features=Vulkan,DawnGraphiteCache',
    '--use-gl=swiftshader',
    '--hide-scrollbars',
    '--no-first-run',
    '--virtual-time-budget=15000',
    '--window-size=1440,1100',
    `--user-data-dir=${scenarioTempDir}`,
    `--screenshot=${docsPath}`,
    `${baseUrl}/manual-capture-token.html?${params.toString()}`,
  ]

  const result = spawnSync(chrome, args, { stdio: 'inherit' })
  if (result.status !== 0) {
    throw new Error(`Chrome capture failed for ${scenario.file}`)
  }

  fs.copyFileSync(docsPath, publicPath)
  console.log(`Captured ${scenario.file}`)
}

ensureApi()
const requestedFiles = new Set(
  String(process.env.MANUAL_CAPTURE_FILES || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
)
const selectedScenarios = requestedFiles.size
  ? scenarios.filter((scenario) => requestedFiles.has(scenario.file))
  : scenarios
for (const scenario of selectedScenarios) {
  capture(scenario)
}
