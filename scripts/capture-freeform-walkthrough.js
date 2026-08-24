import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'

const root = process.cwd()
const chrome = process.env.MANUAL_BROWSER_PATH ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const baseUrl = 'http://localhost:86'
const apiBase = 'http://localhost:4003'
const appId = 3
const docsDir = path.join(root, 'docs', 'freeform-walkthrough', 'screenshots')
const tempDir = path.join(root, '.chrome-manual')

const SUBJECT = 'FF-DEMO-2026: ขออนุมัติจัดซื้อ Antivirus License ประจำปี 2026'
const DETAILS_BOLD = 'หมายเหตุสำคัญ: '
const DETAILS_REST =
  'License เดิมหมดอายุสิ้นเดือนนี้ ขอเบิกต่ออายุให้ครบทุกเครื่องในแผนก IT เพื่อไม่ให้เกิดช่องโหว่ด้านความปลอดภัย'
const ITEM_DESC = 'Antivirus Endpoint Security License (Annual)'
const ITEM_QTY = '50'
const ITEM_PRICE = '350'
const ITEM_UNIT = 'License'
const ITEM_REMARK = 'ต่ออายุประจำปี'
const APPROVE_REMARK = 'ตรวจสอบแล้ว อนุมัติตามคำขอ'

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
    employee_id: '55',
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
    employee_id: '2',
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
const sleepScript = (ms) => `await new Promise(r => setTimeout(r, ${ms}));`

const clickTextScript = (text, tag = 'button') => `
  {
    const el = [...document.querySelectorAll(${quote(tag)})]
      .find(node => (node.textContent || '').trim().includes(${quote(text)}));
    if (el) el.click();
  }
`

const setValueScript = (selector, value) => `
  {
    const el = document.querySelector(${quote(selector)});
    if (el) {
      const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${quote(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
`

const findRowScript = (rowLabelPrefix) =>
  `[...document.querySelectorAll('.freeform-cc-row')].find(r => (r.querySelector('label')?.textContent || '').trim().startsWith(${quote(rowLabelPrefix)}))`

const searchAndPickScript = (rowLabelPrefix, searchText) => `
  {
    const row = ${findRowScript(rowLabelPrefix)};
    const input = row ? row.querySelector('.freeform-combobox input') : null;
    if (input) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, ${quote(searchText)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    }
  }
  ${sleepScript(900)}
  {
    const row = ${findRowScript(rowLabelPrefix)};
    const list = row ? row.querySelector('.freeform-search-results') : null;
    const item = list ? list.querySelectorAll('li')[0] : null;
    if (item) item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  }
  ${sleepScript(500)}
`

const stepOpenPickerAndSelectFreeForm = `
  ${clickTextScript('Create Document')}
  ${sleepScript(1000)}
  {
    const card = document.querySelector('.picker-card:not(.picker-card-disabled)');
    if (card) card.click();
  }
  ${sleepScript(1800)}
`

const stepFillHeader = `
  ${setValueScript('input[placeholder="Subject"]', SUBJECT)}
  { const el = document.querySelector('.freeform-urgency-options input[value="urgent"]'); if (el) el.click(); }
  ${sleepScript(500)}
`

const stepAddApprover = searchAndPickScript('Approver', 'IT_Manager')
const stepAddCc = searchAndPickScript('CC', 'Nopphadol')

const stepDetails = `
  { const editor = document.querySelector('.freeform-rich-editor'); if (editor) editor.focus(); }
  ${sleepScript(300)}
  { const btns = document.querySelectorAll('.freeform-editor-toolbar button'); if (btns[0]) btns[0].click(); }
  ${sleepScript(200)}
  { document.execCommand('insertText', false, ${quote(DETAILS_BOLD)}); }
  { const btns = document.querySelectorAll('.freeform-editor-toolbar button'); if (btns[0]) btns[0].click(); }
  ${sleepScript(200)}
  { document.execCommand('insertText', false, ${quote(DETAILS_REST)}); }
  ${sleepScript(500)}
`

const stepItem = `
  {
    const row = document.querySelector('.item-table tbody tr');
    if (row) {
      const inputs = row.querySelectorAll('input');
      const setNative = (el, val) => {
        const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      if (inputs[0]) setNative(inputs[0], ${quote(ITEM_DESC)});
      if (inputs[1]) setNative(inputs[1], ${quote(ITEM_QTY)});
      if (inputs[2]) setNative(inputs[2], ${quote(ITEM_PRICE)});
      if (inputs[3]) setNative(inputs[3], ${quote(ITEM_UNIT)});
      if (inputs[4]) setNative(inputs[4], ${quote(ITEM_REMARK)});
      if (inputs[2]) inputs[2].dispatchEvent(new Event('blur', { bubbles: true }));
      row.scrollIntoView({ block: 'center' });
    }
  }
  ${sleepScript(600)}
`

const stepScrollAttach = `
  { const el = document.querySelector('.attach-section'); if (el) el.scrollIntoView({ block: 'center' }); }
  ${sleepScript(400)}
`

const stepClickSubmit = `
  ${clickTextScript('Save & Submit')}
  ${sleepScript(900)}
`

const stepConfirmSubmit = `
  { const btn = document.querySelector('.notify-btn-primary'); if (btn) btn.click(); }
  ${sleepScript(3000)}
`

const openFirstMatchingRowScript = (searchText) => `
  {
    const search = document.querySelector('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
    if (search) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(search, ${quote(searchText)});
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  ${sleepScript(1000)}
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
  ${sleepScript(1800)}
`

const searchOnlyScript = (searchText) => `
  {
    const search = document.querySelector('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
    if (search) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(search, ${quote(searchText)});
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  ${sleepScript(1200)}
`

const stepFillRemarkAndClickApprove = `
  ${setValueScript('#approval-remark', APPROVE_REMARK)}
  ${clickTextScript('Approve')}
  ${sleepScript(900)}
`

let ffFormScript = ''
const buildStages = () => {
  const stages = []
  ffFormScript = stepOpenPickerAndSelectFreeForm
  stages.push({ file: '06-freeform-empty.png', script: ffFormScript, wait: 1000 })

  ffFormScript += stepFillHeader
  stages.push({ file: '07-freeform-header-filled.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepAddApprover
  stages.push({ file: '08-freeform-approver-added.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepAddCc
  stages.push({ file: '09-freeform-cc-added.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepDetails
  stages.push({ file: '10-freeform-details-filled.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepItem
  stages.push({ file: '11-freeform-item-filled.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepScrollAttach
  stages.push({ file: '12-freeform-attach-section.png', script: ffFormScript, wait: 600 })

  ffFormScript += stepClickSubmit
  stages.push({ file: '13-freeform-submit-confirm.png', script: ffFormScript, wait: 800 })

  ffFormScript += stepConfirmSubmit
  stages.push({ file: '14-freeform-submit-success.png', script: ffFormScript, wait: 800 })

  return stages
}

const formStages = buildStages()

const scenarios = [
  { file: '01-login.png', path: '/', wait: 2200, user: null },
  { file: '02-dashboard-requester.png', path: '/main', wait: 3200, user: 'requester' },
  { file: '03-approval-requests.png', path: '/approvals', wait: 3200, user: 'requester' },
  {
    file: '04-05-create-picker-freeform-lar-only.png',
    path: '/approvals',
    wait: 2600,
    user: 'requester',
    script: `${clickTextScript('Create Document')}${sleepScript(1400)}`,
  },
  ...formStages.map((stage) => ({
    file: stage.file,
    path: '/approvals',
    wait: stage.wait,
    user: 'requester',
    script: stage.script,
  })),
  {
    file: '15-requester-list-after-submit.png',
    path: '/approvals',
    wait: 3000,
    user: 'requester',
    script: searchOnlyScript('FF-DEMO-2026'),
  },
  {
    file: '16-approver-pending-list.png',
    path: '/main/waiting',
    wait: 3000,
    user: 'approver',
    script: searchOnlyScript('FF-DEMO-2026'),
  },
  {
    file: '17-approver-detail-view.png',
    path: '/main/waiting',
    wait: 3000,
    user: 'approver',
    script: openFirstMatchingRowScript('FF-DEMO-2026'),
  },
  {
    file: '18-approver-remark-and-approve-confirm.png',
    path: '/main/waiting',
    wait: 3000,
    user: 'approver',
    script: `${openFirstMatchingRowScript('FF-DEMO-2026')}${stepFillRemarkAndClickApprove}`,
  },
  {
    file: '19-approve-success.png',
    path: '/main/waiting',
    wait: 3000,
    user: 'approver',
    script: `${openFirstMatchingRowScript('FF-DEMO-2026')}${stepFillRemarkAndClickApprove}${stepConfirmSubmit}`,
  },
  {
    file: '20-approval-history-approved.png',
    path: '/main/history',
    wait: 3200,
    user: 'requester',
    script: searchOnlyScript('FF-DEMO-2026'),
  },
  {
    file: '21-history-detail-final.png',
    path: '/main/history',
    wait: 3200,
    user: 'requester',
    script: openFirstMatchingRowScript('FF-DEMO-2026'),
  },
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

  const docsPath = path.join(docsDir, scenario.file)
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
    '--virtual-time-budget=30000',
    '--window-size=1440,1100',
    `--user-data-dir=${scenarioTempDir}`,
    `--screenshot=${docsPath}`,
    `${baseUrl}/manual-capture-token.html?${params.toString()}`,
  ]

  const result = spawnSync(chrome, args, { stdio: 'inherit' })
  if (result.status !== 0) {
    throw new Error(`Chrome capture failed for ${scenario.file}`)
  }

  console.log(`Captured ${scenario.file}`)
}

ensureApi()
const requestedFiles = new Set(
  String(process.env.CAPTURE_FILES || '')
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
