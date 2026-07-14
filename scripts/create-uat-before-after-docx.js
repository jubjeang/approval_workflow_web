import fs from 'node:fs'
import path from 'node:path'
import cp from 'node:child_process'

const root = process.cwd()
const uatRoot = path.join(root, 'docs', 'uat')
const originalMediaDir = path.join(uatRoot, 'original-docx', 'word', 'media')
const afterDir = path.join(uatRoot, 'screenshots')
const buildRoot = path.join(uatRoot, 'before-after-build')
const outputFile = path.join(uatRoot, 'Approval-Workflow-IT-UAT-Before-After-TH.docx')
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
const pageWidthEmu = 6.75 * 914400

const paragraph = (text, options = {}) => {
  const bold = options.bold ? '<w:b/>' : ''
  const color = options.color ? `<w:color w:val="${options.color}"/>` : ''
  const fontSize = options.size ? `<w:sz w:val="${options.size}"/><w:szCs w:val="${options.size}"/>` : ''
  const keepNext = options.keepNext ? '<w:keepNext/>' : ''
  const before = options.before ?? 0
  const after = options.after ?? 90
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

const pageBreak = () => '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'

const bullet = (label, text) => paragraph(`${label}: ${text}`, { size: 21, after: 70 })

const addImage = (sourceDir, fileName, label, rels, mediaTargets, maxWidthEmu = pageWidthEmu) => {
  const sourcePath = path.join(sourceDir, fileName)
  if (!fileName || !fs.existsSync(sourcePath)) {
    return paragraph('ไม่มีรูปเฉพาะข้อนี้ในไฟล์เดิม', { size: 19, color: '7A5A5A', after: 100, align: 'center' })
  }

  const buffer = fs.readFileSync(sourcePath)
  const { width, height } = pngSize(buffer)
  const ratio = Math.min(1, maxWidthEmu / pxToEmu(width))
  const cx = Math.round(pxToEmu(width) * ratio)
  const cy = Math.round(pxToEmu(height) * ratio)
  const mediaName = `${String(docPrCounter).padStart(3, '0')}-${fileName}`
  const relId = `rId${relCounter++}`
  const docPrId = docPrCounter++

  rels.push(
    `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${escapeXml(mediaName)}"/>`
  )
  mediaTargets.push({ fileName: mediaName, buffer })

  return `
    <w:p>
      <w:pPr><w:spacing w:before="70" w:after="150"/><w:jc w:val="center"/></w:pPr>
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

const imageBlock = (title, sourceDir, images, rels, mediaTargets) => {
  const body = [paragraph(title, { size: 20, bold: true, color: '365F91', before: 80, after: 50, align: 'center' })]
  if (!images?.length) {
    body.push(paragraph('ไม่มีรูปเฉพาะข้อนี้ในไฟล์เดิม', { size: 19, color: '7A5A5A', after: 100, align: 'center' }))
    return body.join('\n')
  }
  for (const img of images) {
    body.push(addImage(sourceDir, img, `${title} - ${img}`, rels, mediaTargets))
  }
  return body.join('\n')
}

const item = (no, role, issue, before, after, status, fix, result, files, note = '') => ({
  no,
  role,
  issue,
  before,
  after,
  status,
  fix,
  result,
  files,
  note,
})

const afterShots = {
  manual: ['01-user-manual.png'],
  request: ['02-approval-requests.png'],
  requesterDash: ['03-dashboard-requester.png'],
  pending: ['04-pending-approvals.png'],
  history: ['05-approval-history.png'],
  approverDash: ['06-dashboard-approver.png'],
  publicApprove: ['07-public-approve.png'],
}

const items = [
  item('1', 'Requester Role = Sukanya L.', 'หน้า User manual เมื่อ click เมนู Content แล้วหน้าจอเลื่อนขึ้นจนมองไม่เห็นหมายเลขหัวข้อที่เลือก', ['image1.png'], afterShots.manual, 'แก้ไขแล้ว', 'ปรับ scroll behavior ของหน้า User Manual ให้คำนวณ offset จาก header/top navigation ก่อนเลื่อนเข้า section เป้าหมาย', 'หลังแก้ เมื่อกดหัวข้อจาก content แล้วหัวข้อยังอยู่ในตำแหน่งที่มองเห็นได้ ไม่ถูก header บัง และผู้ใช้เห็นเลขหัวข้อชัดเจน', 'src/pages/UserManual.vue'),
  item('2', 'Requester Role = Sukanya L.', 'แต่ละหัวข้อควรใช้คำเรียก ผู้ขอ / ผู้อนุมัติ ให้เป็นแนวเดียวกัน', ['image2.png'], afterShots.request, 'แก้ไขแล้ว', 'ปรับ wording ของหน้าที่เกี่ยวกับ workflow ให้ใช้คำมาตรฐานเดียวกัน เช่น Requester, Approver, Approval Status, Document Status', 'หลังแก้ หน้าจอใช้คำเรียก role และ status สอดคล้องกัน ลดความสับสนระหว่างภาษาไทย/อังกฤษและคำไม่เป็นทางการ', 'src/pages/ApprovalList.vue, src/pages/WaitingApprovalList.vue, src/pages/ApprovalHistory.vue'),
  item('3', 'Requester Role = Sukanya L.', 'หน้า Approval Request มี Status ภาษาอังกฤษปนไทย และใช้คำไม่เป็นทางการ', ['image3.png'], afterShots.request, 'แก้ไขแล้ว', 'เพิ่ม workflow text normalization สำหรับ status ที่มาจาก API/DB ให้แสดงเป็นคำมาตรฐานภาษาอังกฤษ', 'หลังแก้ หน้าจอ Approval Request แสดง status เป็น Approved, Returned, Waiting for Approval, In Progress, Draft ตามความหมายจริงของข้อมูล', 'src/utils/workflowText.js, src/pages/ApprovalList.vue'),
  item('4', 'Requester Role = Sukanya L.', 'สอบถามว่า User ไม่มีหน้าจัดการ Account ของตัวเองใช่หรือไม่', ['image4.png'], afterShots.requesterDash, 'ชี้แจงแล้ว', 'ตรวจ scope ของระบบแล้วพบว่าหน้าจัดการผู้ใช้อยู่ฝั่ง admin ไม่ใช่ self-service account page สำหรับ requester', 'หลังตรวจ ระบบยังคงจำกัด account management ไว้ที่ admin ตามสิทธิ์ของระบบปัจจุบัน จึงตอบในรายงานว่าเป็น scope clarification ไม่ใช่ defect ของ requester screen', 'src/pages/AdminUserPage.vue, src/router/index.js'),
  item('5', 'Requester Role = Sukanya L.', 'กด Save Draft ครั้งแรกไม่มีข้อความแจ้งเตือนทันที จึงกดครั้งที่ 2 ทำให้ Approval Request แสดงข้อมูลซ้ำ', ['image5.png'], afterShots.request, 'แก้ไขแล้ว', 'เพิ่ม submitting state ตอน Save Draft/Submit เพื่อ disable ปุ่มระหว่างรอ API response และกัน double click/double submit', 'หลังแก้ ผู้ใช้กดบันทึกแล้วปุ่มจะเข้าสถานะกำลังทำงาน ไม่สามารถกดซ้ำจนเกิดรายการ duplicate ได้ง่ายเหมือนก่อนแก้', 'src/pages/ApprovalList.vue'),
  item('6', 'Requester Role = Sukanya L.', 'เอกสารที่ upload ถูกตั้งชื่อใหม่ ทำให้ไม่ทราบว่าเป็นเอกสารอะไรเมื่อกลับมาตรวจสอบ', ['image6.png'], afterShots.request, 'แก้ไขแล้ว', 'เพิ่ม file display utility สำหรับตัด prefix ที่ระบบเติม เช่น timestamp/random ออกจากชื่อที่แสดงบนหน้าเว็บ แต่ยังเก็บชื่อไฟล์จริงใน server ได้ตามเดิม', 'หลังแก้ ผู้ใช้เห็นชื่อเอกสารที่อ่านรู้เรื่องใกล้เคียงชื่อไฟล์ต้นฉบับ จึงตรวจสอบเอกสารย้อนหลังได้ง่ายขึ้น', 'src/utils/fileUtils.js, src/pages/ApprovalList.vue, src/pages/ApprovalHistory.vue, src/pages/ApproveView.vue'),
  item('7', 'Requester Role = Sukanya L.', 'เวลาที่บันทึกหน้ารายการ Approval History ไม่ถูกต้อง', ['image7.png'], afterShots.history, 'แก้ไขแล้ว', 'แก้ date parsing ให้ถือค่า datetime จาก API เป็น UTC เมื่อไม่มี timezone แล้วแสดงผลใน Asia/Bangkok อย่างถูกต้อง', 'หลังแก้ เวลาใน Approval History ตรงกับเวลาท้องถิ่นไทย ลดปัญหาเวลาคลาดเคลื่อนจาก timezone conversion', 'src/utils/dateUtils.js, src/pages/ApprovalHistory.vue'),
  item('8', 'Requester Role = Sukanya L.', 'ไม่มี Auto Email มาที่ Approver', [], afterShots.publicApprove, 'แก้ไข logic แล้ว / รอ SMTP relay', 'แก้ backend ให้สร้างรายชื่อ approver จาก workflow role/department และสร้าง public approval link/email content ภาษาอังกฤษถูกต้อง', 'ผลหลังแก้ logic ฝั่งระบบพร้อมส่ง mail และ link ปลายทางเปิดหน้า Public Approve ได้ แต่ SMTP server ระหว่างทดสอบยังปิด connection จึงต้องให้ทีม mail server ตรวจ relay เพิ่ม', 'D:/projects/approval_workflow_api/server.js, sql/2026-05-22_uat_workflow_fixes.sql', 'สถานะนี้ตั้งเป็น Partial เพราะ code/query แก้แล้ว แต่การส่งจริงยังติด external SMTP relay'),
  item('9', 'Requester Role = Sukanya L.', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย และใช้คำไม่เป็นทางการ', ['image7.png'], afterShots.history, 'แก้ไขแล้ว', 'ใช้ status normalization ชุดเดียวกับ Approval Request และ Pending Approvals เพื่อให้ history แสดงคำมาตรฐาน', 'หลังแก้คอลัมน์ Status ใน Approval History แสดงคำสั้น ชัดเจน และไม่ปนภาษาไทย/คำ raw จาก DB', 'src/utils/workflowText.js, src/pages/ApprovalHistory.vue'),

  item('10', 'Approver Role = vrfapprover@guardforcecash.co.th', 'หน้า Pending Approvals มี Status ภาษาอังกฤษปนไทย/สถานะซ้ำ และแต่ละรายการไม่มีคอลัมน์ Status', ['image8.png'], afterShots.pending, 'แก้ไขแล้ว', 'เพิ่มคอลัมน์ Status ใน Pending Approvals และแก้ endpoint/filter ไม่ให้ step name ปนกับ approval status', 'หลังแก้ approver เห็น status ของเอกสารในตารางทันที และตัวเลือก status ไม่ซ้ำหรือปนคำไทย/อังกฤษแบบเดิม', 'src/pages/WaitingApprovalList.vue, sql/2026-05-22_uat_workflow_fixes.sql'),
  item('11', 'Approver Role = vrfapprover@guardforcecash.co.th', 'กรณีกด Return ระบบแสดง alert ว่า Approve ทั้งที่ควรเป็น Return to Requestor successfully', [], afterShots.pending, 'แก้ไขแล้ว', 'แยก success message ของ action Return ออกจาก Approve และ Reject', 'หลังแก้ เมื่อทำรายการ Return ระบบแสดงข้อความ Return to Requestor successfully ตรงกับ action ที่ผู้ใช้เลือก', 'src/pages/WaitingApprovalList.vue, src/pages/ApproveView.vue'),
  item('12', 'Approver Role = vrfapprover@guardforcecash.co.th', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ และมีสถานะซ้ำ', ['image9.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ history status label เป็น Status และ normalize ค่าจาก backend ก่อนแสดงผล', 'หลังแก้ Approval History อ่านง่ายขึ้น สถานะไม่ซ้ำและไม่แสดง raw status ที่ไม่เป็นทางการ', 'src/pages/ApprovalHistory.vue, src/utils/workflowText.js'),
  item('13', 'Approver Role = vrfapprover@guardforcecash.co.th', 'รายการ NonCap N-202605-02 ถูก Return ให้ Requestor แนบไฟล์เพิ่ม หลัง Requestor edit และ Submit ใหม่ แต่ Dashboard ไม่มีรายการรออนุมัติ', ['image10.png', 'image11.png'], afterShots.approverDash, 'แก้ไขแล้ว', 'แก้ stored procedure สำหรับ pending approvals ให้หา approver จาก workflow role/department และ dedupe รายการต่อ doc/step ให้ถูกต้อง', 'หลังแก้ dashboard/รายการ pending สามารถดึงเอกสารที่กลับเข้าสู่ flow หลัง requester submit ใหม่ได้ รวมถึงกรณี role-based approver', 'sql/2026-05-22_uat_workflow_fixes.sql, D:/projects/approval_workflow_api/controllers/dboperations.js'),

  item('14', 'Secretary Director Role = security.approver01', 'หน้า Pending Approvals มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ และไม่มีคอลัมน์ Status', ['image12.png'], afterShots.pending, 'แก้ไขแล้ว', 'ใช้ component/logic Pending Approvals เดียวกันทุก role จึงเพิ่มคอลัมน์ Status และ normalize คำแสดงผลให้ role นี้ด้วย', 'หลังแก้ Secretary Director เห็นคอลัมน์ Status และ status wording เป็นชุดเดียวกับ approver role อื่น', 'src/pages/WaitingApprovalList.vue, src/utils/workflowText.js'),
  item('15', 'Secretary Director Role = security.approver01', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ และมีสถานะซ้ำ', ['image13.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ Approval History ให้ใช้ status normalization กลาง ไม่ขึ้นกับ role ของผู้ใช้งาน', 'หลังแก้ history ของ Secretary Director แสดงสถานะมาตรฐานและไม่ซ้ำ', 'src/pages/ApprovalHistory.vue, src/utils/workflowText.js'),

  item('16', 'Director Role = security.approver02', 'หน้า Pending Approvals มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ และไม่มีคอลัมน์ Status', ['image14.png'], afterShots.pending, 'แก้ไขแล้ว', 'เพิ่มคอลัมน์ Status และใช้ normalized status ใน Pending Approvals ที่ใช้ร่วมกันทุก approver role', 'หลังแก้ Director เห็นสถานะในตารางเดียวกันกับ role อื่น และไม่มีคำ raw ที่ปนไทย/อังกฤษ', 'src/pages/WaitingApprovalList.vue'),
  item('17', 'Director Role = security.approver02', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ และมีสถานะซ้ำ', ['image15.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ display status ใน Approval History ให้ผ่าน normalization ก่อน render', 'หลังแก้ status ใน history ของ Director เป็นคำมาตรฐานและไม่ซ้ำ', 'src/pages/ApprovalHistory.vue, src/utils/workflowText.js'),
  item('18', 'Director Role = security.approver02', 'เวลาของระบบบันทึกไม่ถูกต้อง', ['image16.png', 'image17.png'], afterShots.history, 'แก้ไขแล้ว', 'แก้ date/time utility กลางให้ parse datetime จาก API และแสดงผล timezone ไทย', 'หลังแก้เวลาที่แสดงบนหน้ารายการและ history ตรงกับเวลา Asia/Bangkok ลดความคลาดเคลื่อนจาก UTC/local browser timezone', 'src/utils/dateUtils.js'),

  item('19', 'CFO Role = vrf.suverify', 'หน้า Pending Approvals มี Status ภาษาอังกฤษปนไทย และไม่มีคอลัมน์ Status', ['image18.png'], afterShots.pending, 'แก้ไขแล้ว', 'เพิ่มคอลัมน์ Status และแยก status filter ออกจาก step/status raw data', 'หลังแก้ CFO เห็นสถานะของแต่ละรายการชัดเจนบนตาราง Pending Approvals', 'src/pages/WaitingApprovalList.vue'),
  item('20', 'CFO Role = vrf.suverify', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ', ['image19.png'], afterShots.history, 'แก้ไขแล้ว', 'ใช้ workflow status normalization ใน Approval History', 'หลังแก้ CFO เห็น status แบบมาตรฐาน เช่น Approved, Returned, Waiting for Approval แทนคำ raw/mixed language', 'src/pages/ApprovalHistory.vue'),
  item('21', 'CFO Role = vrf.suverify', 'เวลาของระบบบันทึกไม่ถูกต้อง', [], afterShots.history, 'แก้ไขแล้ว', 'แก้ utility แสดงวันที่เวลาให้เป็น Asia/Bangkok ทั้งระบบ', 'หลังแก้เวลาที่ CFO เห็นใน history เป็นเวลาประเทศไทย ไม่เพี้ยนจาก timezone', 'src/utils/dateUtils.js'),

  item('22', 'CEO Role = vrf.sumanager', 'หน้า Pending Approvals มี Status ภาษาอังกฤษปนไทย และไม่มีคอลัมน์ Status', ['image20.png'], afterShots.pending, 'แก้ไขแล้ว', 'ปรับ Pending Approvals กลาง เพิ่มคอลัมน์ Status และ normalize status', 'หลังแก้ CEO เห็น status ของรายการรออนุมัติชัดเจน ไม่ต้องเปิดเข้าไปดูทีละรายการเพื่อรู้สถานะ', 'src/pages/WaitingApprovalList.vue'),
  item('23', 'CEO Role = vrf.sumanager', 'หน้า Approval History มี Status ภาษาอังกฤษปนไทย ใช้คำไม่เป็นทางการ', ['image21.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ Approval History ให้ใช้คำแสดงผล status มาตรฐานเดียวกันทุก role', 'หลังแก้ CEO เห็นสถานะใน history เป็นคำเดียวกับ workflow ทั้งระบบ', 'src/pages/ApprovalHistory.vue'),
  item('24', 'CEO Role = vrf.sumanager', 'เวลาของระบบบันทึกไม่ถูกต้อง', [], afterShots.history, 'แก้ไขแล้ว', 'แก้ timezone conversion กลางใน frontend', 'หลังแก้เวลาที่ CEO เห็นบนหน้าจอตรงกับเวลาท้องถิ่นไทย', 'src/utils/dateUtils.js'),

  item('25', 'Accounting Manager Role = vrf.guard', 'หน้า Approval History มี Status ซ้ำ', ['image22.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ status display และ query/filter ให้ไม่เอาค่า step/status ซ้ำมาแสดงรวมกัน', 'หลังแก้ Accounting Manager เห็น Status เพียงค่าที่เป็นผลลัพธ์ workflow จริง ไม่ซ้ำซ้อน', 'src/pages/ApprovalHistory.vue, sql/2026-05-22_uat_workflow_fixes.sql'),
  item('26', 'Accounting Manager Role = vrf.guard', 'เวลาของระบบบันทึกไม่ถูกต้อง', ['image23.png', 'image24.png'], afterShots.history, 'แก้ไขแล้ว', 'แก้ date parsing/display กลางของ frontend เป็น Asia/Bangkok', 'หลังแก้เวลาในรายการ history แสดงถูกต้องตามเวลาไทย', 'src/utils/dateUtils.js'),
  item('27', 'Accounting Manager Role = vrf.guard', 'เวลาบันทึกที่แจ้งมาใน Auto Mail ไม่ถูกต้อง ฝากตรวจสอบทุก Step', ['image25.png'], afterShots.publicApprove, 'แก้ไข logic แล้ว / รอ SMTP relay', 'ปรับ backend email date formatting ให้ใช้ timezone Asia/Bangkok และใช้ content/link ภาษาอังกฤษที่อ่านได้', 'หลังแก้ template/link ปลายทางพร้อมใช้งาน แต่การ verify ส่ง mail จริงยังติด SMTP relay ปิด connection ระหว่างทดสอบ จึงต้องให้ทีม infrastructure/mail server ตรวจ relay เพิ่ม', 'D:/projects/approval_workflow_api/server.js', 'ตั้งเป็น Partial เพราะ code formatting แก้แล้ว แต่ยังไม่สามารถยืนยันการส่งจริงผ่าน SMTP ได้'),

  item('28', 'Purchasing Manager Role = security.requestor', 'หน้า Pending Approvals แต่ละรายการไม่มีคอลัมน์ Status ให้ดูว่าอยู่ที่ status ไหน', ['image26.png'], afterShots.pending, 'แก้ไขแล้ว', 'เพิ่มคอลัมน์ Status ใน Pending Approvals table', 'หลังแก้ Purchasing Manager เห็น status ของแต่ละรายการในตารางโดยตรง', 'src/pages/WaitingApprovalList.vue'),
  item('29', 'Purchasing Manager Role = security.requestor', 'หน้า Approval History มี Status สถานะซ้ำ', ['image27.png'], afterShots.history, 'แก้ไขแล้ว', 'ปรับ status normalization และไม่แสดงค่าซ้ำจาก query/filter', 'หลังแก้ Approval History แสดง status เดียวที่ถูกต้อง ไม่ซ้ำ', 'src/pages/ApprovalHistory.vue, src/utils/workflowText.js'),
  item('30', 'Purchasing Manager Role = security.requestor', 'เวลาของระบบบันทึกไม่ถูกต้อง', ['image28.png'], afterShots.history, 'แก้ไขแล้ว', 'แก้ datetime conversion เป็น Asia/Bangkok ใน utility กลาง', 'หลังแก้เวลาที่แสดงใน history ถูกต้องตามเวลาประเทศไทย', 'src/utils/dateUtils.js'),
]

const buildBody = (rels, mediaTargets) => {
  const body = []
  body.push(paragraph('Approval Workflow IT UAT - Before / After Update Report', { size: 34, bold: true, color: '135C31', after: 100 }))
  body.push(paragraph('รายงานนี้ทำใหม่โดยอ้างอิงข้อ UAT และรูปก่อนแก้จากไฟล์เดิม แล้วเทียบกับรูปหลังแก้ที่ capture จากระบบปัจจุบัน', { size: 22, color: '45685A', after: 120 }))
  body.push(paragraph(`วันที่จัดทำ: ${new Date().toISOString().slice(0, 10)}`, { size: 20, color: '45685A', after: 180 }))
  body.push(paragraph('ภาพรวมผลการแก้ไข', { size: 28, bold: true, color: '135C31', before: 120, after: 80 }))
  body.push(paragraph('รายการทั้งหมด 30 ข้อ: แก้ไขแล้ว 27 ข้อ, ชี้แจง scope 1 ข้อ, และ 2 ข้อที่เกี่ยวกับ Auto Email แก้ logic/backend แล้วแต่ยังต้องตรวจ SMTP relay เพิ่ม เพราะ mail server ปิด connection ระหว่างทดสอบ', { size: 22, after: 120 }))
  body.push(paragraph('หมายเหตุ: รูป “ก่อนแก้” ถูกดึงจากไฟล์ Approval Workflow IT UAT.docx เดิม ส่วนรูป “หลังแก้” เป็น screenshot ที่ capture หลังแก้จากระบบในโปรเจกต์นี้', { size: 20, color: '5A7A6B', after: 160 }))

  let currentRole = ''
  for (const entry of items) {
    if (entry.role !== currentRole) {
      currentRole = entry.role
      body.push(pageBreak())
      body.push(paragraph(currentRole, { size: 28, bold: true, color: '135C31', after: 140 }))
    }

    body.push(paragraph(`ข้อ ${entry.no}. ${entry.issue}`, { size: 24, bold: true, color: '1F4E79', before: 140, after: 80, keepNext: true }))
    body.push(bullet('สถานะหลังดำเนินการ', entry.status))
    body.push(bullet('ปัญหาจากไฟล์เดิม', entry.issue))
    body.push(bullet('สิ่งที่แก้ไข', entry.fix))
    body.push(bullet('ผลลัพธ์หลังแก้', entry.result))
    body.push(bullet('ไฟล์/ส่วนที่เกี่ยวข้อง', entry.files))
    if (entry.note) body.push(bullet('หมายเหตุ', entry.note))
    body.push(imageBlock(`รูปก่อนแก้จากไฟล์เดิม - ข้อ ${entry.no}`, originalMediaDir, entry.before, rels, mediaTargets))
    body.push(imageBlock(`รูปหลังแก้จากระบบปัจจุบัน - ข้อ ${entry.no}`, afterDir, entry.after, rels, mediaTargets))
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
      <w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="708" w:footer="708" w:gutter="0"/>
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

const now = new Date().toISOString()
const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:dcmitype="http://purl.org/dc/dcmitype/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Approval Workflow IT UAT - Before After TH</dc:title>
  <dc:creator>Codex</dc:creator>
  <cp:lastModifiedBy>Codex</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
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

for (const dir of [originalMediaDir, afterDir]) {
  if (!fs.existsSync(dir)) throw new Error(`Missing required image directory: ${dir}`)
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
const zipCommand = `
  Add-Type -AssemblyName System.IO.Compression;
  Add-Type -AssemblyName System.IO.Compression.FileSystem;
  $source = '${buildRoot.replaceAll("'", "''")}';
  $zipPath = '${zipFile.replaceAll("'", "''")}';
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create);
  try {
    Get-ChildItem -LiteralPath $source -Recurse -File | ForEach-Object {
      $entryName = $_.FullName.Substring($source.Length + 1).Replace([char]92, [char]47);
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null;
    }
  } finally {
    $zip.Dispose();
  }
`
cp.execFileSync('powershell.exe', ['-NoProfile', '-Command', zipCommand], { stdio: 'inherit' })
fs.renameSync(zipFile, outputFile)

console.log(outputFile)
console.log(`items=${items.length}`)
console.log(`images=${mediaTargets.length}`)
