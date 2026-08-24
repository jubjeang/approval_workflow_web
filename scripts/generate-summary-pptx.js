import fs from 'node:fs'
import path from 'node:path'
import { unzipSync, zipSync, strToU8 } from 'xlsx-js-style/node_modules/fflate/esm/index.mjs'

const TEMPLATE_PATH = 'D:\\documents\\template_gfcs_powerpoint\\GFCS Powerpoint template.pptx'
const OUTPUT_PATH = path.join(process.cwd(), 'docs', 'presentations', 'Approval-Workflow-DocType-Picker-Update.pptx')

const GREEN = '0D8049'
const BODY_COLOR = '262626'

const slides = [
  {
    type: 'title',
    title: 'ปรับปรุงหน้าเลือกประเภทเอกสาร (Approval Workflow)',
    date: '22 July 2026',
    presenter: 'M.R. Nopphadol Phannaso',
  },
  {
    type: 'content',
    title: 'หัวข้อนำเสนอ',
    bullets: [
      'ที่มาและปัญหา',
      'การเปลี่ยนแปลงที่ทำ',
      'วิธีตั้งค่าเปิด/ปิดประเภทเอกสาร',
      'ไฟล์ที่แก้ไข',
      'การอัปเดตคู่มือระบบ',
      'สรุปและขั้นตอนถัดไป',
    ],
  },
  {
    type: 'content',
    title: 'ที่มาและปัญหา',
    bullets: [
      'หน้า "Select Document Type" เดิมเปิดให้เลือกได้ทั้ง 10 ประเภท (Free Form, LAR, CAR, PAR, DAR, NONCAP, Advance, Advance Settlement, Petty Cash, Compare Form)',
      'ต้องการจำกัดให้ผู้ใช้สร้างเอกสารใหม่ได้เฉพาะบางประเภทในช่วงนี้',
      'ต้องไม่กระทบเอกสารเดิมที่สร้างไปแล้วด้วยประเภทอื่น ยังแก้ไข/อนุมัติ/ดูรายงานได้ตามปกติ',
    ],
  },
  {
    type: 'content',
    title: 'การเปลี่ยนแปลงที่ทำ',
    bullets: [
      'เปิดให้เลือกได้เฉพาะ Free Form และ LAR ในหน้า Select Document Type',
      'ประเภทเอกสารอื่นแสดงเป็นการ์ดสีจาง (grayscale) และกดเลือกไม่ได้',
      'ป้องกันการเลือกซ้ำอีกชั้นในฟังก์ชันเลือกประเภทเอกสารฝั่งโค้ด ไม่ใช่แค่ปิดที่หน้าจอ',
      'ไม่กระทบเอกสารเดิมที่สร้างจากประเภทอื่นอยู่แล้ว',
    ],
  },
  {
    type: 'content',
    title: 'วิธีตั้งค่าเปิด/ปิดประเภทเอกสาร',
    bullets: [
      'กำหนดผ่าน environment variable VITE_ENABLED_DOC_TYPES ในไฟล์ .env และ .env.production',
      'รูปแบบ: รายชื่อ key คั่นด้วยจุลภาค เช่น "freeform,lar"',
      'รองรับ key: freeform, lar, car, noncap (รวม PAR), dar, advance, advancesettlement, pettycash, compareform',
      'แก้ค่าใน .env แล้วต้อง restart dev server เพื่อให้ Vite โหลดค่าใหม่',
    ],
  },
  {
    type: 'content',
    title: 'ไฟล์ที่แก้ไข',
    bullets: [
      'src/pages/ApprovalList.vue — เพิ่ม logic เปิด/ปิดและปรับ CSS การ์ดที่ถูกปิดใช้งาน',
      '.env และ .env.production — เพิ่มตัวแปร VITE_ENABLED_DOC_TYPES',
      'src/content/manualContent.js — ปรับเนื้อหาคู่มือภาษาไทย/อังกฤษหัวข้อประเภทเอกสาร',
      'scripts/generate-manual-docx.js — รันสร้างไฟล์ .docx คู่มือใหม่จากเนื้อหาที่ปรับ',
    ],
  },
  {
    type: 'content',
    title: 'คู่มือระบบที่อัปเดต',
    bullets: [
      'อัปเดตหัวข้อ "ประเภทเอกสารและแบบฟอร์มเฉพาะแต่ละประเภท" ทั้งภาษาไทยและอังกฤษ',
      'ระบุชัดเจนว่าปัจจุบันเปิดใช้งานเฉพาะ Free Form และ LAR ส่วนที่เหลือปิดใช้งานชั่วคราว',
      'คู่มือบนหน้าเว็บ (เมนู User Manual) และไฟล์ .docx ดาวน์โหลด ใช้ข้อมูลจากซอร์สเดียวกัน จึงตรงกันทั้งสองที่',
    ],
  },
  {
    type: 'content',
    title: 'สรุปและขั้นตอนถัดไป',
    bullets: [
      'ตอนนี้ผู้ใช้สร้างเอกสารใหม่ได้เฉพาะ Free Form และ LAR เท่านั้น',
      'ต้องการเปิดประเภทเอกสารเพิ่มเติมภายหลัง แก้ค่าใน .env แล้ว restart ได้ทันที ไม่ต้องแก้โค้ด',
      'รอ feedback จากผู้ใช้งานจริงก่อนพิจารณาทยอยเปิดประเภทเอกสารอื่น',
    ],
  },
  {
    type: 'thankyou',
    title: 'Thank you.',
  },
]

const escapeXml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')

const textRun = (text, { size, bold, color = BODY_COLOR }) => `
  <a:r>
    <a:rPr lang="th-TH" sz="${size}"${bold ? ' b="1"' : ''} dirty="0">
      <a:solidFill><a:srgbClr val="${color}"/></a:solidFill>
      <a:latin typeface="Arial" panose="020B0604020202020204" pitchFamily="34" charset="0"/>
      <a:cs typeface="Arial" panose="020B0604020202020204" pitchFamily="34" charset="0"/>
    </a:rPr>
    <a:t>${escapeXml(text)}</a:t>
  </a:r>
`

const slideNumberSp = () => `
  <p:sp>
    <p:nvSpPr>
      <p:cNvPr id="50" name="Slide Number Placeholder"/>
      <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
      <p:nvPr><p:ph type="sldNum" sz="quarter" idx="12"/></p:nvPr>
    </p:nvSpPr>
    <p:spPr/>
    <p:txBody>
      <a:bodyPr/>
      <a:lstStyle/>
      <a:p><a:fld id="{82178265-AD62-4701-AD28-574B7D7DE085}" type="slidenum"><a:rPr lang="en-US" smtClean="0"/><a:t>1</a:t></a:fld></a:p>
    </p:txBody>
  </p:sp>
`

const titleSlideXml = (slide) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId2"><a:lum/></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="32" name="Logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId3" cstate="print"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="595738" y="1550019"/><a:ext cx="2595003" cy="687781"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="9" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="512956" y="2350000"/><a:ext cx="9200000" cy="1500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.title, { size: 3600, bold: true, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="7" name="Presenter"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="516882" y="4397297"/><a:ext cx="7000000" cy="461665"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="none" rtlCol="0"><a:spAutoFit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(`Presenter: ${slide.presenter}`, { size: 2400, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="60" name="Date"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="2018370" y="4873083"/><a:ext cx="3000000" cy="461665"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="none" rtlCol="0"><a:spAutoFit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.date, { size: 2400, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      ${slideNumberSp()}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
`

const bulletParagraph = (text) => `
  <a:p>
    <a:pPr marL="285750" indent="-285750">
      <a:buFont typeface="Arial"/>
      <a:buChar char="&#8226;"/>
    </a:pPr>
    ${textRun(text, { size: 2000 })}
  </a:p>
`

const contentSlideXml = (slide) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="5" name="Header line"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill rotWithShape="1"><a:blip r:embed="rId2" cstate="print"/><a:srcRect t="83668" b="4827"/><a:stretch/></p:blipFill>
        <p:spPr><a:xfrm><a:off x="0" y="1126273"/><a:ext cx="12192001" cy="122664"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="8" name="Logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId3" cstate="print"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="9505561" y="289932"/><a:ext cx="2595003" cy="687781"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="20" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="595738" y="1300000"/><a:ext cx="9000000" cy="650000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.title, { size: 2800, bold: true, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="21" name="Body"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="700000" y="2100000"/><a:ext cx="10700000" cy="4300000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          ${slide.bullets.map(bulletParagraph).join('\n')}
        </p:txBody>
      </p:sp>
      ${slideNumberSp()}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
`

const thankYouSlideXml = (slide) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId2"><a:lum/></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="5" name="Closing"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="1895708" y="2709747"/><a:ext cx="3164649" cy="769441"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="none" rtlCol="0"><a:spAutoFit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.title, { size: 4400, bold: true, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
`

const slideXml = (slide) => {
  if (slide.type === 'title') return titleSlideXml(slide)
  if (slide.type === 'thankyou') return thankYouSlideXml(slide)
  return contentSlideXml(slide)
}

const slideRels = (slide) => {
  const layout = slide.type === 'title' || slide.type === 'thankyou' ? 'slideLayout2.xml' : 'slideLayout1.xml'
  const rel = (id, type, target) =>
    `<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`

  const rels = [rel(1, 'slideLayout', `../slideLayouts/${layout}`)]
  if (slide.type === 'title') {
    rels.push(rel(2, 'image', '../media/image1.jpg'))
    rels.push(rel(3, 'image', '../media/image2.png'))
  } else if (slide.type === 'thankyou') {
    rels.push(rel(2, 'image', '../media/image1.jpg'))
  } else {
    rels.push(rel(2, 'image', '../media/image3.png'))
    rels.push(rel(3, 'image', '../media/image2.png'))
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>
`
}

const buildContentTypesXml = (slideCount) => {
  const slideOverrides = Array.from({ length: slideCount }, (_, i) =>
    `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
  ).join('')
  const layoutOverrides = Array.from({ length: 11 }, (_, i) =>
    `<Override PartName="/ppt/slideLayouts/slideLayout${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>`
  ).join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>${slideOverrides}<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>${layoutOverrides}<Override PartName="/ppt/theme/theme2.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/notesSlides/notesSlide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>
`
}

// Slide rIds start at 100 so they never collide with the fixed low-numbered
// IDs (master/notesMaster/presProps/viewProps/theme/tableStyles) below,
// regardless of how many slides the deck has.
const SLIDE_RID_BASE = 100

const buildPresentationXml = (slideCount) => {
  const sldIds = Array.from(
    { length: slideCount },
    (_, i) => `<p:sldId id="${256 + i}" r:id="rId${SLIDE_RID_BASE + i}"/>`
  ).join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483677" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>${sldIds}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr><a:lvl1pPr marL="0" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr></p:defaultTextStyle></p:presentation>
`
}

const buildPresentationRelsXml = (slideCount) => {
  const slideRelsXml = Array.from(
    { length: slideCount },
    (_, i) =>
      `<Relationship Id="rId${SLIDE_RID_BASE + i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
  ).join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="notesMasters/notesMaster1.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/>${slideRelsXml}</Relationships>
`
}

const templateBuffer = fs.readFileSync(TEMPLATE_PATH)
const templateFiles = unzipSync(new Uint8Array(templateBuffer))

const outputFiles = {}
for (const [name, data] of Object.entries(templateFiles)) {
  if (name.startsWith('ppt/slides/')) continue
  if (name === '[Content_Types].xml') continue
  if (name === 'ppt/presentation.xml') continue
  if (name === 'ppt/_rels/presentation.xml.rels') continue
  outputFiles[name] = data
}

outputFiles['[Content_Types].xml'] = strToU8(buildContentTypesXml(slides.length))
outputFiles['ppt/presentation.xml'] = strToU8(buildPresentationXml(slides.length))
outputFiles['ppt/_rels/presentation.xml.rels'] = strToU8(buildPresentationRelsXml(slides.length))

slides.forEach((slide, index) => {
  const n = index + 1
  outputFiles[`ppt/slides/slide${n}.xml`] = strToU8(slideXml(slide))
  outputFiles[`ppt/slides/_rels/slide${n}.xml.rels`] = strToU8(slideRels(slide))
})

const zipped = zipSync(outputFiles, { level: 6 })

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true })
fs.writeFileSync(OUTPUT_PATH, zipped)

console.log('Generated presentation at', OUTPUT_PATH)
