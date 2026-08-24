import fs from 'node:fs'
import path from 'node:path'
import { unzipSync, zipSync, strToU8 } from 'xlsx-js-style/node_modules/fflate/esm/index.mjs'
import { steps } from './freeform-walkthrough-content.js'

const TEMPLATE_PATH = 'D:\\documents\\template_gfcs_powerpoint\\GFCS Powerpoint template.pptx'
const SCREENSHOTS_DIR = path.join(process.cwd(), 'docs', 'freeform-walkthrough', 'screenshots')
const OUTPUT_PATH = 'D:\\projects\\approval_workflow_web\\docs\\freeform-walkthrough\\Free-Form Manual.pptx'

const GREEN = '0D8049'
const BODY_COLOR = '262626'
const SLIDE_W = 12192000
const SLIDE_H = 6858000
const SLIDE_RID_BASE = 100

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

const headerAndLogoXml = () => `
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
        <p:spPr><a:xfrm><a:off x="595738" y="1250019"/><a:ext cx="2595003" cy="687781"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="9" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="512956" y="2100000"/><a:ext cx="10200000" cy="1500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.title, { size: 3600, bold: true, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="10" name="Subtitle"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="512956" y="3550000"/><a:ext cx="10200000" cy="900000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.subtitle, { size: 2000, color: '45685A' })}</a:p>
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

const bulletParagraph = (text, size) => `
  <a:p>
    <a:pPr marL="228600" indent="-228600">
      <a:buFont typeface="Arial"/>
      <a:buChar char="&#8226;"/>
    </a:pPr>
    ${textRun(text, { size })}
  </a:p>
`

// Combined slide: title on top, short bullets on the left, screenshot on the right.
const summarySlideXml = (slide) => {
  const colTop = 2050000
  const colHeight = 4550000
  const bodyX = 700000
  const bodyW = 5000000
  const imgAreaX = 5950000
  const imgAreaW = 5550000

  const ratio = Math.min(imgAreaW / slide.imgSize.width, colHeight / slide.imgSize.height)
  const cx = Math.round(slide.imgSize.width * ratio)
  const cy = Math.round(slide.imgSize.height * ratio)
  const x = imgAreaX + Math.round((imgAreaW - cx) / 2)
  const y = colTop + Math.round((colHeight - cy) / 2)

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${headerAndLogoXml()}
      <p:sp>
        <p:nvSpPr><p:cNvPr id="20" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="595738" y="1280000"/><a:ext cx="10800000" cy="650000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          <a:p>${textRun(slide.title, { size: 2400, bold: true, color: GREEN })}</a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="21" name="Body"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${bodyX}" y="${colTop}"/><a:ext cx="${bodyW}" cy="${colHeight}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" anchor="t"><a:normAutofit/></a:bodyPr>
          <a:lstStyle/>
          ${slide.bullets.map((b) => bulletParagraph(b, 1800)).join('\n')}
        </p:txBody>
      </p:sp>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="40" name="Screenshot"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId4" cstate="print"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr>
          <a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          <a:ln w="9525"><a:solidFill><a:srgbClr val="C9D6CD"/></a:solidFill></a:ln>
        </p:spPr>
      </p:pic>
      ${slideNumberSp()}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
`
}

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
  return summarySlideXml(slide)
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
    rels.push(rel(4, 'image', `../media/${slide.mediaFileName}`))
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

const buildPresentationXml = (slideCount) => {
  const sldIds = Array.from(
    { length: slideCount },
    (_, i) => `<p:sldId id="${256 + i}" r:id="rId${SLIDE_RID_BASE + i}"/>`
  ).join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483677" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>${sldIds}</p:sldIdLst><p:sldSz cx="${SLIDE_W}" cy="${SLIDE_H}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr><a:lvl1pPr marL="0" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr></p:defaultTextStyle></p:presentation>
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

// Condensed 2-3 point summary per step (same order/files as freeform-walkthrough-content.js).
const condensedBullets = [
  ['เข้าสู่ระบบด้วย Username/Password ของบริษัท (ยืนยันผ่าน Active Directory)', 'ระบบโหลดสิทธิ์ Requester/Approver ให้อัตโนมัติตามผู้ใช้'],
  ['หน้าแดชบอร์ดสรุปภาพรวมเอกสารของผู้ขอ (Approved, In Progress, Total)', 'กด Open List เพื่อไปหน้า Approval Requests'],
  ['พื้นที่จัดการเอกสารของผู้ขอ ค้นหา กรอง เปิดดู/แก้ไขได้', 'กดปุ่ม "Create Document" มุมขวาบนเพื่อเริ่มสร้างใหม่'],
  ['ปัจจุบันเปิดให้เลือกได้เฉพาะ "Free Form" และ "LAR" เท่านั้น', 'ประเภทอื่นแสดงเป็นการ์ดสีจาง กดเลือกไม่ได้', 'คลิกการ์ด Free Form เพื่อเปิดฟอร์ม'],
  ['ฟอร์มมีส่วน Approval Information (Urgency, Subject, Approver, CC)', 'ตามด้วย Details, ตารางรายการ, และไฟล์แนบ'],
  ['กรอก Subject (หัวเรื่อง) ซึ่งเป็นช่องบังคับ', 'เลือกระดับ Urgency: Normal หรือ Urgent'],
  ['ผู้ขอค้นหาและเลือกผู้อนุมัติเอง (Manual Approver) ได้สูงสุด 4 คน', 'เป็นช่องบังคับ ต้องเลือกอย่างน้อย 1 คน'],
  ['เพิ่มผู้รับสำเนา (CC) เพื่อให้รับทราบเอกสาร', 'ไม่ใช่ช่องบังคับ เว้นว่างได้'],
  ['พิมพ์รายละเอียดคำขอแบบ Rich Text พร้อมจัดตัวหนา/เอียง/ขีดเส้นใต้', 'เป็นช่องบังคับ ห้ามเว้นว่าง'],
  ['กรอก Description, Qty, Price, Unit, Remark ของแต่ละรายการ', 'ระบบคำนวณ Subtotal, VAT 7% และ Total Amount อัตโนมัติ'],
  ['แนบไฟล์ประกอบได้สูงสุด 4 ไฟล์ ไม่เกิน 10 MB ต่อไฟล์', 'เป็นทางเลือก ไม่บังคับแนบ'],
  ['กด "Save & Submit" เพื่อส่งเข้ากระบวนการอนุมัติ', 'ระบบให้ยืนยันอีกครั้งด้วยกล่อง Confirm ก่อนบันทึกจริง'],
  ['บันทึกสำเร็จ ได้เลขที่เอกสารอัตโนมัติ (เช่น WF-202607-24)', 'สถานะ In Progress รอผู้อนุมัติที่เลือกไว้ดำเนินการ'],
  ['เอกสารใหม่ปรากฏในหน้า Approval Requests ของผู้ขอ', 'แก้ไขไม่ได้อีกจนกว่าจะถูกส่งคืน (Return)'],
  ['ผู้อนุมัติที่ถูกเลือกเห็นเอกสารในหน้า Pending Approvals', 'ค้นหา/กรองรายการได้จาก Search และ Status'],
  ['เปิดดู Approval Detail แบบอ่านอย่างเดียว เห็นข้อมูลครบทุกส่วน', 'มีปุ่ม Approve / Reject / Return / Close ให้ดำเนินการ'],
  ['กรอก Remark บันทึกความเห็นประกอบก่อนอนุมัติ', 'กด Approve แล้วยืนยันอีกครั้งในกล่อง Confirm'],
  ['อนุมัติสำเร็จ เอกสารหลุดจากคิว Pending ทันที', 'ถ้ามีผู้อนุมัติหลายคน ต้องผ่านครบทุกคนตามลำดับ'],
  ['ผู้ขอตรวจสอบผลลัพธ์ในหน้า Approval History เห็นสถานะ Approved', 'แสดง Action Date และ Actor ผู้อนุมัติล่าสุด'],
  ['รายละเอียดสุดท้ายมีตาราง Approval History บันทึกเวลา/ผู้อนุมัติ/Remark', 'ใช้ตรวจสอบย้อนหลังได้ตลอดเวลา — กระบวนการเสร็จสมบูรณ์'],
]

const slides = [
  {
    type: 'title',
    title: 'คู่มือสรุป: การสร้างและอนุมัติเอกสาร Free Form',
    subtitle: 'สรุปขั้นตอนตั้งแต่เข้าสู่ระบบ จนเอกสารได้รับการอนุมัติ พร้อมภาพหน้าจอประกอบ',
    date: '22 July 2026',
    presenter: 'M.R. Nopphadol Phannaso',
  },
]

steps.forEach((step, index) => {
  slides.push({
    type: 'summary',
    title: step.title,
    bullets: condensedBullets[index] || step.body.slice(0, 2),
    file: step.file,
  })
})

slides.push({ type: 'thankyou', title: 'Thank you.' })

// ---- Assemble package ----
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

slides.forEach((slide, index) => {
  const n = index + 1
  if (slide.type === 'summary') {
    const buffer = fs.readFileSync(path.join(SCREENSHOTS_DIR, slide.file))
    slide.imgSize = pngSize(buffer)
    slide.mediaFileName = `manual-${n}.png`
    outputFiles[`ppt/media/${slide.mediaFileName}`] = new Uint8Array(buffer)
  }
  outputFiles[`ppt/slides/slide${n}.xml`] = strToU8(slideXml(slide))
  outputFiles[`ppt/slides/_rels/slide${n}.xml.rels`] = strToU8(slideRels(slide))
})

outputFiles['[Content_Types].xml'] = strToU8(buildContentTypesXml(slides.length))
outputFiles['ppt/presentation.xml'] = strToU8(buildPresentationXml(slides.length))
outputFiles['ppt/_rels/presentation.xml.rels'] = strToU8(buildPresentationRelsXml(slides.length))

const zipped = zipSync(outputFiles, { level: 6 })

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true })
fs.writeFileSync(OUTPUT_PATH, zipped)

console.log(`Generated summary presentation with ${slides.length} slides at`, OUTPUT_PATH)
