import fs from 'node:fs'
import path from 'node:path'
import { manualContent } from '../src/content/manualContent.js'

const root = process.cwd()
const screenshotsDir = path.join(root, 'docs', 'manual', 'screenshots')
const buildRoot = path.join(root, 'docs', 'manual', 'build')
const docsOutputDir = path.join(root, 'docs', 'manual', 'output')
const publicOutputDir = path.join(root, 'public', 'manual', 'output')

const figureFiles = {
  '/manual/screenshots/01-login.png': '01-login.png',
  '/manual/screenshots/02-dashboard-requester.png': '02-dashboard-requester.png',
  '/manual/screenshots/03-dashboard-approver.png': '03-dashboard-approver.png',
  '/manual/screenshots/04-approval-requests.png': '04-approval-requests.png',
  '/manual/screenshots/05-create-document-modal.png': '05-create-document-modal.png',
  '/manual/screenshots/06-edit-returned-document.png': '06-edit-returned-document.png',
  '/manual/screenshots/07-pending-approvals.png': '07-pending-approvals.png',
  '/manual/screenshots/08-pending-approval-detail.png': '08-pending-approval-detail.png',
  '/manual/screenshots/09-approval-history.png': '09-approval-history.png',
  '/manual/screenshots/10-history-detail.png': '10-history-detail.png',
  '/manual/screenshots/11-public-approve.png': '11-public-approve.png',
  '/manual/screenshots/12-template-list.png': '12-template-list.png',
  '/manual/screenshots/13-template-form.png': '13-template-form.png',
  '/manual/screenshots/14-user-management.png': '14-user-management.png',
  '/manual/screenshots/15-document-type-picker.png': '15-document-type-picker.png',
  '/manual/screenshots/16-approver2-config.png': '16-approver2-config.png',
  '/manual/screenshots/17-application-logs.png': '17-application-logs.png',
  '/manual/screenshots/18-report-view.png': '18-report-view.png',
  '/manual/screenshots/19-user-manual.png': '19-user-manual.png',
  '/manual/screenshots/20-public-acknowledge.png': '20-public-acknowledge.png',
  '/manual/screenshots/21-attachments-security.png': '21-attachments-security.png',
  '/manual/screenshots/22-user-organization-signature.png': '22-user-organization-signature.png',
  '/manual/screenshots/23-ad-user-sync.png': '23-ad-user-sync.png',
  '/manual/screenshots/24-template-document-type-picker.png': '24-template-document-type-picker.png',
  '/manual/screenshots/25-template-free-form.png': '25-template-free-form.png',
}

const manuals = {
  th: {
    output: 'Approval-Workflow-System-User-Manual-TH',
    ...manualContent.th,
  },
  en: {
    output: 'Approval-Workflow-System-User-Manual-EN',
    ...manualContent.en,
  },
}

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
const pageWidthEmu = 6.4 * 914400

const paragraph = (text, options = {}) => {
  const escaped = escapeXml(text)
  const fontSize = options.size ? `<w:sz w:val="${options.size}"/><w:szCs w:val="${options.size}"/>` : ''
  const bold = options.bold ? '<w:b/>' : ''
  const color = options.color ? `<w:color w:val="${options.color}"/>` : ''
  const keepNext = options.keepNext ? '<w:keepNext/>' : ''
  const spacingBefore = options.before != null ? `<w:spacing w:before="${options.before}" w:after="${options.after ?? 120}"/>` : ''
  const spacingFallback = options.before == null && options.after != null ? `<w:spacing w:after="${options.after}"/>` : ''
  const jc = options.align ? `<w:jc w:val="${options.align}"/>` : ''
  return `
    <w:p>
      <w:pPr>
        ${keepNext}
        ${spacingBefore || spacingFallback}
        ${jc}
      </w:pPr>
      <w:r>
        <w:rPr>
          ${bold}
          ${fontSize}
          ${color}
        </w:rPr>
        <w:t xml:space="preserve">${escaped}</w:t>
      </w:r>
    </w:p>
  `
}

const blankParagraph = (after = 80) => `
  <w:p>
    <w:pPr><w:spacing w:after="${after}"/></w:pPr>
  </w:p>
`

const crcTable = new Uint32Array(256)
for (let i = 0; i < 256; i += 1) {
  let c = i
  for (let j = 0; j < 8; j += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  crcTable[i] = c >>> 0
}

const crc32 = (buffer) => {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

const dosDateTime = (date = new Date()) => {
  const year = Math.max(1980, date.getFullYear())
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  return { dosTime, dosDate }
}

const listFiles = (dir, prefix = '') => {
  const entries = []
  for (const name of fs.readdirSync(dir)) {
    const absolute = path.join(dir, name)
    const relative = prefix ? `${prefix}/${name}` : name
    const stat = fs.statSync(absolute)
    if (stat.isDirectory()) {
      entries.push(...listFiles(absolute, relative))
    } else {
      entries.push({ absolute, relative })
    }
  }
  return entries
}

const buildZip = (sourceDir, outputFile) => {
  const localParts = []
  const centralParts = []
  const files = listFiles(sourceDir)
  const { dosTime, dosDate } = dosDateTime()
  let offset = 0

  for (const file of files) {
    const nameBuffer = Buffer.from(file.relative.replaceAll('\\', '/'), 'utf8')
    const data = fs.readFileSync(file.absolute)
    const crc = crc32(data)

    const localHeader = Buffer.alloc(30)
    localHeader.writeUInt32LE(0x04034b50, 0)
    localHeader.writeUInt16LE(20, 4)
    localHeader.writeUInt16LE(0x0800, 6)
    localHeader.writeUInt16LE(0, 8)
    localHeader.writeUInt16LE(dosTime, 10)
    localHeader.writeUInt16LE(dosDate, 12)
    localHeader.writeUInt32LE(crc, 14)
    localHeader.writeUInt32LE(data.length, 18)
    localHeader.writeUInt32LE(data.length, 22)
    localHeader.writeUInt16LE(nameBuffer.length, 26)
    localHeader.writeUInt16LE(0, 28)
    localParts.push(localHeader, nameBuffer, data)

    const centralHeader = Buffer.alloc(46)
    centralHeader.writeUInt32LE(0x02014b50, 0)
    centralHeader.writeUInt16LE(20, 4)
    centralHeader.writeUInt16LE(20, 6)
    centralHeader.writeUInt16LE(0x0800, 8)
    centralHeader.writeUInt16LE(0, 10)
    centralHeader.writeUInt16LE(dosTime, 12)
    centralHeader.writeUInt16LE(dosDate, 14)
    centralHeader.writeUInt32LE(crc, 16)
    centralHeader.writeUInt32LE(data.length, 20)
    centralHeader.writeUInt32LE(data.length, 24)
    centralHeader.writeUInt16LE(nameBuffer.length, 28)
    centralHeader.writeUInt16LE(0, 30)
    centralHeader.writeUInt16LE(0, 32)
    centralHeader.writeUInt16LE(0, 34)
    centralHeader.writeUInt16LE(0, 36)
    centralHeader.writeUInt32LE(0, 38)
    centralHeader.writeUInt32LE(offset, 42)
    centralParts.push(centralHeader, nameBuffer)

    offset += localHeader.length + nameBuffer.length + data.length
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  end.writeUInt16LE(0, 20)

  fs.mkdirSync(path.dirname(outputFile), { recursive: true })
  fs.writeFileSync(outputFile, Buffer.concat([...localParts, ...centralParts, end]))
}

const imageParagraph = (buffer, fileName, label, rels, mediaTargets) => {
  const { width, height } = pngSize(buffer)
  const ratio = Math.min(1, pageWidthEmu / pxToEmu(width))
  const cx = Math.round(pxToEmu(width) * ratio)
  const cy = Math.round(pxToEmu(height) * ratio)
  const relId = `rId${relCounter++}`
  const docPrId = docPrCounter++
  mediaTargets.push({ fileName, buffer })
  rels.push(
    `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${escapeXml(fileName)}"/>`
  )

  return `
    <w:p>
      <w:pPr>
        <w:spacing w:before="80" w:after="80"/>
        <w:jc w:val="center"/>
      </w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <wp:extent cx="${cx}" cy="${cy}"/>
            <wp:docPr id="${docPrId}" name="${escapeXml(label)}"/>
            <wp:cNvGraphicFramePr>
              <a:graphicFrameLocks noChangeAspect="1"/>
            </wp:cNvGraphicFramePr>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr>
                    <pic:cNvPr id="0" name="${escapeXml(label)}"/>
                    <pic:cNvPicPr/>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="${relId}"/>
                    <a:stretch><a:fillRect/></a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm>
                      <a:off x="0" y="0"/>
                      <a:ext cx="${cx}" cy="${cy}"/>
                    </a:xfrm>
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

const buildBody = (manual, rels, mediaTargets, lang) => {
  const body = []
  body.push(paragraph(manual.title, { size: 34, bold: true, color: '135C31', after: 160 }))
  body.push(paragraph(manual.subtitle, { size: 22, color: '45685A', after: 220 }))

  manual.sections.forEach((section) => {
    body.push(paragraph(section.title, { size: 28, bold: true, color: '135C31', before: 220, after: 140, keepNext: true }))
    if (section.intro) body.push(paragraph(section.intro, { size: 22, after: 120 }))
    if (section.steps?.length) {
      section.steps.forEach((step, index) => body.push(paragraph(`${index + 1}. ${step}`, { size: 22, after: 80 })))
    }
    if (section.bullets?.length) {
      section.bullets.forEach((bullet) => body.push(paragraph(`- ${bullet}`, { size: 22, after: 80 })))
    }
    if (section.image) {
      const fileName = figureFiles[section.image]
      const buffer = fs.readFileSync(path.join(screenshotsDir, fileName))
      body.push(paragraph(section.caption, { size: 20, color: '5A7A6B', before: 120, after: 80, align: 'center' }))
      body.push(imageParagraph(buffer, fileName, section.caption, rels, mediaTargets))
    }
    body.push(blankParagraph(120))
  })

  const generatedDate = new Date().toISOString().slice(0, 10)
  const generatedText = lang === 'th'
    ? `ปรับปรุงจากระบบเวอร์ชันปัจจุบันเมื่อ ${generatedDate}`
    : `Updated from the current system version on ${generatedDate}.`
  body.push(
    paragraph(generatedText, {
      size: 18,
      color: '5A7A6B',
      before: 180,
      after: 60,
    })
  )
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
      <w:pgMar w:top="1008" w:right="1008" w:bottom="1008" w:left="1008" w:header="708" w:footer="708" w:gutter="0"/>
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

const coreXml = (title) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:dcmitype="http://purl.org/dc/dcmitype/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(title)}</dc:title>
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

const buildManual = (lang, manual) => {
  relCounter = 1
  docPrCounter = 1
  const rels = [
    '<Relationship Id="rStyle" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
  ]
  const mediaTargets = []
  const bodyXml = buildBody(manual, rels, mediaTargets, lang)

  const langRoot = path.join(buildRoot, lang)
  fs.rmSync(langRoot, { recursive: true, force: true })
  fs.mkdirSync(path.join(langRoot, '_rels'), { recursive: true })
  fs.mkdirSync(path.join(langRoot, 'docProps'), { recursive: true })
  fs.mkdirSync(path.join(langRoot, 'word', '_rels'), { recursive: true })
  fs.mkdirSync(path.join(langRoot, 'word', 'media'), { recursive: true })

  fs.writeFileSync(path.join(langRoot, '[Content_Types].xml'), contentTypesXml)
  fs.writeFileSync(path.join(langRoot, '_rels', '.rels'), rootRelsXml)
  fs.writeFileSync(path.join(langRoot, 'docProps', 'app.xml'), appXml)
  fs.writeFileSync(path.join(langRoot, 'docProps', 'core.xml'), coreXml(manual.title))
  fs.writeFileSync(path.join(langRoot, 'word', 'styles.xml'), stylesXml)
  fs.writeFileSync(path.join(langRoot, 'word', 'document.xml'), documentXml(bodyXml))
  fs.writeFileSync(
    path.join(langRoot, 'word', '_rels', 'document.xml.rels'),
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join('\n  ')}
</Relationships>
`
  )

  mediaTargets.forEach(({ fileName, buffer }) => {
    fs.writeFileSync(path.join(langRoot, 'word', 'media', fileName), buffer)
  })

  const docxFile = `${manual.output}.docx`
  const docsOutput = path.join(docsOutputDir, docxFile)
  const publicOutput = path.join(publicOutputDir, docxFile)
  buildZip(langRoot, docsOutput)
  fs.mkdirSync(publicOutputDir, { recursive: true })
  fs.copyFileSync(docsOutput, publicOutput)
}

fs.mkdirSync(buildRoot, { recursive: true })
fs.mkdirSync(docsOutputDir, { recursive: true })
fs.mkdirSync(publicOutputDir, { recursive: true })
Object.entries(manuals).forEach(([lang, manual]) => buildManual(lang, manual))

console.log('Rebuilt Word packages and .docx downloads at', docsOutputDir, 'and', publicOutputDir)
