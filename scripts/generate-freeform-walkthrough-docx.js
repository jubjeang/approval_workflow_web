import fs from 'node:fs'
import path from 'node:path'
import { zipSync, strToU8 } from 'xlsx-js-style/node_modules/fflate/esm/index.mjs'
import { steps } from './freeform-walkthrough-content.js'

const root = process.cwd()
const screenshotsDir = path.join(root, 'docs', 'freeform-walkthrough', 'screenshots')
const outputPath = path.join(root, 'docs', 'freeform-walkthrough', 'Free-Form-Document-Walkthrough-TH.docx')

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

let relCounter = 1
let docPrCounter = 1

const paragraph = (text, options = {}) => {
  const escaped = escapeXml(text)
  const fontSize = options.size ? `<w:sz w:val="${options.size}"/><w:szCs w:val="${options.size}"/>` : ''
  const bold = options.bold ? '<w:b/>' : ''
  const italic = options.italic ? '<w:i/>' : ''
  const color = options.color ? `<w:color w:val="${options.color}"/>` : ''
  const keepNext = options.keepNext ? '<w:keepNext/>' : ''
  const spacingBefore = options.before != null ? `<w:spacing w:before="${options.before}" w:after="${options.after ?? 120}"/>` : ''
  const spacingFallback = options.before == null && options.after != null ? `<w:spacing w:after="${options.after}"/>` : ''
  const jc = options.align ? `<w:jc w:val="${options.align}"/>` : ''
  const indent = options.indent ? `<w:ind w:left="${options.indent}"/>` : ''
  return `
    <w:p>
      <w:pPr>
        ${keepNext}
        ${spacingBefore || spacingFallback}
        ${jc}
        ${indent}
      </w:pPr>
      <w:r>
        <w:rPr>
          ${bold}
          ${italic}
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

const buildBody = (rels, mediaTargets) => {
  const body = []
  body.push(paragraph('คู่มือขั้นตอนการสร้างและอนุมัติเอกสาร Free Form', { size: 34, bold: true, color: '135C31', after: 100 }))
  body.push(paragraph('(อธิบายโดยละเอียดตั้งแต่หน้าเข้าสู่ระบบจนกระบวนการอนุมัติเสร็จสมบูรณ์)', { size: 22, italic: true, color: '45685A', after: 220 }))

  body.push(paragraph('บทนำ', { size: 26, bold: true, color: '135C31', before: 100, after: 100, keepNext: true }))
  body.push(
    paragraph(
      'เอกสารฉบับนี้สาธิตขั้นตอนการใช้งานเอกสารประเภท "Free Form" (แบบฟอร์มอเนกประสงค์) ในระบบ Approval Workflow ตั้งแต่การเข้าสู่ระบบของผู้ขอ (Requester) การกรอกข้อมูลในฟอร์ม การเลือกผู้อนุมัติ การส่งเอกสาร ไปจนถึงการที่ผู้อนุมัติ (Approver) ตรวจสอบและอนุมัติเอกสารจนสถานะเป็น Approved โดยอ้างอิงจากภาพหน้าจอจริงของระบบ (ภาพจับหน้าจอจากสภาพแวดล้อมทดสอบภายใน)',
      { size: 22, after: 100 }
    )
  )
  body.push(
    paragraph(
      'เอกสารประกอบตัวอย่างที่ใช้สาธิต: หัวเรื่อง "FF-DEMO-2026: ขออนุมัติจัดซื้อ Antivirus License ประจำปี 2026" ความเร่งด่วน Urgent ผู้อนุมัติที่เลือกคือ IT_Manager Manager รายการ 1 รายการ (Antivirus Endpoint Security License, จำนวน 50, ราคาต่อหน่วย 350 บาท) ยอดรวมสุทธิ 18,725.00 บาท (รวม VAT 7%)',
      { size: 22, after: 220 }
    )
  )

  steps.forEach((step) => {
    body.push(paragraph(step.title, { size: 28, bold: true, color: '135C31', before: 220, after: 120, keepNext: true }))
    step.body.forEach((line) => body.push(paragraph(line, { size: 22, after: 90 })))
    if (step.file) {
      const buffer = fs.readFileSync(path.join(screenshotsDir, step.file))
      body.push(paragraph(step.caption, { size: 20, color: '5A7A6B', before: 120, after: 80, align: 'center' }))
      body.push(imageParagraph(buffer, step.file, step.caption, rels, mediaTargets))
    }
    body.push(blankParagraph(120))
  })

  const generatedDate = new Date().toISOString().slice(0, 10)
  body.push(
    paragraph(`สร้างจากการสาธิตจริงบนระบบเวอร์ชันปัจจุบัน เมื่อ ${generatedDate}`, {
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
  <dc:creator>Claude</dc:creator>
  <cp:lastModifiedBy>Claude</cp:lastModifiedBy>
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

const rels = [
  '<Relationship Id="rStyle" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
]
const mediaTargets = []
const bodyXml = buildBody(rels, mediaTargets)

const files = {
  '[Content_Types].xml': strToU8(contentTypesXml),
  '_rels/.rels': strToU8(rootRelsXml),
  'docProps/app.xml': strToU8(appXml),
  'docProps/core.xml': strToU8(coreXml('Free Form Document Walkthrough')),
  'word/styles.xml': strToU8(stylesXml),
  'word/document.xml': strToU8(documentXml(bodyXml)),
  'word/_rels/document.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join('\n  ')}
</Relationships>
`),
}

mediaTargets.forEach(({ fileName, buffer }) => {
  files[`word/media/${fileName}`] = new Uint8Array(buffer)
})

const zipped = zipSync(files, { level: 6 })
fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, zipped)

console.log('Generated', outputPath)
