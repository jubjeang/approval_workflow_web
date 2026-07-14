import fs from 'node:fs'
import path from 'node:path'
import cp from 'node:child_process'

const root = process.cwd()
const outDir = path.join(root, 'docs', 'uat')
const screenshotsDir = path.join(outDir, 'screenshots')
const buildRoot = path.join(outDir, 'docx-build')
const outputFile = path.join(outDir, 'Approval-Workflow-IT-UAT-Update.docx')
const zipFile = `${outputFile}.zip`

let relCounter = 1
let docPrCounter = 1

const escapeXml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')

const pngSize = (buffer) => ({
  width: buffer.readUInt32BE(16),
  height: buffer.readUInt32BE(20),
})

const pxToEmu = (px) => Math.round(px * 9525)
const pageWidthEmu = 6.6 * 914400

const paragraph = (text, options = {}) => {
  const bold = options.bold ? '<w:b/>' : ''
  const color = options.color ? `<w:color w:val="${options.color}"/>` : ''
  const fontSize = options.size ? `<w:sz w:val="${options.size}"/><w:szCs w:val="${options.size}"/>` : ''
  const keepNext = options.keepNext ? '<w:keepNext/>' : ''
  const before = options.before ?? 0
  const after = options.after ?? 80
  const align = options.align ? `<w:jc w:val="${options.align}"/>` : ''
  return `
    <w:p>
      <w:pPr>
        ${keepNext}
        <w:spacing w:before="${before}" w:after="${after}"/>
        ${align}
      </w:pPr>
      <w:r>
        <w:rPr>${bold}${color}${fontSize}</w:rPr>
        <w:t xml:space="preserve">${escapeXml(text)}</w:t>
      </w:r>
    </w:p>
  `
}

const imageParagraph = (fileName, label, rels, mediaTargets) => {
  const buffer = fs.readFileSync(path.join(screenshotsDir, fileName))
  const { width, height } = pngSize(buffer)
  const ratio = Math.min(1, pageWidthEmu / pxToEmu(width))
  const cx = Math.round(pxToEmu(width) * ratio)
  const cy = Math.round(pxToEmu(height) * ratio)
  const relId = `rId${relCounter++}`
  const docPrId = docPrCounter++

  rels.push(
    `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${escapeXml(fileName)}"/>`
  )
  mediaTargets.push({ fileName, buffer })

  return `
    <w:p>
      <w:pPr><w:spacing w:before="80" w:after="160"/><w:jc w:val="center"/></w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <wp:extent cx="${cx}" cy="${cy}"/>
            <wp:docPr id="${docPrId}" name="${escapeXml(label)}"/>
            <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr><pic:cNvPr id="0" name="${escapeXml(label)}"/><pic:cNvPicPr/></pic:nvPicPr>
                  <pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
  `
}

const groups = [
  {
    title: 'Requester Role - Sukanya L.',
    items: [
      ['1', 'หน้า User manual: click content แล้วหัวข้อกระโดดจนมองไม่เห็นหมายเลขหัวข้อ', 'Fixed', 'ปรับ scroll offset ของหน้า User manual ให้เลื่อนแล้วเห็นเลขหัวข้อครบ', '01-user-manual.png'],
      ['2', 'คำเรียกผู้ขอ/ผู้อนุมัติในแต่ละหัวข้อไม่เป็นแนวเดียวกัน', 'Fixed', 'ปรับ label หน้า workflow ให้ใช้ภาษาอังกฤษและคำเรียกแบบเดียวกันตามหน้าจอระบบ', '02-approval-requests.png'],
      ['3', 'หน้า Approval Request: Status ภาษาอังกฤษปนไทยและใช้คำไม่เป็นทางการ', 'Fixed', 'ปรับ Document Status และ Approval Status ให้ normalize เป็น Approved / Returned / Waiting for Approval / In Progress', '02-approval-requests.png'],
      ['4', 'User ไม่มีหน้าจัดการ Account ของตัวเองใช่หรือไม่', 'Clarified', 'ระบบมีการจัดการผู้ใช้ฝั่ง admin; requester ไม่มีหน้าจัดการ account ตัวเองใน scope ปัจจุบัน', '03-dashboard-requester.png'],
      ['5', 'กด Save Draft ครั้งแรกไม่มีข้อความแจ้งเตือนทันที จึงกดซ้ำจนรายการซ้ำ', 'Fixed', 'เพิ่ม submitting state เพื่อ disable ปุ่มระหว่างบันทึก และแสดงผลหลังบันทึกชัดเจน', '02-approval-requests.png'],
      ['6', 'ชื่อไฟล์ที่ upload ถูกตั้งใหม่ ทำให้ไม่ทราบว่าเป็นเอกสารอะไร', 'Fixed', 'ปรับให้หน้าเว็บแสดงชื่อไฟล์ต้นฉบับ โดยซ่อน prefix timestamp/random ของระบบ', '02-approval-requests.png'],
      ['7', 'เวลาที่บันทึกหน้า Approval History ไม่ถูกต้อง', 'Fixed', 'ปรับ parse/display datetime ให้แสดงโซนเวลา Asia/Bangkok ถูกต้อง', '05-approval-history.png'],
      ['8', 'ไม่มี Auto Email มาที่ Approver', 'Partial', 'ปรับ backend ให้ค้น approver จาก role/department และสร้าง email body/link ถูกต้องแล้ว แต่ SMTP relay ยังปิด connection ระหว่างทดสอบ', '07-public-approve.png'],
      ['9', 'หน้า Approval History: Status ภาษาอังกฤษปนไทยและใช้คำไม่เป็นทางการ', 'Fixed', 'ปรับ status ที่ history ให้ normalize เป็นคำมาตรฐาน', '05-approval-history.png'],
    ],
  },
  {
    title: 'Approver Role - vrfapprover@guardforcecash.co.th',
    items: [
      ['10', 'Pending Approvals Status อังกฤษปนไทย/ซ้ำ และไม่มีคอลัมน์ Status', 'Fixed', 'เพิ่มคอลัมน์ Status และแยก filter ไม่ให้ step name ปน status', '04-pending-approvals.png'],
      ['11', 'Return alert ขึ้น Approve แทน Return', 'Fixed', 'ปรับข้อความหลัง return เป็น Return to Requestor successfully', '04-pending-approvals.png'],
      ['12', 'Approval History Status อังกฤษปนไทย/ไม่เป็นทางการ/ซ้ำ', 'Fixed', 'ปรับคอลัมน์ Status และ normalize คำแสดงผล', '05-approval-history.png'],
      ['13', 'เอกสาร N-202605-02 ถูก return แล้ว requester ส่งใหม่ แต่ dashboard approver ไม่เห็น pending item', 'Fixed', 'แก้ stored procedure ให้ pending approvals query ตาม workflow/role/department และ dedupe รายการถูกต้อง', '04-pending-approvals.png'],
    ],
  },
  {
    title: 'Secretary Director Role - security.approver01',
    items: [
      ['14', 'Pending Approvals Status mixed/no Status column', 'Fixed', 'ใช้ logic เดียวกับ Pending Approvals ทุก role: เพิ่ม Status และ normalize คำ', '04-pending-approvals.png'],
      ['15', 'Approval History Status mixed/duplicate', 'Fixed', 'ใช้ display status มาตรฐานเดียวกันทั้งระบบ', '05-approval-history.png'],
    ],
  },
  {
    title: 'Director Role - security.approver02',
    items: [
      ['16', 'Pending Approvals Status mixed/no Status column', 'Fixed', 'ใช้ logic เดียวกับ Pending Approvals ทุก role: เพิ่ม Status และ normalize คำ', '04-pending-approvals.png'],
      ['17', 'Approval History Status mixed/duplicate', 'Fixed', 'ใช้ display status มาตรฐานเดียวกันทั้งระบบ', '05-approval-history.png'],
      ['18', 'System time incorrect', 'Fixed', 'ปรับ datetime parsing/display เป็น Asia/Bangkok', '05-approval-history.png'],
    ],
  },
  {
    title: 'CFO Role - vrf.suverify',
    items: [
      ['19', 'Pending Approvals Status mixed/no Status column', 'Fixed', 'ใช้ logic เดียวกับ Pending Approvals ทุก role: เพิ่ม Status และ normalize คำ', '04-pending-approvals.png'],
      ['20', 'Approval History Status mixed', 'Fixed', 'ใช้ display status มาตรฐานเดียวกันทั้งระบบ', '05-approval-history.png'],
      ['21', 'Time incorrect', 'Fixed', 'ปรับ datetime parsing/display เป็น Asia/Bangkok', '05-approval-history.png'],
    ],
  },
  {
    title: 'CEO Role - vrf.sumanager',
    items: [
      ['22', 'Pending Approvals Status mixed/no Status column', 'Fixed', 'ใช้ logic เดียวกับ Pending Approvals ทุก role: เพิ่ม Status และ normalize คำ', '04-pending-approvals.png'],
      ['23', 'Approval History Status mixed', 'Fixed', 'ใช้ display status มาตรฐานเดียวกันทั้งระบบ', '05-approval-history.png'],
      ['24', 'Time incorrect', 'Fixed', 'ปรับ datetime parsing/display เป็น Asia/Bangkok', '05-approval-history.png'],
    ],
  },
  {
    title: 'Accounting Manager Role - vrf.guard',
    items: [
      ['25', 'Approval History Status duplicate', 'Fixed', 'ปรับ query/filter และ display status ไม่ให้ค่าซ้ำ/ปน step name', '05-approval-history.png'],
      ['26', 'Time incorrect', 'Fixed', 'ปรับ datetime parsing/display เป็น Asia/Bangkok', '05-approval-history.png'],
      ['27', 'Auto mail time incorrect every step', 'Partial', 'ปรับ format เวลาใน backend เป็น Asia/Bangkok แล้ว แต่ SMTP relay ยังปิด connection ระหว่างทดสอบส่งจริง', '07-public-approve.png'],
    ],
  },
  {
    title: 'Purchasing Manager Role - security.requestor',
    items: [
      ['28', 'Pending Approvals no Status column', 'Fixed', 'เพิ่มคอลัมน์ Status ใน Pending Approvals', '04-pending-approvals.png'],
      ['29', 'Approval History Status duplicate', 'Fixed', 'ปรับ display status ไม่ให้ซ้ำและใช้คำมาตรฐาน', '05-approval-history.png'],
      ['30', 'Time incorrect', 'Fixed', 'ปรับ datetime parsing/display เป็น Asia/Bangkok', '05-approval-history.png'],
    ],
  },
]

const summaryScreenshots = [
  ['01-user-manual.png', 'User Manual scroll position'],
  ['02-approval-requests.png', 'Approval Requests status and file display'],
  ['03-dashboard-requester.png', 'Requester dashboard'],
  ['04-pending-approvals.png', 'Pending Approvals status column'],
  ['05-approval-history.png', 'Approval History status and time'],
  ['06-dashboard-approver.png', 'Approver dashboard'],
  ['07-public-approve.png', 'Public approval page / email link target'],
]

const buildBody = (rels, mediaTargets) => {
  const body = []
  body.push(paragraph('Approval Workflow IT UAT - Update Result', { size: 34, bold: true, color: '135C31', after: 120 }))
  body.push(paragraph(`Updated from UAT document and current project verification on ${new Date().toISOString().slice(0, 10)}.`, { size: 20, color: '45685A', after: 220 }))
  body.push(paragraph('Summary', { size: 28, bold: true, color: '135C31', before: 180, after: 100 }))
  body.push(paragraph('Fixed: 27 items. Partial: 2 email-related items pending SMTP relay verification. Clarified: 1 account-management scope item.', { size: 22, after: 160 }))

  for (const group of groups) {
    body.push(paragraph(group.title, { size: 26, bold: true, color: '135C31', before: 220, after: 100, keepNext: true }))
    for (const [no, issue, status, update, image] of group.items) {
      body.push(paragraph(`${no}. [${status}] ${issue}`, { size: 22, bold: true, before: 80, after: 60 }))
      body.push(paragraph(`Update: ${update}`, { size: 21, after: 40 }))
      body.push(paragraph(`Evidence: ${image}`, { size: 19, color: '5A7A6B', after: 100 }))
    }
  }

  body.push(paragraph('Captured Screens', { size: 28, bold: true, color: '135C31', before: 260, after: 120 }))
  for (const [fileName, caption] of summaryScreenshots) {
    body.push(paragraph(caption, { size: 22, bold: true, align: 'center', before: 120, after: 60 }))
    body.push(imageParagraph(fileName, caption, rels, mediaTargets))
  }
  return body.join('\n')
}

const documentXml = (bodyXml) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document
  xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas"
  xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
  xmlns:v="urn:schemas-microsoft-com:vml"
  xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:w10="urn:schemas-microsoft-com:office:word"
  xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"
  xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"
  xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk"
  xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml"
  xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
  mc:Ignorable="w14 wp14">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>
`

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Tahoma" w:cs="Tahoma"/>
      <w:sz w:val="22"/>
      <w:szCs w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>
`

const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"
  xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Microsoft Office Word</Application>
</Properties>
`

const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:dcmitype="http://purl.org/dc/dcmitype/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Approval Workflow IT UAT - Update Result</dc:title>
  <dc:creator>Codex</dc:creator>
  <cp:lastModifiedBy>Codex</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:modified>
</cp:coreProperties>
`

const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>
`

const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>
`

const requiredScreenshots = summaryScreenshots.map(([fileName]) => path.join(screenshotsDir, fileName))
for (const filePath of requiredScreenshots) {
  if (!fs.existsSync(filePath)) throw new Error(`Missing screenshot: ${filePath}`)
}

const rels = ['<Relationship Id="rStyle" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>']
const mediaTargets = []
const bodyXml = buildBody(rels, mediaTargets)

fs.rmSync(buildRoot, { recursive: true, force: true })
fs.mkdirSync(path.join(buildRoot, '_rels'), { recursive: true })
fs.mkdirSync(path.join(buildRoot, 'docProps'), { recursive: true })
fs.mkdirSync(path.join(buildRoot, 'word', '_rels'), { recursive: true })
fs.mkdirSync(path.join(buildRoot, 'word', 'media'), { recursive: true })

fs.writeFileSync(path.join(buildRoot, '[Content_Types].xml'), contentTypesXml)
fs.writeFileSync(path.join(buildRoot, '_rels', '.rels'), rootRelsXml)
fs.writeFileSync(path.join(buildRoot, 'docProps', 'app.xml'), appXml)
fs.writeFileSync(path.join(buildRoot, 'docProps', 'core.xml'), coreXml)
fs.writeFileSync(path.join(buildRoot, 'word', 'styles.xml'), stylesXml)
fs.writeFileSync(path.join(buildRoot, 'word', 'document.xml'), documentXml(bodyXml))
fs.writeFileSync(
  path.join(buildRoot, 'word', '_rels', 'document.xml.rels'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join('\n  ')}
</Relationships>
`
)

for (const { fileName, buffer } of mediaTargets) {
  fs.writeFileSync(path.join(buildRoot, 'word', 'media', fileName), buffer)
}

fs.rmSync(outputFile, { force: true })
fs.rmSync(zipFile, { force: true })
cp.execFileSync('powershell.exe', ['-NoProfile', '-Command', `Compress-Archive -Path '${buildRoot}\\*' -DestinationPath '${zipFile}' -Force`], {
  stdio: 'inherit',
})
fs.renameSync(zipFile, outputFile)

console.log(outputFile)
