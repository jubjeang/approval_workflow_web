const base = '/manual/screenshots'

const shots = {
  login: `${base}/01-login.png`,
  dashboardRequester: `${base}/02-dashboard-requester.png`,
  dashboardApprover: `${base}/03-dashboard-approver.png`,
  approvalRequests: `${base}/04-approval-requests.png`,
  createDocument: `${base}/05-create-document-modal.png`,
  editReturned: `${base}/06-edit-returned-document.png`,
  pendingApprovals: `${base}/07-pending-approvals.png`,
  pendingDetail: `${base}/08-pending-approval-detail.png`,
  history: `${base}/09-approval-history.png`,
  historyDetail: `${base}/10-history-detail.png`,
  publicApprove: `${base}/11-public-approve.png`,
  templateList: `${base}/12-template-list.png`,
  templateForm: `${base}/13-template-form.png`,
  userManagement: `${base}/14-user-management.png`,
  documentTypePicker: `${base}/15-document-type-picker.png`,
  approver2Config: `${base}/16-approver2-config.png`,
  applicationLogs: `${base}/17-application-logs.png`,
  reportView: `${base}/18-report-view.png`,
  userManual: `${base}/19-user-manual.png`,
  publicAcknowledge: `${base}/20-public-acknowledge.png`,
  attachmentsSecurity: `${base}/21-attachments-security.png`,
  userOrganizationSignature: `${base}/22-user-organization-signature.png`,
  adUserSync: `${base}/23-ad-user-sync.png`,
  templateDocumentTypePicker: `${base}/24-template-document-type-picker.png`,
  templateFreeForm: `${base}/25-template-free-form.png`,
}

export const manualDownloads = {
  th: '/manual/output/Approval-Workflow-System-User-Manual-TH.docx',
  en: '/manual/output/Approval-Workflow-System-User-Manual-EN.docx',
}

const englishManual = {
  title: 'Approval Workflow System User Manual',
  subtitle:
    'Updated user guide for the current Approval Workflow screens, including requester and approver flows, document-specific forms, reports, Approver2 configuration, public email approval and acknowledgement, reusable templates, user management, application logs, VAT calculation, attachments, and permission-based menus.',
  sections: [
    {
      title: '1. System Overview',
      intro:
        'Approval Workflow System is used to create payment or request documents, submit them into the approval workflow, track progress, and keep an auditable action history.',
      bullets: [
        'Requester users create documents, save drafts, submit for approval, revise returned documents, and monitor document status.',
        'Approver users review documents assigned to their current step and perform Approve, Reject, or Return actions.',
        'Admin users maintain application users and role assignments from User Management.',
        'The system now includes reusable request templates so repeated document details and item lines can be prepared faster.',
        'All dates and activity times are displayed in the local Thailand timezone used by the system.',
      ],
    },
    {
      title: '2. Roles, Permissions, and Visible Menus',
      intro:
        'The left menu is permission-based. Users only see the pages that match their assigned role or permission.',
      bullets: [
        'Requester role: sees My List, Approval History, User Manual, and Template.',
        'Approver role or approval:approve permission: sees Pending Approvals, Approval History, User Manual, and Template.',
        'Admin role or user:manage permission: sees User Management, Approver2 Config, and Application Logs, and can manage users, roles, active status, department Approver2 settings, and operational log review.',
        'A user can hold more than one role. For example, a user with both Requester and Approver roles can create requests and also approve assigned workflow steps.',
        'If a user cannot see a menu, confirm the role and permission assignment in User Management.',
      ],
    },
    {
      title: '3. Approval Levels and Amount-Based Routing',
      intro:
        'When a document is submitted, the system determines the required approval steps from the document type, requester department, configured roles, and total amount.',
      bullets: [
        'Approval steps are processed in sequence. A later step becomes active only after the previous step is approved.',
        'Higher total amounts can require additional approval levels such as Director, CEO, CFO, F&A Manager, or Admin.',
        'Approvers are mapped by workflow role and department. Returned documents are remapped when the requester submits the revised document again.',
        'Approver2 is controlled by branch and department configuration. A branch-department scope must be enabled for Approver2 and must have at least one active Approver2 user from the same branch and department assigned.',
        'If multiple approvers are assigned to the same step level, the system records the acting approver and can skip the remaining approvers at that same level when appropriate.',
      ],
    },
    {
      title: '4. Login Screen',
      intro:
        'Use the login screen to enter the application. The system validates the username and password, then loads the role and permission set for this application.',
      steps: [
        'Enter Username.',
        'Enter Password.',
        'Click Sign In.',
        'If login fails, check the username/password and confirm the user is registered for Approval Workflow.',
      ],
      image: shots.login,
      caption: 'Figure 1. Login screen',
    },
    {
      title: '5. Requester Dashboard',
      intro:
        'The dashboard gives requesters a live overview of documents in their department scope and quick access to the request list.',
      steps: [
        'Review summary cards for Approved, In Progress, Total, and Reject / Return.',
        'Use Latest Department Documents to see recently created or updated requests in the same department.',
        'Click Open List in Latest Department Documents to go to My List.',
        'Use Recent Activity to check the latest approval actions related to the account.',
        'If the account does not have approval permission, the pending approvals panel displays an informational message.',
      ],
      image: shots.dashboardRequester,
      caption: 'Figure 2. Requester dashboard',
    },
    {
      title: '6. Approver Dashboard',
      intro:
        'The approver dashboard includes the same high-level summary and adds pending items waiting for the signed-in approver.',
      steps: [
        'Review the summary cards for the current approval workload and results.',
        'Check Your Pending Approvals for documents waiting at the active workflow step.',
        'Click Open List to navigate to Pending Approvals.',
        'Open a pending document from the dashboard when immediate review is required.',
      ],
      image: shots.dashboardApprover,
      caption: 'Figure 3. Approver dashboard',
    },
    {
      title: '7. My List',
      intro:
        'My List is the requester work area for creating, searching, filtering, opening, editing, and deleting request documents.',
      steps: [
        'Use Search to find a request by document number, title, document type, or related text.',
        'Use Status to filter Draft, In Progress, Approved, Returned, or Rejected records.',
        'Click a row or action button to open the document detail.',
        'Edit and Delete are available only when the document is still Draft or when the returned document can be revised.',
        'Status wording is normalized in English so raw database values or mixed-language statuses are not shown to users.',
      ],
      image: shots.approvalRequests,
      caption: 'Figure 4. My List page',
    },
    {
      title: '8. Creating a New Document',
      intro:
        'Requesters create documents from the My List page. The form captures document header information, request items, financial calculation, attachments, and optional template data.',
      steps: [
        'Click Create Document.',
        'Select Document Type. The selected type controls document number generation and approval routing.',
        'Fill Country, Company, Business Unit, Department, Date request, Project Title Description, Pay-in to bank account, Notification e-mail, and Remark.',
        'Add item lines with Project Description, Qty, Price, and Unit.',
        'Review Subtotal, VAT, and Total Amount. VAT is read from the configurable system setting and displayed on the form.',
        'Attach supporting files when required. The display name is cleaned for readability even when the server stores a generated filename.',
        'Click Save Draft to keep the request editable, or Save & Submit to send it into workflow.',
        'After clicking Save Draft or Save & Submit, the button is disabled while the request is processing to prevent duplicate submissions.',
      ],
      image: shots.createDocument,
      caption: 'Figure 5. Create document form',
    },
    {
      title: '9. Editing a Returned Document',
      intro:
        'Returned documents go back to the requester for correction. The requester can edit the document and submit it again.',
      steps: [
        'Locate the returned document in My List.',
        'Click Edit to reopen the form.',
        'Review the approver remark to understand what needs to be corrected.',
        'Update document details, item lines, and attachments as required.',
        'Submit the document again. The workflow restarts from the first required approval step.',
      ],
      bullets: [
        'Document Type remains locked when editing a returned document to keep the document number and workflow rule consistent.',
        'When the returned document is submitted again, the system recalculates the workflow and remaps approvers from the current configuration.',
      ],
      image: shots.editReturned,
      caption: 'Figure 6. Editing a returned document',
    },
    {
      title: '10. Pending Approvals',
      intro:
        'Approvers use Pending Approvals to review documents currently assigned to their active approval step.',
      steps: [
        'Search by document number, title, requester, department, or related text.',
        'Use Status to filter the pending list.',
        'Click sortable table headers such as Requester or Department when you need to reorder the list.',
        'Review the Step and Status columns to understand the current workflow position.',
        'Click Open or click the row to open Approval Detail.',
      ],
      image: shots.pendingApprovals,
      caption: 'Figure 7. Pending Approvals page',
    },
    {
      title: '11. Approval Detail Window',
      intro:
        'The approval detail window is where approvers review the request and perform the approval action.',
      steps: [
        'Review Document Type and document header fields.',
        'Check Project Title Description, Pay-in to bank account, Notification e-mail, and requester Remark.',
        'Review item lines, Subtotal, VAT, and Total Amount.',
        'Open attached files if available.',
        'Review Approval Steps to understand the workflow sequence and current step.',
        'Review Approval History for previous actions, timestamps, actors, and remarks.',
        'Enter a remark when using Reject or Return. A clear remark helps the requester understand the next action.',
        'Click Approve, Reject, or Return. The success message matches the selected action.',
      ],
      image: shots.pendingDetail,
      caption: 'Figure 8. Approval detail window',
    },
    {
      title: '12. Approval History',
      intro:
        'Approval History is a read-only audit view for completed, rejected, returned, and in-progress documents visible to the signed-in user.',
      steps: [
        'Review the summary cards for Approved, Returned, Rejected, and In Progress counts.',
        'Use Search and Status to filter the records.',
        'Check Latest Result, Action Date, and Actor for the most recent action.',
        'Times are normalized for the system timezone to avoid UTC/local browser conversion issues.',
        'Click Open to inspect the document in read-only detail mode.',
      ],
      image: shots.history,
      caption: 'Figure 9. Approval History page',
    },
    {
      title: '13. History Detail Window',
      intro:
        'The history detail window displays the same document structure in read-only mode so users can audit the request without changing it.',
      steps: [
        'Review the document header, item lines, financial totals, and attachments.',
        'Use Approval Steps to understand which step approved, waited, returned, rejected, skipped, or was cancelled.',
        'Read Approval History for timestamps, actors, action results, and remarks.',
        'Use Close when the review is complete.',
      ],
      image: shots.historyDetail,
      caption: 'Figure 10. History detail window',
    },
    {
      title: '14. Approving from an Email Link',
      intro:
        'Approval emails can include a public approval link. The receiver can review and act from the public page without opening the internal menu.',
      steps: [
        'Open the approval email.',
        'Click the public approval link.',
        'Review the document detail, items, totals, attachments, approval steps, and history.',
        'Enter a remark when rejecting or returning.',
        'Click Approve, Reject, or Return.',
        'After the action is completed, the token is marked as used so the same approval link cannot be reused for another action.',
      ],
      bullets: [
        'The public link is generated for the target approver and has an expiration date.',
        'If the token is expired, revoked, or already used, the system will block the action.',
      ],
      image: shots.publicApprove,
      caption: 'Figure 11. Public approval page from email link',
    },
    {
      title: '15. Template List',
      intro:
        'Template helps users reuse common request details and item lines. This reduces repeated typing and keeps request content consistent across a department.',
      steps: [
        'Open Template from the left menu.',
        'Use Search to find a template by name, document type, or description.',
        'Use Type to filter by document type.',
        'Use Status to filter Active or inactive templates.',
        'Click Create Template to add a reusable template when your role permits it.',
        'Click View or Edit in the Actions column to inspect or update an existing template.',
      ],
      bullets: [
        'Requester users can create and edit templates they own or can access within their department scope.',
        'Admin or user:manage users can include inactive templates and manage a broader template set.',
      ],
      image: shots.templateList,
      caption: 'Figure 12. Template list page',
    },
    {
      title: '16. Creating or Editing a Template',
      intro:
        'The template form stores reusable values that can later populate a new approval document.',
      steps: [
        'Enter Template Name.',
        'Select Document Type.',
        'Confirm Status is Active when the template should be available for use.',
        'Confirm Department. Department controls the sharing scope for department templates.',
        'Enter Notification e-mail, Description, Project Title Description, Pay-in to bank account, and Remark when applicable.',
        'Add item rows with Project Description, Qty, and Price.',
        'Review Subtotal and item amounts.',
        'Click Save Template.',
      ],
      bullets: [
        'Inactive templates are kept for history but are hidden from normal requester selection.',
      ],
      image: shots.templateForm,
      caption: 'Figure 13. Create Template form',
    },
    {
      title: '17. User Management',
      intro:
        'User Management is available to Admin users or users with user:manage permission. It controls who can use the application and which roles they hold.',
      steps: [
        'Open User Management from the left menu.',
        'Review Total Users, Filtered, Roles, and Permissions summary cards.',
        'Use Search to find a user by name, username, or department.',
        'Use Role to filter users by assigned application role.',
        'Click Add User to register an existing GFCS user into the application.',
        'Click Edit to update role assignments or active status.',
      ],
      bullets: [
        'Role badges show which application roles are assigned to each user.',
        'Access Summary shows the number and grouping of effective permissions.',
        'Deactivating a user removes access without deleting historical approval data.',
      ],
      image: shots.userManagement,
      caption: 'Figure 14. User Management page',
    },
    {
      title: '18. Approver2 Configuration',
      intro:
        'Approver2 Configuration is available to Admin users or users with user:manage permission. It controls which departments must pass the Approver2 step and who can approve that step for each department.',
      steps: [
        'Open Approver2 Config from the left menu.',
        'Use Search or Status to find the target branch and department.',
        'Turn on Require Approver2 for branch-department scopes that must include the Approver2 step.',
        'Select an active user with the Approver2 role from the same branch and department, then click Add.',
        'Remove an assigned Approver2 user from the branch-department scope when the user should no longer receive that step.',
      ],
      bullets: [
        'Only users who currently have the Approver2 role and belong to the same branch and department can be selected.',
        'If a branch-department scope is enabled but no Approver2 user is assigned, new submissions for that scope are blocked with a configuration error so the workflow does not start with a missing approver.',
        'This setting affects only the Approver2 step. Approver, Director, CEO, CFO, F&A Manager, Admin, and other workflow roles keep their existing routing rules.',
        'Drafts or returned documents use the latest configuration when submitted again. Documents already in progress keep their current generated approval steps.',
      ],
    },
    {
      title: '19. Document Status Definitions',
      intro: 'Document status reflects the overall state of a request.',
      bullets: [
        'Draft: The request is saved but has not been submitted into the workflow.',
        'In Progress: The request is in workflow and waiting for one or more approval steps.',
        'Approved: All required approval steps are complete.',
        'Returned: The approver returned the request to the requester for revision. The requester can edit and submit again.',
        'Rejected: The approver rejected the request and the workflow ended.',
      ],
    },
    {
      title: '20. Approval Step Status Definitions',
      intro: 'Each approval step has its own status in addition to the overall document status.',
      bullets: [
        'Pending: This step is active and waiting for the assigned approver.',
        'Waiting: This step is not active yet because an earlier step has not been approved.',
        'Approved: The approver approved this step.',
        'Returned: The approver returned the document at this step. Later steps are cancelled and the document goes back to the requester.',
        'Rejected: The approver rejected this step. Later steps are cancelled.',
        'Skipped: Another approver at the same step level already acted, so this step no longer requires action.',
        'Cancelled: This step was cancelled because the document was returned or rejected earlier in the workflow.',
      ],
    },
  ],
}

const thaiManual = {
  title: 'คู่มือการใช้งานระบบ Approval Workflow',
  subtitle:
    'คู่มือฉบับปรับปรุงสำหรับหน้าจอปัจจุบันของระบบ Approval Workflow ครอบคลุมการสร้างเอกสารของผู้ขอ การอนุมัติของผู้อนุมัติ การตั้งค่า Approver2 การอนุมัติผ่านลิงก์อีเมล Template, User Management, สถานะเอกสาร, VAT, ไฟล์แนบ และเมนูตามสิทธิ์ผู้ใช้',
  sections: [
    {
      title: '1. ภาพรวมระบบ',
      intro:
        'Approval Workflow System ใช้สำหรับสร้างเอกสารคำขอ ส่งเข้ากระบวนการอนุมัติ ติดตามสถานะ และเก็บประวัติการดำเนินการเพื่อใช้ตรวจสอบย้อนหลัง',
      bullets: [
        'ผู้ขอ (Requester) สามารถสร้างเอกสาร บันทึกฉบับร่าง ส่งอนุมัติ แก้ไขเอกสารที่ถูกส่งคืน และติดตามสถานะได้',
        'ผู้อนุมัติ (Approver) สามารถตรวจสอบเอกสารที่มาถึงขั้นตอนของตน และเลือก Approve, Reject หรือ Return',
        'ผู้ดูแลระบบ (Admin) จัดการผู้ใช้และสิทธิ์การใช้งานผ่านหน้า User Management',
        'ระบบมี Template สำหรับบันทึกข้อมูลคำขอและรายการที่ใช้บ่อย เพื่อลดการกรอกข้อมูลซ้ำ',
        'วันที่และเวลาของกิจกรรมแสดงตาม timezone ประเทศไทยตามที่ระบบใช้งานจริง',
      ],
    },
    {
      title: '2. บทบาท สิทธิ์ และเมนูที่มองเห็น',
      intro:
        'เมนูด้านซ้ายของระบบแสดงตาม role และ permission ของผู้ใช้ ผู้ใช้จะเห็นเฉพาะหน้าที่ตนมีสิทธิ์ใช้งาน',
      bullets: [
        'ผู้ขอ Requester เห็นเมนู My List, Approval History, User Manual และ Template',
        'ผู้อนุมัติ Approver หรือผู้ที่มี permission approval:approve: เห็นเมนู Pending Approvals, Approval History, User Manual และ Template',
        'ผู้ดูแลระบบ Admin หรือผู้ที่มี permission user:manage: เห็นเมนู User Management และ Approver2 Config สามารถจัดการผู้ใช้/บทบาท/สถานะ active และการตั้งค่า Approver2 รายแผนกได้',
        'ผู้ใช้หนึ่งคนสามารถมีหลายบทบาทได้ เช่น เป็นทั้ง Requester และ Approver',
        'หากผู้ใช้ไม่เห็นเมนูที่ควรเห็น ให้ตรวจสอบ role และ permission ในหน้า User Management',
      ],
    },
    {
      title: '3. ระดับการอนุมัติและการกำหนดเส้นทางตามยอดเงิน',
      intro:
        'เมื่อส่งเอกสารเข้าระบบ ระบบจะกำหนดขั้นตอนอนุมัติจากประเภทเอกสาร แผนกของผู้ขอ บทบาทผู้อนุมัติ และยอดเงินรวมของเอกสาร',
      bullets: [
        'ขั้นตอนอนุมัติทำงานตามลำดับ ขั้นตอนถัดไปจะเริ่มทำงานเมื่อขั้นตอนก่อนหน้าอนุมัติแล้ว',
        'ยอดเงินที่สูงขึ้นอาจต้องผ่านระดับอนุมัติเพิ่ม เช่น Director, CEO, CFO, F&A Manager หรือ Admin',
        'ระบบ map ผู้อนุมัติตาม workflow role และ department และจะ map ใหม่เมื่อเอกสารที่ถูกส่งคืนถูก submit อีกครั้ง',
        'กรณีมีผู้อนุมัติหลายคนในระดับเดียวกัน ระบบบันทึกผู้ที่ดำเนินการจริง และสามารถข้ามผู้อนุมัติคนอื่นในระดับเดียวกันได้ตาม workflow',
      ],
    },
    {
      title: '4. หน้า Login',
      intro:
        'หน้า Login ใช้เข้าสู่ระบบ ระบบจะตรวจสอบ username/password และโหลด role/permission ของผู้ใช้สำหรับ application นี้',
      steps: [
        'กรอก Username',
        'กรอก Password',
        'กด Sign In',
        'หากเข้าสู่ระบบไม่ได้ ให้ตรวจสอบ username/password และตรวจสอบว่าผู้ใช้นั้นถูก register ใน Approval Workflow แล้ว',
      ],
      image: shots.login,
      caption: 'รูปที่ 1. หน้า Login',
    },
    {
      title: '5. Dashboard สำหรับผู้ขอ',
      intro:
        'Dashboard ช่วยให้ผู้ขอดูภาพรวมเอกสารในขอบเขตแผนกของตน และเข้าถึงรายการเอกสารได้รวดเร็ว',
      steps: [
        'ดูการ์ดสรุป Approved, In Progress, Total และ Reject / Return',
        'ดู Latest Department Documents เพื่อเห็นเอกสารล่าสุดในแผนก',
        'กด Open List ใน Latest Department Documents เพื่อไปหน้า My List',
        'ดู Recent Activity เพื่อตรวจสอบกิจกรรมล่าสุดที่เกี่ยวข้องกับบัญชีนี้',
        'ถ้าบัญชีไม่มีสิทธิ์อนุมัติ ระบบจะแสดงข้อความแจ้งในส่วน Your Pending Approvals',
      ],
      image: shots.dashboardRequester,
      caption: 'รูปที่ 2. Dashboard สำหรับผู้ขอ',
    },
    {
      title: '6. Dashboard สำหรับผู้อนุมัติ',
      intro:
        'Dashboard ของผู้อนุมัติแสดงภาพรวมเช่นเดียวกับผู้ขอ และเพิ่มรายการที่รออนุมัติในขั้นตอนปัจจุบันของผู้ใช้',
      steps: [
        'ดูการ์ดสรุปภาระงานและผลการอนุมัติ',
        'ตรวจสอบ Your Pending Approvals เพื่อดูเอกสารที่รอการดำเนินการ',
        'กด Open List เพื่อไปหน้า Pending Approvals',
        'เปิดเอกสารจาก Dashboard เมื่อต้องตรวจสอบทันที',
      ],
      image: shots.dashboardApprover,
      caption: 'รูปที่ 3. Dashboard สำหรับผู้อนุมัติ',
    },
    {
      title: '7. หน้า My List',
      intro:
        'My List เป็นพื้นที่ทำงานของผู้ขอสำหรับสร้าง ค้นหา กรอง เปิดดู แก้ไข และลบเอกสารคำขอ',
      steps: [
        'ใช้ Search เพื่อค้นหาจากเลขเอกสาร ชื่อเรื่อง ประเภทเอกสาร หรือข้อความที่เกี่ยวข้อง',
        'ใช้ Status เพื่อกรอง Draft, In Progress, Approved, Returned หรือ Rejected',
        'คลิกแถวหรือปุ่ม action เพื่อเปิดรายละเอียดเอกสาร',
        'Edit และ Delete ใช้ได้เฉพาะเอกสาร Draft หรือเอกสาร Returned ที่สามารถแก้ไขได้',
        'ระบบปรับคำสถานะให้เป็นมาตรฐานภาษาอังกฤษ ไม่แสดงค่า raw หรือสถานะปนภาษา',
      ],
      image: shots.approvalRequests,
      caption: 'รูปที่ 4. หน้า My List',
    },
    {
      title: '8. การสร้างเอกสารใหม่',
      intro:
        'ผู้ขอสร้างเอกสารจากหน้า My List โดยกรอกข้อมูลส่วนหัว รายการ ยอดเงิน ไฟล์แนบ และอาจใช้ข้อมูลจาก Template ได้',
      steps: [
        'กด Create Document',
        'เลือก Document Type ซึ่งมีผลต่อเลขเอกสารและ workflow',
        'กรอก Country, Company, Business Unit, Department, Date request, Project Title Description, Pay-in to bank account, Notification e-mail และ Remark',
        'เพิ่มรายการในตาราง Items โดยกรอก Project Description, Qty, Price และ Unit',
        'ตรวจสอบ Subtotal, VAT และ Total Amount โดย VAT อ่านจากค่าตั้งค่าของระบบ',
        'แนบไฟล์ประกอบตามความจำเป็น ระบบจะแสดงชื่อไฟล์ให้อ่านง่าย แม้ชื่อไฟล์ที่เก็บจริงใน server จะถูกเติม prefix',
        'กด Save Draft เพื่อเก็บเป็นฉบับร่าง หรือ Save & Submit เพื่อส่งเข้า workflow',
        'เมื่อกด Save Draft หรือ Save & Submit แล้ว ปุ่มจะถูก disable ระหว่างประมวลผลเพื่อป้องกันการกดซ้ำจนเกิดข้อมูลซ้ำ',
      ],
      image: shots.createDocument,
      caption: 'รูปที่ 5. ฟอร์มสร้างเอกสาร',
    },
    {
      title: '9. การแก้ไขเอกสารที่ถูกส่งคืน',
      intro:
        'เอกสาร Returned จะกลับมาที่ผู้ขอเพื่อแก้ไข ผู้ขอสามารถปรับข้อมูลและส่งเข้ากระบวนการอีกครั้ง',
      steps: [
        'ค้นหาเอกสารที่มีสถานะ Returned ในหน้า My List',
        'กด Edit เพื่อเปิดฟอร์ม',
        'อ่าน remark จากผู้อนุมัติเพื่อเข้าใจสิ่งที่ต้องแก้ไข',
        'แก้ไขข้อมูล รายการ และไฟล์แนบตามที่ต้องการ',
        'Submit อีกครั้ง ระบบจะเริ่ม workflow ใหม่ตั้งแต่ขั้นตอนแรก',
      ],
      bullets: [
        'Document Type จะถูก lock เมื่อแก้ไขเอกสาร Returned เพื่อให้เลขเอกสารและ workflow rule สอดคล้องเดิม',
        'เมื่อ submit ใหม่ ระบบจะคำนวณ workflow และ map approver ตาม configuration ปัจจุบันอีกครั้ง',
      ],
      image: shots.editReturned,
      caption: 'รูปที่ 6. การแก้ไขเอกสาร Returned',
    },
    {
      title: '10. หน้า Pending Approvals',
      intro:
        'ผู้อนุมัติใช้หน้า Pending Approvals เพื่อตรวจสอบเอกสารที่มาถึงขั้นตอนอนุมัติของตน',
      steps: [
        'ค้นหาจากเลขเอกสาร ชื่อเรื่อง ผู้ขอ แผนก หรือข้อความที่เกี่ยวข้อง',
        'ใช้ Status เพื่อกรองรายการ',
        'คลิกหัวตาราง เช่น Requester หรือ Department เพื่อเรียงลำดับข้อมูล',
        'ดูคอลัมน์ Step และ Status เพื่อเข้าใจตำแหน่งปัจจุบันของ workflow',
        'กด Open หรือคลิกแถวเพื่อเปิด Approval Detail',
      ],
      image: shots.pendingApprovals,
      caption: 'รูปที่ 7. หน้า Pending Approvals',
    },
    {
      title: '11. หน้าต่าง Approval Detail',
      intro:
        'Approval Detail เป็นหน้าต่างที่ผู้อนุมัติใช้ตรวจสอบเอกสารและดำเนินการอนุมัติ',
      steps: [
        'ตรวจสอบ Document Type และข้อมูลส่วนหัวเอกสาร',
        'ตรวจสอบ Project Title Description, Pay-in to bank account, Notification e-mail และ Remark จากผู้ขอ',
        'ตรวจสอบรายการสินค้า/บริการ Subtotal, VAT และ Total Amount',
        'เปิดไฟล์แนบถ้ามี',
        'ตรวจสอบ Approval Steps เพื่อดู workflow และขั้นตอนปัจจุบัน',
        'ตรวจสอบ Approval History เพื่อดูการดำเนินการก่อนหน้า เวลา ผู้ดำเนินการ และ remark',
        'กรอก remark เมื่อต้อง Reject หรือ Return เพื่อให้ผู้ขอเข้าใจเหตุผล',
        'กด Approve, Reject หรือ Return โดยข้อความสำเร็จจะแสดงตรงกับ action ที่เลือก',
      ],
      image: shots.pendingDetail,
      caption: 'รูปที่ 8. หน้าต่าง Approval Detail',
    },
    {
      title: '12. หน้า Approval History',
      intro:
        'Approval History เป็นหน้าดูย้อนหลังแบบ read-only สำหรับเอกสารที่ผู้ใช้มีสิทธิ์เห็น ทั้ง Approved, Returned, Rejected และ In Progress',
      steps: [
        'ดูการ์ดสรุป Approved, Returned, Rejected และ In Progress',
        'ใช้ Search และ Status เพื่อกรองข้อมูล',
        'ดู Latest Result, Action Date และ Actor เพื่อทราบ action ล่าสุด',
        'เวลาที่แสดงถูกปรับตาม timezone ระบบเพื่อลดปัญหา UTC/local browser conversion',
        'กด Open เพื่อดูรายละเอียดเอกสารแบบ read-only',
      ],
      image: shots.history,
      caption: 'รูปที่ 9. หน้า Approval History',
    },
    {
      title: '13. หน้าต่าง History Detail',
      intro:
        'History Detail แสดงเอกสารในโหมดอ่านอย่างเดียว เพื่อใช้ตรวจสอบย้อนหลังโดยไม่แก้ไขข้อมูล',
      steps: [
        'ตรวจสอบข้อมูลส่วนหัว รายการ ยอดเงิน และไฟล์แนบ',
        'ดู Approval Steps เพื่อเข้าใจขั้นตอนที่ Approved, Waiting, Returned, Rejected, Skipped หรือ Cancelled',
        'อ่าน Approval History เพื่อดูเวลา ผู้ดำเนินการ ผลลัพธ์ และ remark',
        'กด Close เมื่อดูข้อมูลเสร็จ',
      ],
      image: shots.historyDetail,
      caption: 'รูปที่ 10. หน้าต่าง History Detail',
    },
    {
      title: '14. การอนุมัติจากลิงก์ในอีเมล',
      intro:
        'อีเมลแจ้งอนุมัติสามารถมี public approval link ผู้รับสามารถเปิดหน้ารายละเอียดและดำเนินการได้โดยไม่ต้องเปิดเมนูภายในระบบ',
      steps: [
        'เปิดอีเมลแจ้งอนุมัติ',
        'คลิกลิงก์อนุมัติ',
        'ตรวจสอบรายละเอียดเอกสาร รายการ ยอดเงิน ไฟล์แนบ Approval Steps และ Approval History',
        'กรอก remark เมื่อต้อง Reject หรือ Return',
        'กด Approve, Reject หรือ Return',
        'หลังดำเนินการ token จะถูก mark ว่าใช้แล้ว เพื่อป้องกันการใช้ลิงก์เดิมซ้ำ',
      ],
      bullets: [
        'public link ถูกสร้างสำหรับผู้อนุมัติเป้าหมายและมีวันหมดอายุ',
        'หาก token หมดอายุ ถูก revoke หรือถูกใช้ไปแล้ว ระบบจะไม่อนุญาตให้ดำเนินการ',
      ],
      image: shots.publicApprove,
      caption: 'รูปที่ 11. หน้าอนุมัติผ่าน public email link',
    },
    {
      title: '15. หน้า Template List',
      intro:
        'Template ช่วยบันทึกข้อมูลคำขอและรายการที่ใช้บ่อย ทำให้สร้างเอกสารซ้ำ ๆ ได้เร็วขึ้นและมีรูปแบบสม่ำเสมอภายในแผนก',
      steps: [
        'เปิดเมนู Template',
        'ใช้ Search เพื่อค้นหาจากชื่อ template, document type หรือ description',
        'ใช้ Type เพื่อกรองประเภทเอกสาร',
        'ใช้ Status เพื่อกรอง Active หรือ inactive template',
        'กด Create Template เพื่อสร้าง template ใหม่ เมื่อ role ของผู้ใช้อนุญาต',
        'กด View หรือ Edit ในคอลัมน์ Actions เพื่อดูหรือแก้ไข template',
      ],
      bullets: [
        'Requester สามารถสร้างและแก้ไข template ที่ตนมีสิทธิ์ในขอบเขตแผนก',
        'Admin หรือ user:manage สามารถดู inactive template และจัดการ template ได้กว้างกว่า',
      ],
      image: shots.templateList,
      caption: 'รูปที่ 12. หน้า Template List',
    },
    {
      title: '16. การสร้างหรือแก้ไข Template',
      intro:
        'ฟอร์ม Template ใช้เก็บค่าที่ต้องการนำกลับมาใช้เมื่อต้องสร้างเอกสารใหม่',
      steps: [
        'กรอก Template Name',
        'เลือก Document Type',
        'ตรวจสอบ Status ให้เป็น Active หากต้องการเปิดให้ใช้งาน',
        'ตรวจสอบ Department ซึ่งใช้กำหนด scope การแชร์ template',
        'กรอก Notification e-mail, Description, Project Title Description, Pay-in to bank account และ Remark ตามต้องการ',
        'เพิ่มรายการ item โดยกรอก Project Description, Qty และ Price',
        'ตรวจสอบ Subtotal และ amount ของรายการ',
        'กด Save Template',
      ],
      bullets: [
        'Inactive template จะยังถูกเก็บไว้ แต่จะถูกซ่อนจากการเลือกใช้งานปกติ',
      ],
      image: shots.templateForm,
      caption: 'รูปที่ 13. ฟอร์ม Create Template',
    },
    {
      title: '17. หน้า User Management',
      intro:
        'User Management ใช้ได้เฉพาะ Admin หรือผู้ที่มี permission user:manage เพื่อควบคุมผู้ใช้ บทบาท และสิทธิ์เข้าใช้งาน application',
      steps: [
        'เปิดเมนู User Management',
        'ดูการ์ดสรุป Total Users, Filtered, Roles และ Permissions',
        'ใช้ Search เพื่อค้นหาจากชื่อ username หรือ department',
        'ใช้ Role เพื่อกรองตาม application role',
        'กด Add User เพื่อเพิ่มผู้ใช้ GFCS เข้าสู่ application',
        'กด Edit เพื่อปรับ role หรือสถานะ active',
      ],
      bullets: [
        'Role badges แสดงบทบาทที่ผู้ใช้ได้รับ',
        'Access Summary แสดงจำนวนและกลุ่ม permission ที่ผู้ใช้มีผลจริง',
        'การ deactivate ผู้ใช้จะปิดสิทธิ์เข้าใช้งาน โดยไม่ลบข้อมูล approval history เดิม',
      ],
      image: shots.userManagement,
      caption: 'รูปที่ 14. หน้า User Management',
    },
    {
      title: '18. การตั้งค่า Approver2',
      intro:
        'หน้า Approver2 Config ใช้สำหรับ Admin หรือผู้ที่มี permission user:manage เพื่อกำหนดว่าสาขาและแผนกใดต้องผ่านขั้นตอน Approver2 และกำหนดผู้อนุมัติ Approver2 ของสาขาและแผนกนั้น',
      steps: [
        'เปิดเมนู Approver2 Config จากเมนูด้านซ้าย',
        'ใช้ Search หรือ Status เพื่อค้นหาสาขาและแผนกที่ต้องการตั้งค่า',
        'เปิด Require Approver2 สำหรับสาขาและแผนกที่ต้องมีขั้นตอน Approver2',
        'เลือกผู้ใช้ที่มี role Approver2 และอยู่ในสาขาและแผนกเดียวกัน จากนั้นกด Add',
        'ลบผู้ใช้ Approver2 ออกจากสาขาและแผนกเมื่อไม่ต้องการให้รับขั้นตอนนี้แล้ว',
      ],
      bullets: [
        'ระบบจะแสดงให้เลือกเฉพาะผู้ใช้ที่ยัง active มี role Approver2 และอยู่สาขา/แผนกเดียวกับ scope ที่กำลังตั้งค่า',
        'ถ้าเปิดใช้ Approver2 ให้สาขาและแผนกแล้ว แต่ยังไม่กำหนดผู้อนุมัติ Approver2 ระบบจะไม่ให้เริ่ม workflow ใหม่ของ scope นั้น เพื่อป้องกันขั้นตอนอนุมัติที่ไม่มีผู้รับผิดชอบ',
        'การตั้งค่านี้มีผลเฉพาะขั้นตอน Approver2 เท่านั้น ไม่กระทบ role Approver, Director, CEO, CFO, F&A Manager, Admin หรือ role อื่น ๆ',
        'เอกสาร Draft หรือ Returned จะใช้ค่าตั้งค่าล่าสุดเมื่อ submit ใหม่ ส่วนเอกสารที่อยู่ระหว่างดำเนินการแล้วจะยังใช้ approval steps ที่สร้างไว้เดิม',
      ],
    },
    {
      title: '19. คำอธิบายสถานะเอกสาร',
      intro: 'Document Status แสดงสถานะโดยรวมของคำขอ',
      bullets: [
        'Draft: เอกสารถูกบันทึกไว้ แต่ยังไม่ได้ส่งเข้า workflow',
        'In Progress: เอกสารอยู่ใน workflow และรอขั้นตอนอนุมัติ',
        'Approved: เอกสารผ่านทุกขั้นตอนอนุมัติแล้ว',
        'Returned: ผู้อนุมัติส่งเอกสารกลับให้ผู้ขอแก้ไข ผู้ขอสามารถแก้ไขและ submit ใหม่ได้',
        'Rejected: เอกสารถูกปฏิเสธและ workflow สิ้นสุด',
      ],
    },
    {
      title: '20. คำอธิบายสถานะขั้นตอนอนุมัติ',
      intro: 'แต่ละ approval step มีสถานะของตนเอง แยกจากสถานะรวมของเอกสาร',
      bullets: [
        'Pending: ขั้นตอนนี้ active และรอผู้อนุมัติที่ได้รับมอบหมายดำเนินการ',
        'Waiting: ขั้นตอนนี้ยังไม่ active เพราะขั้นตอนก่อนหน้ายังไม่อนุมัติ',
        'Approved: ผู้อนุมัติอนุมัติขั้นตอนนี้แล้ว',
        'Returned: ผู้อนุมัติส่งคืนเอกสารในขั้นตอนนี้ ขั้นตอนถัดไปถูกยกเลิกและเอกสารกลับไปที่ผู้ขอ',
        'Rejected: ผู้อนุมัติปฏิเสธในขั้นตอนนี้ ขั้นตอนถัดไปถูกยกเลิก',
        'Skipped: ผู้อนุมัติคนอื่นในระดับเดียวกันดำเนินการแล้ว ขั้นตอนนี้จึงไม่ต้องดำเนินการต่อ',
        'Cancelled: ขั้นตอนนี้ถูกยกเลิกเพราะเอกสารถูกส่งคืนหรือปฏิเสธก่อนหน้า',
      ],
    },
  ],
}

englishManual.sections.push(
  {
    title: '21. Document Types and Type-Specific Forms',
    intro:
      'After clicking Create Document, select the document type that matches the business purpose. Each type can display different fields, calculations, validation rules, workflow routing, and downloadable report layout.',
    bullets: [
      'Only Free Form and LAR are currently enabled for selection. The other document type cards below are shown for reference but appear greyed out and cannot be clicked; contact an administrator if a disabled type must be re-enabled.',
      'Free Form: records urgency, subject, recipients, CC users, and rich-text details for requests that do not use a fixed financial form.',
      'LAR (Lease Appropriation Request): records lease appropriation details and produces the matching LAR report. Lease Period (a whole number plus Month or Year) is required and sits above Compare No. Approval order: Document Creator, Department Head, Verify1, Verify2, Financial Controller, MD, CFO, CEO. After the final approval the Admin is emailed to issue the PO (notification only, no approval needed). CFO and CEO remain amount-conditional.',
      'Advance: records an advance payment request, including the required date and advance-specific information. (Currently disabled in the picker.)',
      'Advanced Settlement: selects an approved advance reference, shows the advanced amount, and records dated expense lines, VAT, withholding tax, and the amount to return. (Currently disabled in the picker.)',
      'Petty Cash: records petty-cash reimbursement lines; VAT is not added by the standard VAT calculation. (Currently disabled in the picker.)',
      'Petty Cash Settlement: records the fixed list of expense categories with A/C codes; each row\'s amount before VAT, VAT 7%, and withholding tax (3%/5%) are entered manually, and the net paid amount is calculated automatically. Has no Account Number field.',
      'CAR (Capital Appropriation Request): records capital expenditure details and cost-sheet allocation when applicable. (Currently disabled in the picker.)',
      'DAR (Disposal Appropriation Request): records asset class plus original/revaluation cost, accumulated depreciation, and net book value information. Approval order: Document Creator, Department Head, Verify1, Verify2, Verify3, Financial Controller, MD, CFO, CEO. After the final approval the Admin department is emailed to proceed with the asset sale (notification only, no approval needed). CFO remains amount-conditional. (Currently disabled in the picker.)',
      'NONCAP: records non-capital expenditure details and the relevant cost-sheet allocation. (Currently disabled in the picker.)',
      'Compare Form: records multiple vendors, item prices, totals, price variance, commercial terms, and procurement comments. (Currently disabled in the picker.)',
      'Which document types are enabled is a system configuration setting and can change; the on-screen picker always reflects the current setting.',
    ],
    image: shots.documentTypePicker,
    caption: 'Figure 15. Current document type selection page',
  },
  {
    title: '22. Reports and Excel Downloads',
    intro:
      'The system can produce a report from saved document data. Supported financial document types use the matching company Excel form, while Free Form uses its dedicated printable report view.',
    steps: [
      'Open a saved document from My List, Pending Approvals, or Approval History.',
      'Use the Report or Excel action available for that document.',
      'Review the generated document number, requester information, header fields, item lines, amounts, and approval information.',
      'Save the generated file using the browser download prompt and open it in Microsoft Excel to verify page layout before printing or forwarding it.',
    ],
    bullets: [
      'Excel templates are available for Advance, Advanced Settlement, CAR, DAR, LAR, NONCAP, Petty Cash, and Compare Form.',
      'The report reflects the latest saved data. Save edits before generating it.',
      'Do not overwrite formulas, company formatting, or approval evidence in an exported report unless the business process explicitly permits it.',
    ],
    image: shots.reportView,
    caption: 'Figure 18. Generated report with Print, PDF, and Excel actions',
  },
  {
    title: '23. Free Form Email Acknowledgement',
    intro:
      'A Free Form request can send an acknowledgement link to an email recipient. This confirms that the recipient has seen the document and is separate from an approval action.',
    steps: [
      'Open the acknowledgement email and click its link.',
      'Review urgency, subject, To, CC, sanitized rich-text details, items, totals, and attachments.',
      'Click Acknowledge once the document has been read.',
      'The page records the acknowledgement time and prevents a second acknowledgement with the same completed token.',
    ],
    bullets: [
      'An invalid or expired token cannot be used.',
      'Acknowledge does not mean Approve. Approval links continue to use the Approve, Reject, and Return actions described in section 14.',
    ],
    image: shots.publicAcknowledge,
    caption: 'Figure 20. Public Free Form acknowledgement page',
  },
  {
    title: '24. Application Logs (Admin)',
    intro:
      'Application Logs is available to Admin users or users with user:manage permission. It provides operational evidence for frontend events, backend requests, warnings, and errors.',
    steps: [
      'Open Application Logs from the left menu.',
      'Review Total Logs, Current Page, Errors, and Warnings summary cards.',
      'Filter by keyword, level, source, event type, From date/time, or To date/time, then click Search.',
      'Sort by a table heading or change Rows to review a different page size.',
      'Click a log row to inspect its correlation ID, IP address, user agent, structured details, and stack trace when present.',
      'Use Refresh to retrieve the latest activity and Clear to reset all filters.',
    ],
    bullets: [
      'Use Correlation ID to connect related frontend and backend events during troubleshooting.',
      'Application logs can contain technical or user-related information. Share log details only with authorized support personnel.',
    ],
    image: shots.applicationLogs,
    caption: 'Figure 17. Application Logs page',
  },
  {
    title: '25. Attachments, Security, and Troubleshooting',
    bullets: [
      'Attach only business-relevant files and verify each displayed filename before submission. The system supports up to four approval attachments where enabled.',
      'If an attachment does not open, confirm network access and ask support to verify that the stored file still exists; do not repeatedly resubmit the document merely to recover a missing file.',
      'If a menu is missing or the Forbidden page appears, ask an administrator to verify the application role and effective permissions.',
      'If submission is blocked for Approver2 configuration, the administrator must enable the correct branch-department scope and assign at least one active Approver2 user in that same scope.',
      'If totals look incorrect, verify quantities, prices, VAT-applicable document type, VAT setting, withholding tax, and settlement lines before saving again.',
      'Never forward a public approval or acknowledgement link. Sign out after using a shared computer and report suspicious or unexpected approval emails to support.',
    ],
    image: shots.attachmentsSecurity,
    caption: 'Figure 21. Attachment area and document submission controls',
  }
)

englishManual.sections.find((section) => section.title.startsWith('18.')).image = shots.approver2Config
englishManual.sections.find((section) => section.title.startsWith('18.')).caption =
  'Figure 16. Approver2 Configuration page'
englishManual.sections.push({
  title: '26. Using the On-Screen User Manual',
  intro:
    'Open User Manual from the left menu to read the same current guidance inside the application. Select Thai or English and use the download button to obtain the matching Word document.',
  image: shots.userManual,
  caption: 'Figure 19. On-screen User Manual page',
})

thaiManual.sections.push(
  {
    title: '21. ประเภทเอกสารและแบบฟอร์มเฉพาะแต่ละประเภท',
    intro:
      'หลังจากกด Create Document ให้เลือกประเภทเอกสารให้ตรงกับวัตถุประสงค์ทางธุรกิจ เนื่องจากแต่ละประเภทอาจมีช่องข้อมูล การคำนวณ การตรวจสอบ เส้นทางอนุมัติ และรูปแบบรายงานที่แตกต่างกัน',
    bullets: [
      'ปัจจุบันเปิดให้เลือกได้เฉพาะ Free Form และ LAR เท่านั้น ส่วนประเภทเอกสารอื่นด้านล่างจะแสดงไว้เพื่อดูข้อมูลแต่การ์ดจะถูกทำให้จางลงและกดเลือกไม่ได้ หากต้องการเปิดใช้งานประเภทที่ถูกปิดไว้ ให้ติดต่อผู้ดูแลระบบ',
      'Free Form: บันทึกความเร่งด่วน เรื่อง ผู้รับ ผู้รับสำเนา และรายละเอียดแบบ Rich Text สำหรับคำขอที่ไม่ใช้แบบฟอร์มการเงินตายตัว',
      'LAR (Lease Appropriation Request): บันทึกรายละเอียดคำขอเช่าและสร้างรายงานในรูปแบบ LAR ต้องกรอก Lease Period (ตัวเลขและเลือก Month หรือ Year) เหนือช่อง Compare No. ลำดับอนุมัติ: Document Creator, Department Head, Verify1, Verify2, Financial Controller, MD, CFO, CEO เมื่ออนุมัติครบระบบส่งอีเมลแจ้ง Admin เพื่อออก PO (แจ้งเฉยๆ ไม่ต้องกดอนุมัติ) โดย CFO และ CEO ยังคงเงื่อนไขตามจำนวนเงินเดิม',
      'Advance: บันทึกคำขอเงินทดรอง รวมถึงวันที่ต้องการใช้เงินและข้อมูลเฉพาะของเงินทดรอง (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'Advanced Settlement: เลือกเลขที่ Advance ที่อนุมัติแล้ว แสดงยอดเงินทดรอง และบันทึกรายการค่าใช้จ่ายตามวันที่ VAT ภาษีหัก ณ ที่จ่าย และยอดเงินคงเหลือที่ต้องคืน (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'Petty Cash: บันทึกรายการเบิกเงินสดย่อย โดยการคำนวณมาตรฐานจะไม่บวก VAT เพิ่ม (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'Petty Cash Settlement: บันทึกรายการค่าใช้จ่ายตามหมวดหมู่ที่กำหนดไว้ล่วงหน้าพร้อมรหัสบัญชี (A/C Code) โดยกรอกยอดก่อน VAT, VAT 7% และภาษีหัก ณ ที่จ่าย (3%/5%) เองในแต่ละแถว ระบบจะคำนวณยอดจ่ายสุทธิให้อัตโนมัติ และไม่มีช่องเลขที่บัญชี',
      'CAR (Capital Appropriation Request): บันทึกรายละเอียดค่าใช้จ่ายลงทุนและการกระจาย Cost Sheet ที่เกี่ยวข้อง (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'DAR (Disposal Appropriation Request): บันทึก Asset Class, ราคาทุนเดิม/ส่วนตีราคา, ค่าเสื่อมราคาสะสม และมูลค่าตามบัญชีสุทธิ ลำดับอนุมัติ: Document Creator, Department Head, Verify1, Verify2, Verify3, Financial Controller, MD, CFO, CEO เมื่ออนุมัติครบระบบส่งอีเมลแจ้ง Admin เพื่อดำเนินการขายทรัพย์สินต่อ (แจ้งเฉยๆ ไม่ต้องกดอนุมัติ) โดย CFO ยังคงเงื่อนไขตามจำนวนเงินเดิม (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'NONCAP: บันทึกค่าใช้จ่ายที่ไม่เป็นสินทรัพย์และการกระจาย Cost Sheet ที่เกี่ยวข้อง (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'Compare Form: เปรียบเทียบผู้ขายหลายราย ราคาและยอดรวมแต่ละรายการ เปอร์เซ็นต์ส่วนต่างราคา เงื่อนไขทางการค้า และความเห็นฝ่ายจัดซื้อ (ปัจจุบันปิดใช้งานในหน้าเลือกประเภทเอกสาร)',
      'ประเภทเอกสารที่เปิดใช้งานเป็นค่าที่ตั้งค่าได้ในระบบและอาจเปลี่ยนแปลงได้ หน้าเลือกประเภทเอกสารจะแสดงตามค่าที่ตั้งไว้ล่าสุดเสมอ',
    ],
    image: shots.documentTypePicker,
    caption: 'รูปที่ 15 หน้าเลือกประเภทเอกสารปัจจุบัน',
  },
  {
    title: '22. รายงานและการดาวน์โหลด Excel',
    intro:
      'ระบบสามารถสร้างรายงานจากข้อมูลเอกสารที่บันทึกแล้ว โดยเอกสารการเงินที่รองรับจะใช้แบบฟอร์ม Excel ของบริษัท ส่วน Free Form จะใช้หน้ารายงานสำหรับพิมพ์โดยเฉพาะ',
    steps: [
      'เปิดเอกสารที่บันทึกแล้วจาก My List, Pending Approvals หรือ Approval History',
      'เลือกคำสั่ง Report หรือ Excel ที่มีในเอกสารนั้น',
      'ตรวจสอบเลขที่เอกสาร ข้อมูลผู้ขอ ข้อมูลส่วนหัว รายการ ยอดเงิน และข้อมูลการอนุมัติในรายงานที่สร้าง',
      'บันทึกไฟล์จากหน้าต่างดาวน์โหลดของเบราว์เซอร์ และเปิดด้วย Microsoft Excel เพื่อตรวจรูปแบบหน้ากระดาษก่อนพิมพ์หรือส่งต่อ',
    ],
    bullets: [
      'มีแบบฟอร์ม Excel สำหรับ Advance, Advanced Settlement, CAR, DAR, LAR, NONCAP, Petty Cash และ Compare Form',
      'รายงานใช้ข้อมูลล่าสุดที่บันทึกไว้ จึงต้องบันทึกการแก้ไขก่อนสร้างรายงาน',
      'ไม่ควรแก้สูตร รูปแบบบริษัท หรือหลักฐานการอนุมัติในไฟล์ที่ส่งออก เว้นแต่กระบวนการทางธุรกิจอนุญาตอย่างชัดเจน',
    ],
    image: shots.reportView,
    caption: 'รูปที่ 18 รายงานที่สร้างพร้อมคำสั่ง Print, PDF และ Excel',
  },
  {
    title: '23. การรับทราบ Free Form ผ่านอีเมล',
    intro:
      'เอกสาร Free Form สามารถส่งลิงก์รับทราบให้ผู้รับทางอีเมล เพื่อยืนยันว่าได้อ่านเอกสารแล้ว การรับทราบนี้แยกจากการอนุมัติ',
    steps: [
      'เปิดอีเมลแจ้งรับทราบและกดลิงก์ในอีเมล',
      'ตรวจสอบความเร่งด่วน เรื่อง To, CC, รายละเอียด Rich Text ที่ผ่านการกรอง รายการ ยอดเงิน และไฟล์แนบ',
      'กด Acknowledge เมื่ออ่านเอกสารครบถ้วนแล้ว',
      'ระบบบันทึกเวลารับทราบและไม่อนุญาตให้ใช้ token ที่ดำเนินการแล้วรับทราบซ้ำ',
    ],
    bullets: [
      'ไม่สามารถใช้ token ที่ไม่ถูกต้องหรือหมดอายุได้',
      'Acknowledge ไม่ใช่ Approve ส่วนลิงก์อนุมัติยังใช้ Approve, Reject และ Return ตามหัวข้อ 14',
    ],
    image: shots.publicAcknowledge,
    caption: 'รูปที่ 20 หน้ารับทราบ Free Form ผ่านลิงก์สาธารณะ',
  },
  {
    title: '24. Application Logs สำหรับผู้ดูแลระบบ',
    intro:
      'Application Logs เปิดให้ Admin หรือผู้มีสิทธิ์ user:manage ใช้ตรวจสอบเหตุการณ์จากหน้าเว็บ คำขอฝั่ง Backend คำเตือน และข้อผิดพลาดของระบบ',
    steps: [
      'เปิด Application Logs จากเมนูด้านซ้าย',
      'ตรวจสอบการ์ด Total Logs, Current Page, Errors และ Warnings',
      'กรองด้วยคำค้น Level, Source, Event Type, วันเวลา From หรือ To แล้วกด Search',
      'กดหัวตารางเพื่อเรียงลำดับ หรือเปลี่ยน Rows เพื่อกำหนดจำนวนรายการต่อหน้า',
      'กดแถว Log เพื่อดู Correlation ID, IP Address, User Agent, รายละเอียดแบบโครงสร้าง และ Stack Trace (ถ้ามี)',
      'กด Refresh เพื่อโหลดเหตุการณ์ล่าสุด หรือ Clear เพื่อล้างตัวกรอง',
    ],
    bullets: [
      'ใช้ Correlation ID เชื่อมโยงเหตุการณ์ Frontend และ Backend ที่เกี่ยวข้องกันระหว่างวิเคราะห์ปัญหา',
      'Log อาจมีข้อมูลเชิงเทคนิคหรือข้อมูลที่เกี่ยวข้องกับผู้ใช้ ควรส่งรายละเอียดให้เฉพาะเจ้าหน้าที่สนับสนุนที่ได้รับอนุญาต',
    ],
    image: shots.applicationLogs,
    caption: 'รูปที่ 17 หน้า Application Logs',
  },
  {
    title: '25. ไฟล์แนบ ความปลอดภัย และการแก้ปัญหาเบื้องต้น',
    bullets: [
      'แนบเฉพาะไฟล์ที่เกี่ยวข้องกับงานและตรวจชื่อไฟล์ที่แสดงก่อน Submit ระบบรองรับไฟล์แนบของเอกสารอนุมัติได้สูงสุด 4 ไฟล์ในหน้าที่เปิดใช้ความสามารถนี้',
      'หากเปิดไฟล์แนบไม่ได้ ให้ตรวจการเชื่อมต่อและแจ้ง Support ตรวจว่าไฟล์บนระบบยังอยู่ ไม่ควร Submit เอกสารซ้ำหลายครั้งเพียงเพื่อกู้ไฟล์ที่หาย',
      'หากเมนูไม่แสดงหรือพบหน้า Forbidden ให้ผู้ดูแลระบบตรวจ Role และ Effective Permissions ของผู้ใช้',
      'หาก Submit ไม่ได้เพราะ Approver2 ผู้ดูแลต้องเปิด scope สาขา-แผนกที่ถูกต้องและกำหนดผู้ใช้ Approver2 ที่ Active อย่างน้อยหนึ่งคนใน scope เดียวกัน',
      'หากยอดรวมไม่ถูกต้อง ให้ตรวจ Qty, Price, ประเภทเอกสารที่คิด VAT, ค่า VAT ของระบบ, ภาษีหัก ณ ที่จ่าย และรายการ Settlement ก่อนบันทึกใหม่',
      'ห้ามส่งต่อลิงก์อนุมัติหรือลิงก์รับทราบแบบ Public ควร Sign out หลังใช้เครื่องร่วมกัน และแจ้ง Support เมื่อได้รับอีเมลอนุมัติที่ผิดปกติ',
    ],
    image: shots.attachmentsSecurity,
    caption: 'รูปที่ 21 ส่วนไฟล์แนบและปุ่มดำเนินการกับเอกสาร',
  }
)

thaiManual.sections.find((section) => section.title.startsWith('18.')).image = shots.approver2Config
thaiManual.sections.find((section) => section.title.startsWith('18.')).caption =
  'รูปที่ 16 หน้า Approver2 Configuration'
thaiManual.sections.push({
  title: '26. การใช้คู่มือบนหน้าจอระบบ',
  intro:
    'เปิด User Manual จากเมนูด้านซ้ายเพื่ออ่านคู่มือฉบับปัจจุบันภายในระบบ เลือกภาษาไทยหรืออังกฤษ และกดดาวน์โหลดเพื่อรับไฟล์ Word ของภาษาที่เลือก',
  image: shots.userManual,
  caption: 'รูปที่ 19 หน้า User Manual ภายในระบบ',
})

englishManual.sections.push(
  {
    title: '27. User Organization Data, AD Sync, and eSignatures',
    intro: 'User Management now combines application access, organization mapping, and report-signature maintenance. These functions require Admin or user:manage permission.',
    steps: [
      'Click Sync from AD to preview directory users who are not yet registered. Search, sort, select the required accounts, and click Import Selected.',
      'After import, edit each account and verify Active status and application roles.',
      'For an existing user, click Edit and set Department, Branch, Position, and Division under Organization Info. These values affect scope, routing, and workflow identification.',
      'Upload a PNG or JPEG eSignature in the same window. Use Replace to update it or Remove to delete it.',
      'After the user approves, the stored signature can appear in supported report signature cells. A missing signature leaves the cell blank and does not block approval.',
    ],
    image: shots.userOrganizationSignature,
    caption: 'Figure 22. Organization Info and eSignature controls in User Management',
  },
  {
    title: '28. Importing Users from Active Directory',
    intro: 'The AD preview lists directory accounts that are not already registered in the application.',
    steps: [
      'Click Sync from AD and wait for the preview to load.',
      'Search by name, username, email, employee ID, department, position, or proposed role.',
      'Sort with a column heading and use Rows or the page controls for a long result.',
      'Select individual accounts or Select all for the filtered result, then click Import Selected.',
      'Review every imported account afterward to confirm role and organization mapping.',
    ],
    image: shots.adUserSync,
    caption: 'Figure 23. Active Directory user preview and selection window',
  },
  {
    title: '29. Updated Template Creation and Free Form Routing',
    intro: 'Template creation starts with a document-type picker and then opens the matching full form. View-only users cannot create or change templates.',
    steps: [
      'Open Template, click Create Template, and select an enabled document type.',
      'Enter Template Name, select Active when the template should be reusable, and complete the type-specific fields.',
      'For Free Form, set Urgency, Subject, one to four ordered Approvers, optional CC recipients, and formatted Details.',
      'Ad-hoc Free Form approvers can see Pending Approvals and open assigned work even without the general Approver role.',
      'Save the template. When reusing it, review current dates, amounts, recipients, attachments, and business details before Submit.',
      'For LAR/CAR/PAR, the final Admin step requires PO Number. The final approver enters it in the approval dialog; the requester field is read-only.',
    ],
    image: shots.templateDocumentTypePicker,
    caption: 'Figure 24. Document-type selection before creating a template',
  },
  {
    title: '30. Free Form Template Fields',
    intro: 'A Free Form template stores reusable routing and message structure while preserving the approver order shown on screen.',
    image: shots.templateFreeForm,
    caption: 'Figure 25. Free Form template with ordered approvers, CC, and rich-text details',
  }
)

thaiManual.sections.push(
  {
    title: '27. ข้อมูลองค์กร การ Sync จาก AD และ eSignature',
    intro: 'หน้า User Management รวมการจัดการสิทธิ์ ข้อมูลองค์กร และลายเซ็นสำหรับรายงาน ฟังก์ชันเหล่านี้ต้องใช้สิทธิ์ Admin หรือ user:manage',
    steps: [
      'กด Sync from AD เพื่อดูผู้ใช้ Directory ที่ยังไม่ลงทะเบียน ค้นหา เรียง เลือกบัญชี แล้วกด Import Selected',
      'หลังนำเข้า ให้ Edit แต่ละบัญชีเพื่อตรวจ Active status และ Role ของระบบ',
      'สำหรับผู้ใช้เดิม ให้กด Edit แล้วกำหนด Department, Branch, Position และ Division ใน Organization Info ซึ่งมีผลต่อขอบเขตข้อมูลและเส้นทาง Workflow',
      'อัปโหลด eSignature ชนิด PNG หรือ JPEG ในหน้าต่างเดียวกัน ใช้ Replace เพื่อเปลี่ยน หรือ Remove เพื่อลบ',
      'หลังผู้ใช้อนุมัติ ลายเซ็นที่เก็บไว้จะแสดงในช่องลายเซ็นของรายงานที่รองรับ หากไม่มีลายเซ็นช่องจะว่าง แต่ไม่ขัดขวางการอนุมัติ',
    ],
    image: shots.userOrganizationSignature,
    caption: 'รูปที่ 22 ส่วน Organization Info และ eSignature ใน User Management',
  },
  {
    title: '28. การนำเข้าผู้ใช้จาก Active Directory',
    intro: 'หน้าต่าง AD preview แสดงบัญชี Directory ที่ยังไม่มีในระบบเพื่อลดการนำเข้าซ้ำ',
    steps: [
      'กด Sync from AD และรอให้รายการโหลดเสร็จ',
      'ค้นหาจากชื่อ Username, Email, Employee ID, Department, Position หรือ Role ที่ระบบเสนอ',
      'กดหัวคอลัมน์เพื่อเรียง และใช้ Rows หรือปุ่มเปลี่ยนหน้าเมื่อรายการยาว',
      'เลือกทีละบัญชีหรือ Select all สำหรับผลลัพธ์ที่กรอง แล้วกด Import Selected',
      'ตรวจ Role และข้อมูลองค์กรของทุกบัญชีอีกครั้งหลังนำเข้า',
    ],
    image: shots.adUserSync,
    caption: 'รูปที่ 23 หน้าต่างตรวจสอบและเลือกผู้ใช้จาก Active Directory',
  },
  {
    title: '29. การสร้าง Template แบบใหม่และเส้นทาง Free Form',
    intro: 'การสร้าง Template เริ่มจากหน้าเลือกประเภทเอกสาร แล้วเปิดฟอร์มเต็มตามประเภท ผู้ใช้แบบดูอย่างเดียวไม่สามารถสร้างหรือแก้ไขได้',
    steps: [
      'เปิด Template กด Create Template แล้วเลือกประเภทเอกสารที่เปิดใช้งาน',
      'กรอก Template Name เลือก Active หากต้องการนำกลับมาใช้ และกรอกช่องเฉพาะของประเภทเอกสาร',
      'สำหรับ Free Form ให้กำหนด Urgency, Subject, ผู้อนุมัติเรียงลำดับ 1-4 คน, CC (ถ้ามี) และ Details แบบ Rich Text',
      'ผู้อนุมัติ Free Form แบบเฉพาะกิจเห็น Pending Approvals และเปิดงานที่ได้รับได้ แม้ไม่มี Role Approver ทั่วไป',
      'บันทึก Template และเมื่อนำมาใช้ต้องตรวจวันที่ ยอดเงิน ผู้รับ ไฟล์แนบ และข้อมูลธุรกิจปัจจุบันก่อน Submit',
      'สำหรับ LAR/CAR/PAR ขั้น Admin สุดท้ายบังคับ PO Number โดยผู้อนุมัติสุดท้ายเป็นผู้กรอก ส่วนช่องของผู้ขออ่านอย่างเดียว',
    ],
    image: shots.templateDocumentTypePicker,
    caption: 'รูปที่ 24 หน้าเลือกประเภทเอกสารก่อนสร้าง Template',
  },
  {
    title: '30. ช่องข้อมูล Free Form Template',
    intro: 'Free Form Template จัดเก็บโครงสร้างข้อความและเส้นทางที่ใช้ซ้ำ โดยรักษาลำดับผู้อนุมัติตามหน้าจอ',
    image: shots.templateFreeForm,
    caption: 'รูปที่ 25 Free Form Template พร้อมผู้อนุมัติตามลำดับ CC และ Rich Text',
  }
)

englishManual.sections.push(
  {
    title: '31. Petty Cash Settlement: Creating and Editing a Document',
    intro:
      'Petty Cash Settlement is a dedicated settlement form. It uses controlled expense categories and a department-specific per-document budget instead of the standard project, account-number, and generic item layout.',
    steps: [
      'Click Create Document, choose Petty Cash Settlement, and confirm the requester department shown by the system.',
      'Enter the settlement header information and complete each applicable fixed expense category. The form supplies the Thai/English category name and A/C Code from the category master.',
      'For an expense that does not match a fixed category, add an Other row and enter both the description and A/C Code.',
      'For every used row, enter Amount Before VAT, VAT Amount, and WHT Amount. The system calculates Net Amount and the document totals.',
      'Check Budget Remaining. It equals the requester department budget minus the total Net Amount. A negative value is highlighted and submission is blocked.',
      'Save as Draft when information is incomplete, or Submit to start the approval workflow. A returned document can be opened from My List, corrected, and resubmitted.',
    ],
    bullets: [
      'The default department budget is THB 10,000 unless an administrator has configured another amount.',
      'The budget applies independently to each document; it is not a monthly or cumulative balance.',
      'Fixed master rows cannot be deleted. User-added Other rows can be added or removed before saving.',
      'Petty Cash Settlement does not display Project Title Description or Account Number.',
      'Decimal inputs reject invalid characters and numeric spinner controls are hidden to reduce accidental value changes.',
    ],
  },
  {
    title: '32. Petty Cash Settlement: Detail, Approval, History, and Budget Administration',
    intro:
      'The same settlement lines, totals, department budget, and remaining amount are used throughout the document life cycle so requesters, approvers, and administrators review the same figures.',
    bullets: [
      'My List detail and edit windows load the saved settlement rows and current requester-department budget.',
      'Dashboard, Pending Approvals, Approval Detail, public email approval, and History Detail show the settlement table and calculated totals in read-only mode.',
      'Budget Remaining is green when within budget and red when the net total exceeds the configured cap.',
      'Approvers must review the expense category, A/C Code, amount before VAT, VAT, WHT, net amount, attachments, approval flow, and prior action remarks before acting.',
      'Admin users can open Petty Cash Budget, search active departments, edit Budget Amount, and save one department at a time. The saved value applies to newly validated and reopened documents for that department.',
      'The server validates the budget again when settlement rows are saved; changing browser data cannot bypass the cap.',
    ],
  },
  {
    title: '33. Updated Fields, Calculations, Templates, and Reports',
    bullets: [
      'Vendor Name is stored with supported documents and templates and is restored when a template is reused.',
      'Each standard financial item stores Tax Type. VAT is calculated only for rows marked VAT, using quantity multiplied by price multiplied by the configured VAT rate.',
      'The backend recalculates VAT and ignores a client-supplied VAT amount. WHT is no longer collected in the standard item editor and is saved as zero there; settlement-specific WHT remains part of Petty Cash Settlement.',
      'The NONCAP printable report now uses the shortened sequence: purpose, item detail, total amount, and requester/signature information. Removed supporting-document questions are no longer printed.',
      'Requester and approved-step eSignatures are loaded into supported reports. A missing signature leaves the report cell blank without blocking the workflow.',
      'The role previously displayed as Accounting Manager is now displayed as F&A Manager in workflow labels, templates, reports, email content, and user-facing pages.',
      'My List and acted-on history use a rolling three-month window for performance. Pending approvals remain visible without that date cutoff.',
    ],
  },
  {
    title: '34. Email and Workflow Notification Changes',
    bullets: [
      'After submission, the active approver receives a waiting-for-approval email containing the document identity and secure action link.',
      'A Free Form document marked Urgent adds an [URGENT] marker to the waiting-for-approval email subject.',
      'Overdue pending steps can receive reminder email after the configured threshold. A daily claim record prevents duplicate reminders for the same step and approver.',
      'Approve advances the workflow and notifies the next responsible party; Return sends the document back for correction with the entered remark; Reject closes the approval route according to workflow rules.',
      'Free Form acknowledgement email remains separate from approval. CC recipients receive information but do not become approval steps unless explicitly selected as ordered approvers.',
      'Email and public-link pages use the same current labels, including Financial Controller, and the same document-specific detail layout used by authenticated pages.',
    ],
  },
  {
    title: '35. Technical Reference: Frontend and Backend',
    bullets: [
      'Frontend pages involved: ApprovalList.vue (create, edit, detail, resubmit), TemplatePage.vue (template form), MainPage.vue (dashboard detail/history), WaitingApprovalList.vue (pending detail), ApproveView.vue (public approval), PettyCashBudgetPage.vue (admin budgets), ReportView.vue/reportTemplate.js (print/PDF/Excel), SideMenu.vue, and router/index.js.',
      'Main settlement APIs: GET /api/pettycash-settlement/categories, GET /api/pettycash-settlement/budget, GET and PUT /api/approvals/:id/pettycash-settlement-items, and GET /api/approvals/:id/pettycash-settlement-budget.',
      'Admin budget APIs: GET /api/admin/pettycash-settlement-budgets and PUT /api/admin/pettycash-settlement-budgets/:department_id. They require authentication and Admin/user-management authorization.',
      'The backend converts settlement rows to XML for transactional replacement, resolves the requester department for budget checks, and returns settlement items with approval workflow detail.',
      'Workflow initialization uses a transaction-scoped application lock per document to prevent duplicate steps when concurrent submit or resubmit requests occur.',
    ],
  },
  {
    title: '36. Technical Reference: Database Tables, Views, and Stored Procedures',
    bullets: [
      'Tables: ApprovalDocuments (including VendorName), ApprovalItems (including TaxType), ApprovalTemplates (including VendorName), PettyCashSettlementCategories, ApprovalPettyCashSettlementItems, PettyCashSettlementDepartmentBudgets, ApprovalUserSignatures, doc_approval_steps, doc_approval_actions, and ApprovalStepReminderLog.',
      'Views: v_ApprovalTemplates exposes VendorName and template totals; existing approval list/detail views continue to supply document and workflow data as defined by their migrations.',
      'Petty Cash Settlement procedures: sp_GetPettyCashSettlementCategories, sp_GetApprovalPettyCashSettlementItems, sp_SaveApprovalPettyCashSettlementItems, sp_GetPettyCashSettlementDepartmentBudgets, and sp_UpsertPettyCashSettlementDepartmentBudget.',
      'Document/template procedures updated by the form redesign: sp_AddApprovalWithItems, sp_AddApprovalItem, sp_UpdateApprovalFull, sp_GetApprovalWorkflowDetail, and sp_SaveApprovalTemplate.',
      'Workflow and notification procedures include sp_CreateDocApprovalSteps, sp_RemapDocumentApprovers, sp_GetOverdueApprovalSteps, and sp_ClaimApprovalStepReminder.',
      'Operational migrations also add the Petty Cash Settlement document type and document-number prefix, configure its workflow, rename Accounting Manager to F&A Manager, remove the Manual Review prefix, normalize waiting status labels, deduplicate active-user lists, and apply the My List three-month window.',
    ],
  },
  {
    title: '37. End-to-End Verification Checklist',
    steps: [
      'Create and save a draft for every enabled document type; reopen it and verify all header fields, type-specific fields, items, tax values, attachments, and totals.',
      'Create and reuse a template; confirm Vendor Name, item values, Free Form routing, and document-specific fields are restored correctly.',
      'Submit, open the assigned Pending Approval, compare detail values with the requester page, then test Return and resubmit before testing final approval.',
      'For Petty Cash Settlement, test an amount within budget and an amount over budget, then verify create, edit, detail, dashboard, pending, email-link approval, history, and report displays.',
      'Verify notification recipients, [URGENT] subject behavior, reminder deduplication, action remarks, next-step routing, and final status.',
      'Verify database rows, view results, stored-procedure outputs, eSignatures, application logs, and downloadable report/Excel values against the screen.',
    ],
  }
)

thaiManual.sections.push(
  {
    title: '31. Petty Cash Settlement: การสร้างและแก้ไขเอกสาร',
    intro: 'Petty Cash Settlement เป็นฟอร์มเคลียร์เงินสดย่อยโดยเฉพาะ ใช้หมวดค่าใช้จ่ายมาตรฐานและวงเงินต่อเอกสารตามแผนก แทนช่อง Project, Account Number และตารางรายการแบบทั่วไป',
    steps: [
      'กด Create Document เลือก Petty Cash Settlement และตรวจสอบแผนกของผู้ขอที่ระบบแสดง',
      'กรอกข้อมูลส่วนหัว แล้วกรอกเฉพาะหมวดค่าใช้จ่ายที่ใช้ ระบบดึงชื่อหมวดภาษาไทย/อังกฤษและ A/C Code จากข้อมูลหลัก',
      'หากไม่ตรงกับหมวดมาตรฐาน ให้เพิ่มแถว Other แล้วกรอกรายละเอียดและ A/C Code',
      'กรอก Amount Before VAT, VAT Amount และ WHT Amount ของแต่ละแถว ระบบคำนวณ Net Amount และยอดรวมเอกสาร',
      'ตรวจ Budget Remaining ซึ่งคำนวณจากวงเงินแผนกลบด้วย Net Amount รวม หากติดลบระบบแสดงสีแดงและไม่อนุญาตให้ Submit',
      'เลือก Save Draft หากข้อมูลยังไม่ครบ หรือ Submit เพื่อเริ่ม Workflow เอกสาร Returned สามารถเปิดจาก My List เพื่อแก้ไขและส่งใหม่',
    ],
    bullets: [
      'วงเงินเริ่มต้นของแต่ละแผนกคือ 10,000 บาท เว้นแต่ผู้ดูแลระบบกำหนดค่าอื่น',
      'วงเงินเป็นเพดานแยกต่อเอกสาร ไม่ใช่วงเงินสะสมหรือวงเงินรายเดือน',
      'แถวมาตรฐานลบไม่ได้ ส่วนแถว Other ที่ผู้ใช้เพิ่มสามารถเพิ่มหรือลบก่อนบันทึกได้',
      'Petty Cash Settlement ไม่แสดง Project Title Description และ Account Number',
      'ช่องตัวเลขป้องกันอักขระทศนิยมที่ไม่ถูกต้องและซ่อนปุ่ม spinner เพื่อลดการเปลี่ยนค่าโดยไม่ตั้งใจ',
    ],
  },
  {
    title: '32. Petty Cash Settlement: Detail, Approve, History และการตั้งค่าวงเงิน',
    intro: 'ระบบใช้รายการ ยอดรวม วงเงินแผนก และยอดคงเหลือชุดเดียวกันตลอดวงจรเอกสาร เพื่อให้ผู้ขอ ผู้อนุมัติ และผู้ดูแลตรวจสอบตัวเลขตรงกัน',
    bullets: [
      'หน้าต่าง Detail/Edit ใน My List โหลดรายการที่บันทึกและวงเงินปัจจุบันของแผนกผู้ขอ',
      'Dashboard, Pending Approvals, Approval Detail, หน้าอนุมัติจากลิงก์อีเมล และ History Detail แสดงตาราง Settlement และยอดรวมแบบอ่านอย่างเดียว',
      'Budget Remaining แสดงสีเขียวเมื่อไม่เกินวงเงิน และสีแดงเมื่อ Net Amount รวมเกินเพดาน',
      'ก่อนดำเนินการ ผู้อนุมัติต้องตรวจหมวดค่าใช้จ่าย A/C Code ยอดก่อน VAT, VAT, WHT, Net Amount, ไฟล์แนบ, Approval Flow และหมายเหตุการดำเนินการก่อนหน้า',
      'Admin เปิดเมนู Petty Cash Budget เพื่อค้นหาแผนกที่ Active แก้ Budget Amount และบันทึกทีละแผนก',
      'Backend ตรวจวงเงินซ้ำขณะบันทึกรายการ จึงไม่สามารถแก้ข้อมูลใน Browser เพื่อข้ามเพดานวงเงินได้',
    ],
  },
  {
    title: '33. ฟิลด์ การคำนวณ Template และ Report ที่ปรับปรุง',
    bullets: [
      'Vendor Name ถูกเก็บในเอกสารและ Template ที่รองรับ และถูกเติมกลับเมื่อนำ Template มาใช้',
      'รายการการเงินทั่วไปเก็บ Tax Type รายบรรทัด ระบบคิด VAT เฉพาะแถวที่เลือก VAT จาก Qty x Price x อัตรา VAT',
      'Backend คำนวณ VAT ใหม่และไม่เชื่อยอด VAT ที่ส่งจาก Client ส่วน WHT ในตารางรายการทั่วไปถูกตัดออกและบันทึกเป็นศูนย์ แต่ WHT เฉพาะ Petty Cash Settlement ยังคงใช้งาน',
      'รายงาน NONCAP เปลี่ยนเป็นลำดับย่อ ได้แก่ วัตถุประสงค์ รายละเอียดรายการ ยอดรวม และข้อมูลผู้ขอ/ลายเซ็น โดยตัดคำถามเอกสารประกอบเดิมออก',
      'รายงานที่รองรับแสดง eSignature ของผู้ขอและขั้นตอนที่ Approved หากไม่มีลายเซ็นช่องจะว่างและไม่ขัดขวาง Workflow',
      'ชื่อบทบาท Accounting Manager เปลี่ยนเป็น F&A Manager ใน Workflow, Template, Report, Email และหน้าจอผู้ใช้',
      'My List และประวัติที่ดำเนินการแล้วแสดงข้อมูลย้อนหลังแบบ rolling 3 เดือนเพื่อประสิทธิภาพ ส่วน Pending Approvals ไม่มีการตัดตามช่วงเวลาดังกล่าว',
    ],
  },
  {
    title: '34. การเปลี่ยนแปลง Email และ Workflow Notification',
    bullets: [
      'หลัง Submit ผู้อนุมัติขั้นตอนที่ Active ได้รับอีเมล Waiting for Approval พร้อมข้อมูลเอกสารและลิงก์ดำเนินการที่ปลอดภัย',
      'Free Form ที่เลือก Urgent จะเพิ่ม [URGENT] ใน Subject ของอีเมลรออนุมัติ',
      'ขั้นตอน Pending ที่เกินเวลาที่ตั้งค่าไว้สามารถได้รับ Reminder โดยระบบบันทึกการ claim รายวันเพื่อไม่ส่งซ้ำให้ step และ approver เดิม',
      'Approve ส่งต่อ Workflow และแจ้งผู้รับผิดชอบถัดไป Return ส่งคืนผู้ขอพร้อมหมายเหตุ และ Reject ปิดเส้นทางตามกฎ Workflow',
      'อีเมล Acknowledgement ของ Free Form แยกจากการอนุมัติ ผู้รับ CC เป็นผู้รับข้อมูลและไม่กลายเป็น approval step เว้นแต่ถูกเลือกเป็น Approver ตามลำดับ',
      'เนื้อหาอีเมลและหน้าลิงก์สาธารณะใช้ชื่อบทบาทล่าสุด เช่น Financial Controller และใช้รูปแบบรายละเอียดเฉพาะประเภทเอกสารเช่นเดียวกับหน้าที่ Login แล้ว',
    ],
  },
  {
    title: '35. ภาคผนวกเทคนิค: Frontend และ Backend',
    bullets: [
      'Frontend ที่เกี่ยวข้อง: ApprovalList.vue (Create/Edit/Detail/Resubmit), TemplatePage.vue, MainPage.vue, WaitingApprovalList.vue, ApproveView.vue, PettyCashBudgetPage.vue, ReportView.vue/reportTemplate.js, SideMenu.vue และ router/index.js',
      'API หลักของ Settlement: GET /api/pettycash-settlement/categories, GET /api/pettycash-settlement/budget, GET/PUT /api/approvals/:id/pettycash-settlement-items และ GET /api/approvals/:id/pettycash-settlement-budget',
      'API วงเงิน Admin: GET /api/admin/pettycash-settlement-budgets และ PUT /api/admin/pettycash-settlement-budgets/:department_id ต้องผ่าน Authentication และสิทธิ์ Admin/User Management',
      'Backend แปลงรายการเป็น XML เพื่อ replace ภายใน transaction ตรวจแผนกผู้ขอและวงเงิน และรวมรายการ Settlement ในข้อมูล Workflow Detail',
      'การสร้าง Workflow ใช้ transaction-scoped application lock แยกตามเอกสาร เพื่อป้องกัน approval steps ซ้ำจากการ Submit/Resubmit พร้อมกัน',
    ],
  },
  {
    title: '36. ภาคผนวกเทคนิค: Database Table, View และ Stored Procedure',
    bullets: [
      'Table: ApprovalDocuments (VendorName), ApprovalItems (TaxType), ApprovalTemplates (VendorName), PettyCashSettlementCategories, ApprovalPettyCashSettlementItems, PettyCashSettlementDepartmentBudgets, ApprovalUserSignatures, doc_approval_steps, doc_approval_actions และ ApprovalStepReminderLog',
      'View: v_ApprovalTemplates แสดง VendorName และยอดรวม Template ส่วน View รายการ/รายละเอียดเดิมยังทำหน้าที่ส่งข้อมูลเอกสารและ Workflow ตาม Migration ที่เกี่ยวข้อง',
      'Stored Procedure ของ Petty Cash Settlement: sp_GetPettyCashSettlementCategories, sp_GetApprovalPettyCashSettlementItems, sp_SaveApprovalPettyCashSettlementItems, sp_GetPettyCashSettlementDepartmentBudgets และ sp_UpsertPettyCashSettlementDepartmentBudget',
      'Stored Procedure เอกสาร/Template ที่ปรับจาก Form Redesign: sp_AddApprovalWithItems, sp_AddApprovalItem, sp_UpdateApprovalFull, sp_GetApprovalWorkflowDetail และ sp_SaveApprovalTemplate',
      'Stored Procedure ด้าน Workflow/Notification: sp_CreateDocApprovalSteps, sp_RemapDocumentApprovers, sp_GetOverdueApprovalSteps และ sp_ClaimApprovalStepReminder',
      'Migration ล่าสุดยังเพิ่ม DocType/DocNo Prefix/Workflow ของ Petty Cash Settlement, เปลี่ยน Accounting Manager เป็น F&A Manager, ตัดคำว่า Manual Review, ปรับสถานะรออนุมัติ, ตัดผู้ใช้ Active ซ้ำ และจำกัด My List ย้อนหลัง 3 เดือน',
    ],
  },
  {
    title: '37. Checklist ตรวจสอบแบบ End-to-End',
    steps: [
      'สร้างและ Save Draft ทุก DocType ที่เปิดใช้ แล้วเปิดใหม่เพื่อตรวจ Header, ฟิลด์เฉพาะประเภท, รายการ, Tax, ไฟล์แนบ และยอดรวม',
      'สร้างและนำ Template กลับมาใช้ ตรวจ Vendor Name, รายการ, เส้นทาง Free Form และฟิลด์เฉพาะประเภท',
      'Submit แล้วเปิด Pending Approval เปรียบเทียบ Detail กับหน้าผู้ขอ ทดสอบ Return/Resubmit ก่อนทดสอบ Approve จนจบ',
      'Petty Cash Settlement ต้องทดสอบทั้งยอดไม่เกินและเกินวงเงิน แล้วตรวจ Create, Edit, Detail, Dashboard, Pending, Email Link, History และ Report',
      'ตรวจผู้รับอีเมล, [URGENT], การไม่ส่ง Reminder ซ้ำ, Remark, การส่งต่อ Step และสถานะสุดท้าย',
      'ตรวจข้อมูล Table, View, Stored Procedure, eSignature, Application Log และค่าบน Report/Excel ให้ตรงกับหน้าจอ',
    ],
  }
)

// Sections 33-37 are internal implementation notes and are intentionally not
// part of the user-facing manual or its downloadable Word documents.
englishManual.sections.splice(32)
thaiManual.sections.splice(32)

export const manualContent = {
  th: thaiManual,
  en: englishManual,
}
