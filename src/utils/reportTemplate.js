import * as XLSX from 'xlsx-js-style'
import { strFromU8, unzipSync } from 'xlsx-js-style/node_modules/fflate'
import { formatDateForUI } from '@/utils/dateUtils'
import { getDetailVatSummary, roundMoney } from '@/utils/financialUtils'

import advanceTemplateUrl from '../../form_doc/Form_Advance.xls?url'
import advanceSettlementTemplateUrl from '../../form_doc/Form_ ADVANCED_SETTLEMENT.xls?url'
import carTemplateUrl from '../../form_doc/Form_CAR.xlsx?url'
import darTemplateUrl from '../../form_doc/Form_DAR.xlsx?url'
import larTemplateUrl from '../../form_doc/Form_LAR.xlsx?url'
import nonCapTemplateUrl from '../../form_doc/Form_NONCAP.xlsx?url'
import pettyCashTemplateUrl from '../../form_doc/Form_Petty Cash.xls?url'
import pettyCashSettlementTemplateUrl from '../../form_doc/Form_Petty Cash Settlement.xlsx?url'
import compareFormTemplateUrl from '../../form_doc/AD-PCM-001-04 Price Comparison Form ใบเปรียบเทียบราคา.xls?url'
import gfcsReportLogoUrl from '@/assets/images/gfcs_logo_report.png'

export const reportTemplates = {
  advance: { label: 'Advance', url: advanceTemplateUrl },
  advancesettlement: { label: 'Advanced Settlement', url: advanceSettlementTemplateUrl },
  car: { label: 'CAR', url: carTemplateUrl },
  dar: { label: 'DAR', url: darTemplateUrl },
  lar: { label: 'LAR', url: larTemplateUrl },
  noncap: { label: 'NONCAP', url: nonCapTemplateUrl },
  pettycash: { label: 'Petty Cash', url: pettyCashTemplateUrl },
  pettycashsettlement: { label: 'Petty Cash Settlement', url: pettyCashSettlementTemplateUrl },
  compareform: { label: 'Compare Form', url: compareFormTemplateUrl },
}

const API_BASE = import.meta.env.VITE_API_APP_URL

// Renders an approver/requester's on-file signature image (see AdminUserPage)
// for the report's blank "Signature" cells. Returns '' when none is on file
// yet, leaving the cell blank exactly as it prints today.
const signatureImgTag = (signatureFile) =>
  signatureFile ? `<img class="sig-img" src="${API_BASE}/uploads/signatures/${signatureFile}" alt="signature" />` : ''

const moneyFormat = '#,##0.00'
const dateFormat = 'dd/mm/yyyy'

const normalizeText = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')

export const resolveTemplateKey = (docType) => {
  const normalized = normalizeText(docType)
  if (normalized.includes('pettycash') && normalized.includes('settlement')) return 'pettycashsettlement'
  if (normalized.includes('petty')) return 'pettycash'
  if (normalized.includes('settlement')) return 'advancesettlement'
  if (normalized.includes('advance')) return 'advance'
  if (normalized.includes('compare') || normalized.includes('comparison')) return 'compareform'
  if (normalized.includes('free')) return 'freeform'
  if (normalized.includes('noncap') || normalized.includes('noncapital') || normalized.includes('reorpr') || normalized === 'par') return 'noncap'
  if (normalized.includes('car') || normalized.includes('capital')) return 'car'
  if (normalized.includes('dar') || normalized.includes('disposal')) return 'dar'
  if (normalized.includes('lar') || normalized.includes('lease')) return 'lar'
  return ''
}

export const getTemplateForDocType = (docType) => reportTemplates[resolveTemplateKey(docType)] || null

// Petty Cash and Petty Cash Settlement are unrelated by DocType.Id (added at
// different times) so they don't naturally land next to each other in a
// "Type" filter list. This nudges Settlement to sit right after Petty Cash
// without disturbing every other entry's relative order.
export const groupPettyCashDocTypes = (items = [], getName = (item) => item) => {
  const list = [...items]
  const settlementIndex = list.findIndex((item) => resolveTemplateKey(getName(item)) === 'pettycashsettlement')
  if (settlementIndex === -1) return list

  const [settlement] = list.splice(settlementIndex, 1)
  const pettyCashIndex = list.findIndex((item) => resolveTemplateKey(getName(item)) === 'pettycash')
  if (pettyCashIndex === -1) {
    list.splice(settlementIndex, 0, settlement)
    return list
  }

  list.splice(pettyCashIndex + 1, 0, settlement)
  return list
}

const docTypeSortWeight = (docTypeName) => (resolveTemplateKey(docTypeName) === 'freeform' ? 0 : 1)

// Single source of truth for how doc types are ordered wherever they're
// listed (My List / Pending Approvals / Template "Type" filters, the Create
// Document picker) - Free Form first, then everything else in its original
// DocType.Id order, with Petty Cash Settlement grouped next to Petty Cash.
// Every caller must go through this so the three pages can't drift apart.
export const sortDocTypesForDisplay = (items = [], getName = (item) => item) => {
  const sorted = [...items].sort(
    (a, b) => docTypeSortWeight(getName(a)) - docTypeSortWeight(getName(b))
  )
  return groupPettyCashDocTypes(sorted, getName)
}

const ensureCell = (sheet, address) => {
  if (!sheet[address]) sheet[address] = { t: 's', v: '' }
  return sheet[address]
}

const setCell = (sheet, address, value, type = 's', format = undefined) => {
  const cell = ensureCell(sheet, address)
  cell.t = type
  cell.v = value ?? ''
  delete cell.w
  if (format) cell.z = format
}

const setText = (sheet, address, value) => setCell(sheet, address, value || '', 's')
const setNumber = (sheet, address, value) => setCell(sheet, address, Number(value) || 0, 'n', moneyFormat)

const getItemAmount = (item) => Number(item.Amount ?? (Number(item.Qty || 0) * Number(item.Price || 0))) || 0

const commonValues = (detail) => ({
  country: detail.Country || '',
  company: detail.Company || '',
  businessUnit: detail.BusinessUnit || '',
  department: detail.Department || detail.RequesterDepartment || '',
  branch: detail.RequesterBranch || '',
  requestDate: formatDateForUI(detail.RequestDate || detail.CreateDate),
  docNo: detail.DocNo || '',
  title: detail.ProjectTitle || '',
  // `bank` (BankInfo) is only still rendered for the Petty Cash / Advance
  // Settlement Account Number carve-out — every other doc type prints
  // `vendorName` instead. There is no Notification e-mail field anymore.
  bank: detail.BankInfo || '',
  vendorName: detail.VendorName || '',
  remark: detail.Remark || '',
  requester: detail.RequesterName || detail.RequesterUsername || '',
  employeeNo: detail.RequesterEmployeeCode || detail.EmployeeCode || detail.EmployeeNo || '',
})

const fillStandardAppropriation = (sheet, detail, startRow, columns) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  setText(sheet, 'C5', values.country)
  setText(sheet, 'F5', values.requestDate)
  setText(sheet, 'C6', values.company)
  setText(sheet, 'C7', values.businessUnit)
  setText(sheet, 'C8', values.department)
  setText(sheet, 'B12', values.title)
  setText(sheet, 'B13', values.remark)
  setText(sheet, 'H5', values.docNo)

  ;(detail.Items || []).slice(0, 8).forEach((item, index) => {
    const row = startRow + index
    setText(sheet, `B${row}`, item.ItemDescription || '')
    setNumber(sheet, `${columns.amount}${row}`, getItemAmount(item))
  })

  if (columns.total) setNumber(sheet, columns.total, summary.totalAmount)
}

const addDays = (dateStr, days) => {
  if (!dateStr) return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return ''
  const d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
  d.setDate(d.getDate() + days)
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`
}

const fillAdvance = (sheet, detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const advMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const needDate = advMeta.needDate || ''
  const dueDate = addDays(values.requestDate, 15)
  const items = (detail.Items || []).slice(0, 14)
  const subTotal = items.reduce((sum, item) => sum + getItemAmount(item), 0)

  setText(sheet, 'N5', values.docNo)
  setText(sheet, 'B7', values.requester)
  setText(sheet, 'N7', values.requestDate)
  setText(sheet, 'N9', needDate)
  setText(sheet, 'B11', values.employeeNo)
  setNumber(sheet, 'N11', summary.totalAmount)
  setText(sheet, 'B13', values.businessUnit)
  setText(sheet, 'N13', dueDate)
  setText(sheet, 'B15', values.title || values.remark)

  items.forEach((item, index) => {
    const row = 18 + index
    setNumber(sheet, `A${row}`, index + 1)
    setText(sheet, `B${row}`, item.ItemDescription || '')
    setNumber(sheet, `K${row}`, getItemAmount(item))
    setNumber(sheet, `N${row}`, getItemAmount(item))
  })

  setNumber(sheet, 'K34', subTotal)
  setNumber(sheet, 'N34', subTotal)
  setNumber(sheet, 'N35', subTotal)
  // B36/B37 static labels ("Pay-in to bank account of : Bank Name" / "Notification
  // by e-mail") are baked into Form_Advance.xls itself — only the value is ours to
  // set. B37 (e-mail) is left blank; the field no longer exists.
  setText(sheet, 'B36', values.vendorName)
}

const fillPettyCash = (sheet, detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  setText(sheet, 'J11', values.requestDate)
  setText(sheet, 'B13', values.requester)
  setText(sheet, 'K13', values.employeeNo)
  setText(sheet, 'B14', values.department)
  setText(sheet, 'B17', values.bank)

  ;(detail.Items || []).slice(0, 10).forEach((item, index) => {
    const row = 21 + index
    setNumber(sheet, `A${row}`, index + 1)
    setText(sheet, `B${row}`, item.ItemDescription || '')
    setNumber(sheet, `I${row}`, getItemAmount(item))
  })
  setNumber(sheet, 'I30', summary.totalAmount)
}

const fillAdvanceSettlement = (sheet, detail) => {
  const values = commonValues(detail)
  const advMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const refNo = advMeta.refNo || ''
  const advancedAmount = Number(advMeta.advancedAmount) || 0
  const items = detail.Items || []
  // Advance Settlement is a carve-out from the Vendor Name swap — it keeps
  // rendering its Account Number (BankInfo). No Withholding Tax anywhere.
  const expenses = items.reduce((s, item) => {
    const amt = Number(item.Amount ?? 0)
    const isVat = (item.taxType ?? item.TaxType) === 'VAT'
    const vat = isVat ? Number(item.VatAmount ?? 0) : 0
    return s + amt + vat
  }, 0)
  const returnAmount = advancedAmount - expenses
  const bankLines = (detail.BankInfo || '').split('\n')
  const bankName = bankLines[0] || values.bank || ''
  const accountNo = bankLines[1] || ''

  setText(sheet, 'G6', values.requestDate)
  setText(sheet, 'G7', refNo)
  setText(sheet, 'B8', values.requester)
  setText(sheet, 'B10', values.employeeNo)
  setText(sheet, 'B11', 'Pay-in to bank account of : Bank Name    ' + bankName)
  setText(sheet, 'B12', 'Account Number    ' + accountNo)
  setNumber(sheet, 'G8', advancedAmount)
  setNumber(sheet, 'G9', expenses)
  setNumber(sheet, 'G10', returnAmount)

  items.slice(0, 28).forEach((item, i) => {
    const row = 16 + i
    const amt = Number(item.Amount ?? 0)
    const isVat = (item.taxType ?? item.TaxType) === 'VAT'
    const vat = isVat ? Number(item.VatAmount ?? 0) : 0
    const total = amt + vat
    setText(sheet, `A${row}`, item.ItemDate ? formatDateForUI(item.ItemDate) : '')
    setText(sheet, `B${row}`, item.ItemDescription || '')
    setText(sheet, `C${row}`, item.Department || item.BusinessUnit || '')
    if (amt) setNumber(sheet, `D${row}`, amt)
    if (vat) setNumber(sheet, `E${row}`, vat)
    setNumber(sheet, `G${row}`, total)
  })
  clearFormula(sheet, 'G44')
  setNumber(sheet, 'G44', expenses)
}

// Form_Petty Cash Settlement.xlsx has 20 fixed expense-category rows
// (25-44, one per dbo.PettyCashSettlementCategories row, in SortOrder) with
// their description/A-C code already baked into the template, plus 6 more
// blank rows (45-50) for "Other" entries beyond the 20th category. Rows
// 51-53 are printed WHT remark text, not item rows, even though the
// template's own SUM(I25:I53) formulas happen to span them (harmless -
// those cells are never populated). categorySortOrder maps CategoryId ->
// SortOrder so a row is picked correctly even if categories are ever
// reordered/renumbered later.
const fillPettyCashSettlement = (sheet, detail) => {
  const values = commonValues(detail)
  const items = detail?.pettyCashSettlementItems?.items || []
  const categorySortOrder = new Map(
    (detail?.pettyCashSettlementItems?.categories || []).map((c) => [Number(c.Id), Number(c.SortOrder)])
  )

  setText(sheet, 'J6', `PC No.  ${values.docNo}`)
  setText(sheet, 'J7', `Department : ${values.department}`)
  setText(sheet, 'B59', `Prepared by ${values.requester}`)

  const OTHER_CATEGORY_ID = 20
  const otherRows = [44, 45, 46, 47, 48, 49, 50]
  let otherIndex = 0

  const writeAmounts = (row, item) => {
    setNumber(sheet, `I${row}`, item.AmountBeforeVat)
    if (Number(item.VatAmount)) setNumber(sheet, `J${row}`, item.VatAmount)
    setNumber(sheet, `K${row}`, item.WhtAmount)
    clearFormula(sheet, `L${row}`)
    setNumber(sheet, `L${row}`, item.NetAmount)
  }

  items.forEach((item) => {
    const categoryId = Number(item.CategoryId) || null
    const sortOrder = categoryId ? categorySortOrder.get(categoryId) : null

    if (categoryId && sortOrder && categoryId !== OTHER_CATEGORY_ID) {
      writeAmounts(24 + sortOrder, item)
      return
    }

    // "Other" (category 20) or a fully custom item with no category at all -
    // the first one keeps row 44's own label unless a custom label/A-C code
    // was given, further ones spill into the blank 45-50 rows. Anything past
    // the 7th "other" item has nowhere left on this fixed-layout form and is
    // dropped (matches the paper form's own fixed row count).
    if (otherIndex >= otherRows.length) return
    const row = otherRows[otherIndex]
    otherIndex += 1
    if (item.CategoryLabelTh || row !== 44) setText(sheet, `C${row}`, item.CategoryLabelTh || '')
    if (item.ACCode) setText(sheet, `G${row}`, item.ACCode)
    writeAmounts(row, item)
  })

  // Blank out the template's "XXXXX" placeholder text on any 45-50 row that
  // no item claimed, so an unused overflow row prints empty instead of
  // literal placeholder text.
  for (let i = otherIndex; i < otherRows.length; i += 1) {
    const row = otherRows[i]
    if (row === 44) continue
    setText(sheet, `C${row}`, '')
    setText(sheet, `G${row}`, '')
  }

  const totals = items.reduce(
    (acc, item) => {
      acc.before += Number(item.AmountBeforeVat) || 0
      acc.vat += Number(item.VatAmount) || 0
      acc.wht += Number(item.WhtAmount) || 0
      acc.net += Number(item.NetAmount) || 0
      return acc
    },
    { before: 0, vat: 0, wht: 0, net: 0 }
  )
  clearFormula(sheet, 'I54')
  clearFormula(sheet, 'J54')
  clearFormula(sheet, 'K54')
  clearFormula(sheet, 'L54')
  setNumber(sheet, 'I54', totals.before)
  setNumber(sheet, 'J54', totals.vat)
  setNumber(sheet, 'K54', totals.wht)
  setNumber(sheet, 'L54', totals.net)
}

const fillNonCap = (sheet, detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  setText(sheet, 'C7', values.requestDate)
  setText(sheet, 'C8', values.department)
  setText(sheet, 'C10', values.businessUnit)
  setText(sheet, 'C12', values.title)
  setText(sheet, 'C16', values.remark)
  setNumber(sheet, 'C19', summary.totalAmount)
  setText(sheet, 'C20', values.requester)
  setText(sheet, 'J20', values.requestDate)
  // C23/C25 static labels are baked into Form_NONCAP.xlsx — only the value is
  // ours to set. C25 (e-mail) is left blank; the field no longer exists.
  setText(sheet, 'C23', values.vendorName)
}

const fillCompareForm = (sheet, detail) => {
  const compareMeta = (() => { try { return JSON.parse(detail.CompareMeta || '{}') } catch { return {} } })()

  setText(sheet, 'D5', compareMeta.category || '')
  setText(sheet, 'G5', compareMeta.currency || '')
  setText(sheet, 'C18', compareMeta.procurementComment || '')
}

const fillCompareFormWorksheet = (workbook, detail) => {
  const vendors = detail?.compareData?.vendors || []
  const items = detail?.compareData?.items || []
  const vatRate = Number(detail.VatRate) || 0

  const border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }
  const headerStyle = { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1A5C36' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border }
  const cellStyle   = { alignment: { vertical: 'center', wrapText: true }, border }
  const centerStyle = { ...cellStyle, alignment: { ...cellStyle.alignment, horizontal: 'center' } }
  const amtStyle    = { ...cellStyle, alignment: { ...cellStyle.alignment, horizontal: 'right' } }
  const lblStyle    = { ...cellStyle, font: { bold: true }, alignment: { horizontal: 'right', vertical: 'center' } }
  const totalStyle  = { ...amtStyle,  font: { bold: true } }
  const titleStyle  = { font: { bold: true, sz: 13 }, alignment: { horizontal: 'center' } }
  const compStyle   = { font: { bold: true, sz: 11 }, alignment: { horizontal: 'center' } }

  const numCell = (v, bold = false) => ({ v: Number(v) || 0, t: 'n', z: moneyFormat, s: bold ? totalStyle : amtStyle })

  const fixedCols = 6 // No, Item Code, Description, Unit, Qty, Current Price
  const colsPerVendor = 2 // Price, Total
  const totalCols = fixedCols + vendors.length * colsPerVendor + 1 // + Price Variance %

  const headerRow1 = [
    { v: 'No', s: headerStyle }, { v: 'Item Code', s: headerStyle }, { v: 'Description', s: headerStyle },
    { v: 'Unit', s: headerStyle }, { v: 'Qty', s: headerStyle }, { v: 'Current Price', s: headerStyle },
  ]
  vendors.forEach((vendor) => {
    headerRow1.push({ v: vendor.VendorName || '', s: headerStyle }, '')
  })
  headerRow1.push({ v: 'Price Variance %', s: headerStyle })

  const aoa = [
    [{ v: 'Guardforce Cash Solutions Security (Thailand) Company Limited', s: compStyle }, ...Array(totalCols - 1).fill('')],
    [{ v: 'PRICE COMPARISON', s: titleStyle }, ...Array(totalCols - 1).fill('')],
    [''],
    headerRow1,
    [
      '', '', '', '', '', '',
      ...vendors.flatMap(() => [{ v: 'Price', s: headerStyle }, { v: 'Total', s: headerStyle }]),
      '',
    ],
  ]

  const vendorIdToIndex = new Map(vendors.map((v, i) => [v.Id, i]))

  items.forEach((item, i) => {
    const row = [
      { v: i + 1, s: centerStyle },
      { v: item.ItemCode || '', s: cellStyle },
      { v: item.Description || '', s: cellStyle },
      { v: item.Unit || '', s: centerStyle },
      { v: Number(item.Quantity || 0), t: 'n', s: centerStyle },
      numCell(item.CurrentPrice),
    ]
    vendors.forEach((vendor, vIndex) => {
      const priceRow = (item.prices || []).find((p) => vendorIdToIndex.get(p.vendorId) === vIndex)
      row.push(numCell(priceRow?.price), numCell(priceRow?.total))
    })
    row.push(item.PriceVariancePercent != null ? { v: Number(item.PriceVariancePercent), t: 'n', s: centerStyle } : { v: '', s: centerStyle })
    aoa.push(row)
  })

  if (!items.length) {
    aoa.push([{ v: '-', s: centerStyle }, ...Array(totalCols - 1).fill({ v: '', s: cellStyle })])
  }

  const vendorTotal = (vIndex) =>
    items.reduce((sum, item) => {
      const priceRow = (item.prices || []).find((p) => vendorIdToIndex.get(p.vendorId) === vIndex)
      return sum + Number(priceRow?.total || 0)
    }, 0)

  const totalsRow = [{ v: 'Total', s: lblStyle }, ...Array(fixedCols - 1).fill({ v: '', s: cellStyle })]
  const vatRow = [{ v: `VAT (${vatRate}%)`, s: lblStyle }, ...Array(fixedCols - 1).fill({ v: '', s: cellStyle })]
  const grandRow = [{ v: 'Grand Total', s: lblStyle }, ...Array(fixedCols - 1).fill({ v: '', s: cellStyle })]
  vendors.forEach((vendor, vIndex) => {
    const total = vendorTotal(vIndex)
    const vat = total * (vatRate / 100)
    totalsRow.push({ v: '', s: cellStyle }, numCell(total, true))
    vatRow.push({ v: '', s: cellStyle }, numCell(vat, true))
    grandRow.push({ v: '', s: cellStyle }, numCell(total + vat, true))
  })
  totalsRow.push({ v: '', s: cellStyle })
  vatRow.push({ v: '', s: cellStyle })
  grandRow.push({ v: '', s: cellStyle })
  aoa.push(totalsRow, vatRow, grandRow)

  const termMerges = []
  const termRow = (label, field) => {
    const row = [{ v: label, s: lblStyle }, ...Array(fixedCols - 1).fill({ v: '', s: cellStyle })]
    vendors.forEach((vendor, vIndex) => {
      termMerges.push({ rowOffset: aoa.length, c: fixedCols + vIndex * colsPerVendor })
      row.push({ v: vendor[field] || '', s: cellStyle }, '')
    })
    row.push({ v: '', s: cellStyle })
    aoa.push(row)
  }
  aoa.push([''])
  termRow('Payment Term', 'PaymentTerm')
  termRow('Warranty', 'Warranty')
  termRow('Delivery Lead Time', 'DeliveryLeadTime')
  termRow('Price Validity', 'PriceValidity')
  termRow('Remark', 'Remark')

  const ws = XLSX.utils.aoa_to_sheet(aoa)

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
  ]
  vendors.forEach((_, vIndex) => {
    const c = fixedCols + vIndex * colsPerVendor
    ws['!merges'].push({ s: { r: 3, c }, e: { r: 3, c: c + 1 } })
  })
  termMerges.forEach(({ rowOffset, c }) => {
    ws['!merges'].push({ s: { r: rowOffset, c }, e: { r: rowOffset, c: c + 1 } })
  })
  ws['!cols'] = [
    { wpx: 36 }, { wpx: 80 }, { wpx: 200 }, { wpx: 60 }, { wpx: 50 }, { wpx: 90 },
    ...vendors.flatMap(() => [{ wpx: 80 }, { wpx: 90 }]),
    { wpx: 160 },
  ]

  XLSX.utils.book_append_sheet(workbook, ws, 'Price Comparison')
}

const thinBorder = { style: 'thin', color: { rgb: '000000' } }

const addBorder = (sheet, address, sides) => {
  const cell = ensureCell(sheet, address)
  cell.s = cell.s || {}
  cell.s.border = cell.s.border || {}
  sides.forEach((side) => {
    cell.s.border[side] = thinBorder
  })
}

const addFont = (sheet, address, font = {}) => {
  const cell = ensureCell(sheet, address)
  cell.s = cell.s || {}
  cell.s.font = { ...(cell.s.font || {}), ...font }
}

const forEachAddress = (rangeAddress, callback) => {
  const range = XLSX.utils.decode_range(rangeAddress)
  for (let row = range.s.r; row <= range.e.r; row += 1) {
    for (let col = range.s.c; col <= range.e.c; col += 1) {
      callback(XLSX.utils.encode_cell({ r: row, c: col }), row, col, range)
    }
  }
}

const addGrid = (sheet, rangeAddress) => {
  forEachAddress(rangeAddress, (address) => addBorder(sheet, address, ['top', 'right', 'bottom', 'left']))
}

const addBox = (sheet, rangeAddress) => {
  forEachAddress(rangeAddress, (address, row, col, range) => {
    const sides = []
    if (row === range.s.r) sides.push('top')
    if (row === range.e.r) sides.push('bottom')
    if (col === range.s.c) sides.push('left')
    if (col === range.e.c) sides.push('right')
    if (sides.length) addBorder(sheet, address, sides)
  })
}

const addHorizontalLine = (sheet, rangeAddress, side) => {
  forEachAddress(rangeAddress, (address) => addBorder(sheet, address, [side]))
}

const addVerticalLine = (sheet, rangeAddress, side) => {
  forEachAddress(rangeAddress, (address) => addBorder(sheet, address, [side]))
}

const decorateDarSheet = (sheet) => {
  addBox(sheet, 'B1:K57')
  addGrid(sheet, 'B5:K8')
  addBox(sheet, 'B11:K19')
  addHorizontalLine(sheet, 'B11:K11', 'bottom')
  addBox(sheet, 'B20:K29')
  addHorizontalLine(sheet, 'B20:K20', 'bottom')
  addHorizontalLine(sheet, 'B29:K29', 'top')
  addVerticalLine(sheet, 'H20:H29', 'left')
  addVerticalLine(sheet, 'I20:I29', 'left')
  addVerticalLine(sheet, 'J20:J29', 'left')
  addVerticalLine(sheet, 'K20:K29', 'left')
  addHorizontalLine(sheet, 'C25:E25', 'top')
  addHorizontalLine(sheet, 'C25:E25', 'bottom')
  addGrid(sheet, 'B30:K43')
  addGrid(sheet, 'B45:K47')
  addGrid(sheet, 'B49:K57')
  ;['C2', 'B3', 'B4', 'B45', 'G45', 'B49', 'G49'].forEach((address) => addFont(sheet, address, { bold: true }))
}

const clearFormula = (sheet, address) => {
  const cell = sheet[address]
  if (cell) delete cell.f
}

const fillCar = (sheet, detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  setText(sheet, 'C5', values.country)
  setText(sheet, 'F5', values.requestDate)
  setText(sheet, 'I5', values.docNo)
  setText(sheet, 'C6', values.company)
  setText(sheet, 'C7', values.businessUnit)
  setText(sheet, 'C8', values.department)
  setText(sheet, 'B12', values.title)
  setText(sheet, 'B13', values.remark)

  ;(detail.Items || []).slice(0, 11).forEach((item, index) => {
    const row = 18 + index
    setText(sheet, `B${row}`, item.ItemDescription || '')
    clearFormula(sheet, `H${row}`)
    setNumber(sheet, `H${row}`, getItemAmount(item))
  })

  clearFormula(sheet, 'H29')
  setNumber(sheet, 'H29', summary.totalAmount)

  // B45/B47 static labels are baked into Form_CAR.xlsx — only the value is
  // ours to set. B47 (e-mail) is left blank; the field no longer exists.
  setText(sheet, 'B45', values.vendorName)
}

const fillDar = (sheet, detail) => {
  const values = commonValues(detail)
  const darMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const costOrig  = Number(darMeta.darCostOrig  ?? 0)
  const costReval = Number(darMeta.darCostReval ?? 0)
  const adOrig    = Number(darMeta.darAdOrig    ?? 0)
  const adReval   = Number(darMeta.darAdReval   ?? 0)
  const costBal   = costOrig + costReval
  const adBal     = adOrig + adReval
  const nbvOrig   = costOrig + adOrig
  const nbvReval  = costReval + adReval
  const nbvBal    = costBal + adBal
  setText(sheet, 'C5', values.country)
  setText(sheet, 'F5', values.requestDate)
  setText(sheet, 'C6', values.company)
  setText(sheet, 'C7', values.businessUnit)
  // F7/F9 (Date Open / Date Closed) are dropped — DAR no longer collects these.
  // Their static labels are baked into Form_DAR.xlsx and can't be removed here.
  if (darMeta.darAssetClass) setText(sheet, 'I7', darMeta.darAssetClass)
  setText(sheet, 'C8', values.department)
  if (darMeta.darEstimatedLife) setText(sheet, 'I8', String(darMeta.darEstimatedLife))
  setText(sheet, 'B12', values.title || values.remark || joinedItems(detail))
  if (costOrig) setNumber(sheet, 'C23', costOrig)
  if (costReval) setNumber(sheet, 'D23', costReval)
  if (costBal) setNumber(sheet, 'E23', costBal)
  if (adOrig) setNumber(sheet, 'C24', adOrig)
  if (adReval) setNumber(sheet, 'D24', adReval)
  if (adBal) setNumber(sheet, 'E24', adBal)
  if (nbvOrig) setNumber(sheet, 'C25', nbvOrig)
  if (nbvReval) setNumber(sheet, 'D25', nbvReval)
  if (nbvBal) setNumber(sheet, 'E25', nbvBal)
  if (darMeta.darCapital) setNumber(sheet, 'H29', Number(darMeta.darCapital))
  else setText(sheet, 'H29', '-')
  if (darMeta.darLease) setNumber(sheet, 'I29', Number(darMeta.darLease))
  else setText(sheet, 'I29', '-')
  setText(sheet, 'J29', '')
}

const fillCostSheetWorksheet = (workbook, detail) => {
  const items = detail?.costSheet?.items || []
  const total = items.reduce((s, it) => s + Number(it.Amount || 0), 0)

  const border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }
  const headerStyle = { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1A5C36' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border }
  const cellStyle   = { alignment: { vertical: 'center', wrapText: true }, border }
  const centerStyle = { ...cellStyle, alignment: { ...cellStyle.alignment, horizontal: 'center' } }
  const amtStyle    = { ...cellStyle, alignment: { ...cellStyle.alignment, horizontal: 'right' } }
  const lblStyle    = { ...cellStyle, font: { bold: true }, alignment: { horizontal: 'right', vertical: 'center' } }
  const totalStyle  = { ...amtStyle,  font: { bold: true } }
  const titleStyle  = { font: { bold: true, sz: 13 }, alignment: { horizontal: 'center' } }
  const compStyle   = { font: { bold: true, sz: 11 }, alignment: { horizontal: 'center' } }

  const numCell = (v, bold = false) => ({ v: Number(v) || 0, t: 'n', z: moneyFormat, s: bold ? totalStyle : amtStyle })

  const aoa = [
    [{ v: 'Guardforce Cash Solutions Security (Thailand) Company Limited', s: compStyle }, '', '', '', ''],
    [{ v: 'COST SHEET', s: titleStyle }, '', '', '', ''],
    [''],
    [
      { v: 'No',                       s: headerStyle },
      { v: 'Service Type',             s: headerStyle },
      { v: 'Cost Center',              s: headerStyle },
      { v: 'Amount (THB)',             s: headerStyle },
      { v: 'Location (Please circle)', s: headerStyle },
    ],
  ]

  items.forEach((item, i) => {
    aoa.push([
      { v: i + 1,                                                                              s: centerStyle },
      { v: item.ServiceType || '',                                                             s: cellStyle   },
      { v: item.CostCenter  || '',                                                             s: centerStyle },
      numCell(item.Amount),
      { v: item.LocationCode ? `${item.LocationCode} - ${item.LocationName || ''}` : '',      s: cellStyle   },
    ])
  })

  if (!items.length) aoa.push([{ v: '-', s: centerStyle }, { v: '', s: cellStyle }, { v: '', s: cellStyle }, { v: '', s: cellStyle }, { v: '', s: cellStyle }])

  aoa.push([
    { v: '', s: cellStyle }, { v: '', s: cellStyle },
    { v: 'Total Expenses', s: lblStyle },
    numCell(total, true),
    { v: '', s: cellStyle },
  ])

  const ws = XLSX.utils.aoa_to_sheet(aoa)

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 4 } },
    { s: { r: aoa.length - 1, c: 0 }, e: { r: aoa.length - 1, c: 1 } },
  ]
  ws['!cols'] = [{ wpx: 36 }, { wpx: 200 }, { wpx: 80 }, { wpx: 100 }, { wpx: 130 }]
  ws['!rows'] = [{ hpt: 20 }, { hpt: 22 }, { hpt: 6 }, { hpt: 22 }]

  XLSX.utils.book_append_sheet(workbook, ws, 'Cost Sheet')
}

export const fillReportWorkbook = (workbook, detail) => {
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  const key = resolveTemplateKey(detail.DocTypeName || detail.DocumentType || detail.DocType)

  if (key === 'advance') fillAdvance(sheet, detail)
  else if (key === 'advancesettlement') fillAdvanceSettlement(sheet, detail)
  else if (key === 'pettycash') fillPettyCash(sheet, detail)
  else if (key === 'pettycashsettlement') fillPettyCashSettlement(sheet, detail)
  else if (key === 'noncap') fillNonCap(sheet, detail)
  else if (key === 'dar') fillDar(sheet, detail)
  else if (key === 'car') fillCar(sheet, detail)
  else if (key === 'compareform') fillCompareForm(sheet, detail)
  else if (key === 'lar') fillStandardAppropriation(sheet, detail, 16, { amount: 'I', total: 'I24' })
  else fillStandardAppropriation(sheet, detail, 18, { amount: 'H' })

  if (key === 'compareform') fillCompareFormWorksheet(workbook, detail)
  if (key !== 'dar') fillCostSheetWorksheet(workbook, detail)

  return workbook
}

const getCellSpan = (merges, row, col) => {
  const owner = merges.find((merge) => merge.s.r === row && merge.s.c === col)
  if (!owner) return null
  return {
    rowspan: owner.e.r - owner.s.r + 1,
    colspan: owner.e.c - owner.s.c + 1,
  }
}

const isCoveredCell = (merges, row, col) =>
  merges.some((merge) => row >= merge.s.r && row <= merge.e.r && col >= merge.s.c && col <= merge.e.c && !(row === merge.s.r && col === merge.s.c))

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const colorToCss = (color) => {
  const rgb = color?.rgb || color?.fgColor?.rgb
  if (!rgb) return ''
  return `#${String(rgb).slice(-6)}`
}

const borderCss = (border = {}) => {
  if (!border?.style) return '0'
  const color = colorToCss(border.color) || '#777'
  const style = border.style ? 'solid' : 'solid'
  return `1px ${style} ${color}`
}

const cellStyle = (cell, box) => {
  const style = cell?.s || {}
  const css = [
    `left:${box.left}px`,
    `top:${box.top}px`,
    `width:${box.width}px`,
    `height:${box.height}px`,
    'font-size:8px',
    'white-space:pre-wrap',
  ]
  if (style.font?.bold) css.push('font-weight:700')
  if (style.font?.italic) css.push('font-style:italic')
  if (style.font?.sz) css.push(`font-size:${Math.max(7, Number(style.font.sz))}pt`)
  css.push(`justify-content:${style.alignment?.horizontal === 'right' ? 'flex-end' : style.alignment?.horizontal === 'center' ? 'center' : 'flex-start'}`)
  css.push(`align-items:${style.alignment?.vertical === 'bottom' ? 'flex-end' : style.alignment?.vertical === 'center' ? 'center' : 'flex-start'}`)
  if (style.alignment?.wrapText) css.push('white-space:pre-wrap')
  if (style.fill?.fgColor) {
    const bg = colorToCss(style.fill.fgColor)
    if (bg && bg !== '#000000') css.push(`background:${bg}`)
  }
  const fontColor = colorToCss(style.font?.color)
  if (fontColor) css.push(`color:${fontColor}`)
  if (style.border?.top?.style) css.push(`border-top:${borderCss(style.border.top)}`)
  if (style.border?.right?.style) css.push(`border-right:${borderCss(style.border.right)}`)
  if (style.border?.bottom?.style) css.push(`border-bottom:${borderCss(style.border.bottom)}`)
  if (style.border?.left?.style) css.push(`border-left:${borderCss(style.border.left)}`)
  return css.join(';')
}

const colWidth = (cols, index) => {
  const col = cols[index]
  if (col?.hidden) return 0
  return Math.round(col?.wpx || (col?.wch ? col.wch * 7 : 64))
}

const rowHeight = (rows, index) => {
  const row = rows[index]
  if (row?.hidden) return 0
  return Math.round(row?.hpx || (row?.hpt ? row.hpt * (96 / 72) : 22))
}

const sumRange = (start, end, getter) => {
  let total = 0
  for (let index = start; index <= end; index += 1) total += getter(index)
  return total
}

export const sheetToHtml = (sheet) => {
  const ref = sheet['!ref']
  if (!ref) return ''

  const range = XLSX.utils.decode_range(ref)
  const merges = sheet['!merges'] || []
  const cols = sheet['!cols'] || []
  const rows = sheet['!rows'] || []
  const getColWidth = (index) => colWidth(cols, index)
  const getRowHeight = (index) => rowHeight(rows, index)
  const colLeft = []
  const rowTop = []
  let totalWidth = 0
  let totalHeight = 0

  for (let col = range.s.c; col <= range.e.c; col += 1) {
    colLeft[col] = totalWidth
    totalWidth += getColWidth(col)
  }

  for (let row = range.s.r; row <= range.e.r; row += 1) {
    rowTop[row] = totalHeight
    totalHeight += getRowHeight(row)
  }

  let html = `<div class="excel-sheet-canvas" style="width:${totalWidth}px;height:${totalHeight}px">`

  for (let row = range.s.r; row <= range.e.r; row += 1) {
    if (rows[row]?.hidden) continue
    for (let col = range.s.c; col <= range.e.c; col += 1) {
      if (cols[col]?.hidden || isCoveredCell(merges, row, col)) continue
      const address = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = sheet[address]
      const hasValue = cell?.v !== undefined && String(cell.v).trim() !== ''
      const hasVisibleStyle = Boolean(
        cell?.s?.fill?.fgColor ||
        cell?.s?.font?.bold ||
        cell?.s?.font?.italic ||
        cell?.s?.border?.top?.style ||
        cell?.s?.border?.right?.style ||
        cell?.s?.border?.bottom?.style ||
        cell?.s?.border?.left?.style
      )
      if (!hasValue && !hasVisibleStyle) continue

      const span = getCellSpan(merges, row, col)
      const box = {
        left: colLeft[col],
        top: rowTop[row],
        width: span ? sumRange(col, col + span.colspan - 1, getColWidth) : getColWidth(col),
        height: span ? sumRange(row, row + span.rowspan - 1, getRowHeight) : getRowHeight(row),
      }
      html += `<div class="excel-cell" style="${cellStyle(cell, box)}">${escapeHtml(cell?.w ?? cell?.v ?? '')}</div>`
    }
  }

  html += '</div>'
  return html
}

const directChildren = (node, tagName) => Array.from(node?.children || []).filter((child) => child.tagName === tagName)

const parseTemplateXml = (buffer) => {
  const files = unzipSync(new Uint8Array(buffer))
  const text = (path) => (files[path] ? strFromU8(files[path]) : '')
  const parser = new DOMParser()
  return {
    sheet: parser.parseFromString(text('xl/worksheets/sheet1.xml'), 'application/xml'),
    styles: parser.parseFromString(text('xl/styles.xml'), 'application/xml'),
    sharedStrings: parser.parseFromString(text('xl/sharedStrings.xml') || '<sst />', 'application/xml'),
  }
}

const parseTemplateStyles = (stylesXml) => {
  const themeColorMap = {
    0: '#FFFFFF',
    1: '#000000',
    2: '#EEECE1',
    3: '#1F497D',
    4: '#4F81BD',
    5: '#C0504D',
    6: '#9BBB59',
    7: '#8064A2',
    8: '#4BACC6',
    9: '#F79646',
  }

  const readColor = (node) => {
    const rgb = node?.getAttribute('rgb')
    if (rgb) return `#${rgb.slice(-6)}`
    const indexed = node?.getAttribute('indexed')
    if (indexed === '64') return ''
    const theme = node?.getAttribute('theme')
    return theme !== null ? themeColorMap[theme] || '' : ''
  }

  const fonts = directChildren(stylesXml.querySelector('fonts'), 'font').map((font) => {
    const size = font.querySelector('sz')?.getAttribute('val')
    return {
      bold: Boolean(font.querySelector('b')),
      italic: Boolean(font.querySelector('i')),
      size: size ? Number(size) : null,
      color: readColor(font.querySelector('color')),
    }
  })

  const fills = directChildren(stylesXml.querySelector('fills'), 'fill').map((fill) => {
    const pattern = fill.querySelector('patternFill')
    if (!pattern || pattern.getAttribute('patternType') === 'none') return ''
    return readColor(pattern.querySelector('fgColor')) || readColor(pattern.querySelector('bgColor'))
  })

  const borders = directChildren(stylesXml.querySelector('borders'), 'border').map((border) => {
    const readSide = (side) => {
      const node = border.querySelector(side)
      const style = node?.getAttribute('style')
      if (!style) return ''
      const color = node.querySelector('color')?.getAttribute('rgb')
      return `1px solid ${color ? `#${color.slice(-6)}` : '#000'}`
    }
    return {
      top: readSide('top'),
      right: readSide('right'),
      bottom: readSide('bottom'),
      left: readSide('left'),
    }
  })

  return directChildren(stylesXml.querySelector('cellXfs'), 'xf').map((xf) => {
    const alignment = xf.querySelector('alignment')
    return {
      font: fonts[Number(xf.getAttribute('fontId') || 0)] || {},
      fill: fills[Number(xf.getAttribute('fillId') || 0)] || '',
      border: borders[Number(xf.getAttribute('borderId') || 0)] || {},
      horizontal: alignment?.getAttribute('horizontal') || '',
      vertical: alignment?.getAttribute('vertical') || '',
      wrapText: alignment?.getAttribute('wrapText') === '1',
    }
  })
}

const parseTemplateSheet = (sheetXml) => {
  const cols = []
  const colStyleIds = []
  sheetXml.querySelectorAll('cols col').forEach((col) => {
    const min = Number(col.getAttribute('min')) - 1
    const max = Number(col.getAttribute('max')) - 1
    const width = Number(col.getAttribute('width') || 8.43)
    const hidden = col.getAttribute('hidden') === '1'
    const styleId = col.getAttribute('style') !== null ? Number(col.getAttribute('style')) : null
    for (let index = min; index <= max; index += 1) {
      cols[index] = { width: Math.round(width * 7 + 5), hidden }
      if (styleId !== null) colStyleIds[index] = styleId
    }
  })

  const rows = []
  const rowStyleIds = []
  const styleIds = {}
  sheetXml.querySelectorAll('sheetData row').forEach((rowNode) => {
    const rowIndex = Number(rowNode.getAttribute('r')) - 1
    const height = rowNode.getAttribute('ht')
    rows[rowIndex] = {
      height: height ? Math.round(Number(height)) : 22,
      hidden: rowNode.getAttribute('hidden') === '1',
    }
    if (rowNode.getAttribute('s') !== null) rowStyleIds[rowIndex] = Number(rowNode.getAttribute('s'))
    rowNode.querySelectorAll('c').forEach((cellNode) => {
      const address = cellNode.getAttribute('r')
      if (address) styleIds[address] = Number(cellNode.getAttribute('s') || 0)
    })
  })

  const merges = Array.from(sheetXml.querySelectorAll('mergeCells mergeCell'))
    .map((node) => node.getAttribute('ref'))
    .filter(Boolean)
    .map((ref) => XLSX.utils.decode_range(ref))

  const dimensionRef = sheetXml.querySelector('dimension')?.getAttribute('ref') || 'A1'
  return {
    range: XLSX.utils.decode_range(dimensionRef),
    cols,
    rows,
    colStyleIds,
    rowStyleIds,
    styleIds,
    merges,
  }
}

const templateCellStyle = (style, box) => {
  const css = [
    `left:${box.left}px`,
    `top:${box.top}px`,
    `width:${box.width}px`,
    `height:${box.height}px`,
    'font-size:8px',
    'line-height:1.15',
    'white-space:pre-wrap',
    'box-sizing:border-box',
  ]
  if (style?.font?.bold) css.push('font-weight:700')
  if (style?.font?.italic) css.push('font-style:italic')
  if (style?.font?.size) css.push(`font-size:${Math.max(7, Number(style.font.size))}pt`)
  if (style?.font?.color) css.push(`color:${style.font.color}`)
  if (style?.fill) css.push(`background:${style.fill}`)
  css.push(`justify-content:${style?.horizontal === 'right' ? 'flex-end' : style?.horizontal === 'center' ? 'center' : 'flex-start'}`)
  css.push(`align-items:${style?.vertical === 'center' ? 'center' : style?.vertical === 'bottom' ? 'flex-end' : 'flex-start'}`)
  if (style?.border?.top) css.push(`border-top:${style.border.top}`)
  if (style?.border?.right) css.push(`border-right:${style.border.right}`)
  if (style?.border?.bottom) css.push(`border-bottom:${style.border.bottom}`)
  if (style?.border?.left) css.push(`border-left:${style.border.left}`)
  return css.join(';')
}

const templateWorkbookToHtml = (workbook, buffer) => {
  const sheet = workbook?.Sheets?.[workbook.SheetNames[0]]
  if (!sheet || !buffer) return ''

  const { sheet: sheetXml, styles: stylesXml, sharedStrings } = parseTemplateXml(buffer)
  const styles = parseTemplateStyles(stylesXml)
  const template = parseTemplateSheet(sheetXml)
  const cols = template.cols.map((col, index) => ({
    width: sheet['!cols']?.[index]?.wpx || col?.width || 64,
    hidden: Boolean(sheet['!cols']?.[index]?.hidden || col?.hidden),
  }))
  const rows = template.rows.map((row, index) => ({
    height: sheet['!rows']?.[index]?.hpx || row?.height || 22,
    hidden: Boolean(sheet['!rows']?.[index]?.hidden || row?.hidden),
  }))
  const sharedStringValues = directChildren(sharedStrings.querySelector('sst'), 'si').map((si) =>
    directChildren(si, 't').length
      ? directChildren(si, 't')
          .map((node) => node.textContent || '')
          .join('')
      : Array.from(si.querySelectorAll('t'))
          .map((node) => node.textContent || '')
          .join('')
  )
  const colLeft = []
  const rowTop = []
  let totalWidth = 0
  let totalHeight = 0

  for (let col = template.range.s.c; col <= template.range.e.c; col += 1) {
    colLeft[col] = totalWidth
    if (!cols[col]?.hidden) totalWidth += cols[col]?.width || 64
  }

  for (let row = template.range.s.r; row <= template.range.e.r; row += 1) {
    rowTop[row] = totalHeight
    if (!rows[row]?.hidden) totalHeight += rows[row]?.height || 22
  }

  let html = `<div class="excel-sheet-canvas" style="width:${totalWidth}px;height:${totalHeight}px">`

  for (let row = template.range.s.r; row <= template.range.e.r; row += 1) {
    if (rows[row]?.hidden) continue
    for (let col = template.range.s.c; col <= template.range.e.c; col += 1) {
      if (cols[col]?.hidden || isCoveredCell(template.merges, row, col)) continue
      const address = XLSX.utils.encode_cell({ r: row, c: col })
      const style = styles[template.styleIds[address] ?? template.rowStyleIds[row] ?? template.colStyleIds[col] ?? 0] || {}
      const cell = sheet[address]
      const rawTemplateCell = sheetXml.querySelector(`c[r="${address}"]`)
      const span = getCellSpan(template.merges, row, col)
      const box = {
        left: colLeft[col],
        top: rowTop[row],
        width: span ? sumRange(col, col + span.colspan - 1, (index) => (cols[index]?.hidden ? 0 : cols[index]?.width || 64)) : cols[col]?.width || 64,
        height: span ? sumRange(row, row + span.rowspan - 1, (index) => (rows[index]?.hidden ? 0 : rows[index]?.height || 22)) : rows[row]?.height || 22,
      }
      const contentValue =
        cell?.w ??
        cell?.v ??
        (rawTemplateCell?.getAttribute('t') === 's' ? sharedStringValues[Number(rawTemplateCell.querySelector('v')?.textContent || 0)] : rawTemplateCell?.querySelector('v')?.textContent) ??
        ''
      const content = escapeHtml(contentValue)
      const hasBorder = Boolean(style.border?.top || style.border?.right || style.border?.bottom || style.border?.left)
      if (!content && !hasBorder) continue
      html += `<div class="excel-cell" style="${templateCellStyle(style, box)}">${content}</div>`
    }
  }

  html += '</div>'
  return html
}

const formatMoney = (value) =>
  (Number(value) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const joinedItems = (detail) =>
  (detail.Items || [])
    .map((item, index) => `${index + 1}. ${item.ItemDescription || ''}`.trim())
    .filter(Boolean)
    .join('\n')

const reportYear = (detail) => {
  const rawDate = detail?.RequestDate || detail?.CreateDate
  const parsed = rawDate ? new Date(rawDate) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.getFullYear() : new Date().getFullYear()
}

const yearMonths = (year) => Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`)

const itemRows = (detail, minRows = 5) => {
  const rows = (detail.Items || []).map((item, index) => ({
    no: index + 1,
    description: item.ItemDescription || item.Description || '',
    amount: getItemAmount(item),
  }))

  while (rows.length < minRows) rows.push({ no: '', description: '', amount: 0 })
  return rows
}

const larReportHtml = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const year = reportYear(detail)
  const months = yearMonths(year)
  const rows = itemRows(detail, 6).slice(0, 6)
  const projectDescription = values.title || values.remark || joinedItems(detail)
  const totalPlanned = summary.totalAmount
  const amountThisRequest = summary.totalAmount
  const totalThousand = summary.totalAmount / 1000

  return `
    <section class="lar-report lar-xlsx">
      <table class="lar-form-table">
        <colgroup>
          <col class="c1" /><col class="c2" /><col class="c3" /><col class="c4" /><col class="c5" />
          <col class="c6" /><col class="c7" /><col class="c8" /><col class="c9" /><col class="c10" />
        </colgroup>
        <tbody>
          <tr class="lar-blank"><td colspan="10"></td></tr>
          <tr class="lar-title-row">
            <td class="lar-main-title" colspan="3">Lease<br>Appropriation<br>Request and Authority</td>
            <td colspan="4"></td>
            <td class="lar-logo-cell" colspan="3"><img src="${gfcsReportLogoUrl}" alt="GFCS" /></td>
          </tr>
          <tr class="lar-info-row">
            <td>Country:</td>
            <td colspan="2">${escapeHtml(values.country)}</td>
            <td>Date request:</td>
            <td colspan="3">${escapeHtml(values.requestDate)}</td>
            <td>Program log:</td>
            <td class="check-cell">${checked(false)}</td>
            <td>In plan</td>
          </tr>
          <tr class="lar-info-row tall">
            <td>Company:</td>
            <td colspan="2">${escapeHtml(values.company)}</td>
            <td></td>
            <td colspan="3"></td>
            <td></td>
            <td class="check-cell">${checked(false)}</td>
            <td>Out of plan</td>
          </tr>
          <tr class="lar-info-row">
            <td>Business Unit</td>
            <td colspan="2">${escapeHtml(values.businessUnit)}</td>
            <td>Date Open:</td>
            <td colspan="3"></td>
            <td></td>
            <td></td>
            <td></td>
          </tr>
          <tr class="lar-info-row">
            <td>Physical site:</td>
            <td colspan="2">${escapeHtml(values.department)}</td>
            <td>Date Closed:</td>
            <td colspan="3"></td>
            <td>Lease Period:</td>
            <td></td>
            <td>months</td>
          </tr>
          <tr class="lar-project-title"><td colspan="10">Project Title Description</td></tr>
          <tr class="lar-project-area"><td colspan="10">${escapeHtml(projectDescription || '')}</td></tr>
          <tr class="lar-expense-head">
            <td colspan="7">Project Description</td>
            <td colspan="2">Lease (Incl.<br>VAT if any)<br>THB</td>
            <td>Expense<br>THB<br>( Excl. VAT if any )</td>
          </tr>
          ${rows
            .map(
              (row) => `
                <tr class="lar-expense-row">
                  <td colspan="7">${escapeHtml(row.description)}</td>
                  <td colspan="2" class="money">${row.amount ? formatMoney(row.amount) : '-'}</td>
                  <td class="money">${row.amount ? formatMoney(row.amount) : '-'}</td>
                </tr>
              `
            )
            .join('')}
          <tr class="lar-total-row">
            <td colspan="7"></td>
            <td>Totals:</td>
            <td class="money">${formatMoney(summary.totalAmount)}</td>
            <td class="money">${formatMoney(summary.subTotalAmount || summary.totalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <table class="lar-summary-table">
        <colgroup>
          <col class="s1" /><col class="s2" /><col class="s3" /><col class="s4" /><col class="s5" />
          <col class="s6" /><col class="s7" /><col class="s8" /><col class="s9" /><col class="s10" />
        </colgroup>
        <tbody>
          <tr class="lar-summary-head">
            <td>Status</td>
            <td colspan="2">Current Estimate<br>THB</td>
            <td colspan="3">Cash Flow Summary (THB'000)</td>
            <td colspan="4">Profit &amp; Loss Summary (THB'000)</td>
          </tr>
          <tr class="lar-summary-sub">
            <td></td>
            <td colspan="2"></td>
            <td></td>
            <td>Pay out</td>
            <td>Cum.</td>
            <td></td>
            <td colspan="2">Amount</td>
            <td>Cum.</td>
          </tr>
          ${months
            .map((month, index) => {
              const status =
                index === 1 ? 'Total Planned' : index === 4 ? 'Appropriated<br>To Date' : index === 7 ? 'Amount of<br>This Request' : index === 10 ? 'Balance' : ''
              const estimate =
                index === 1 ? totalPlanned : index === 4 ? 0 : index === 7 ? amountThisRequest : index === 10 ? Math.max(totalPlanned - amountThisRequest, 0) : null
              return `
                <tr class="lar-summary-row">
                  <td>${status}</td>
                  <td colspan="2" class="money">${estimate === null ? '' : estimate ? formatMoney(estimate) : '-'}</td>
                  <td>${month}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td>${month}</td>
                  <td colspan="2" class="money">-</td>
                  <td class="money">-</td>
                </tr>
              `
            })
            .join('')}
          <tr class="lar-payment-row"><td colspan="10">Vendor Name ชื่อผู้ขาย:</td></tr>
          <tr class="lar-payment-row"><td colspan="10">${escapeHtml(values.vendorName)}</td></tr>
          <tr class="lar-sign-head"><td colspan="3">Prepared by</td><td colspan="2">Signature &amp; Date</td><td colspan="3">Checked/Approved by</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-sign-blank"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-blank"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-gap"><td colspan="10"></td></tr>
          <tr class="lar-approval-head"><td colspan="3">Local Approval</td><td colspan="2">Signature &amp; Date</td><td colspan="3">HQ Approval</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nittaya Chimthim</strong><small>Administration Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Catherine Zuo</strong><small>Chief Financial Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Sirichaya Yanyongdilok</strong><small>F&A Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Olivia Wang</strong><small>Chief Executive Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nathamon Charoenthanwa</strong><small>Financial Controller</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Kelvin Chu</strong><small>Managing Director</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
        </tbody>
      </table>
      <footer class="lar-footer">
        <span>แบบฟอร์มนี้ใช้แทนแบบฟอร์มฉบับก่อนหน้านี้</span>
        <span>AD-PCM-012-18</span>
      </footer>
    </section>
  `
}

const darReportHtml = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const year = reportYear(detail)
  const months = yearMonths(year)
  const rows = itemRows(detail, 6).slice(0, 6)
  const projectDescription = values.title || values.remark || joinedItems(detail)
  const totalPlanned = summary.totalAmount
  const amountThisRequest = summary.totalAmount
  const totalThousand = summary.totalAmount / 1000
  const darMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const costOrig  = Number(darMeta.darCostOrig  ?? 0)
  const costReval = Number(darMeta.darCostReval ?? 0)
  const adOrig    = Number(darMeta.darAdOrig    ?? 0)
  const adReval   = Number(darMeta.darAdReval   ?? 0)
  const costBal   = costOrig + costReval
  const adBal     = adOrig + adReval
  const nbvOrig   = costOrig + adOrig
  const nbvReval  = costReval + adReval
  const nbvBal    = costBal + adBal
  const darCapital = Number(darMeta.darCapital ?? 0)
  const darLease   = Number(darMeta.darLease   ?? 0)
  const darExpense = darCapital + darLease
  const fmt = (v) => v ? formatMoney(v) : '-'

  return `
    <section class="dar-report lar-xlsx">
      <table class="lar-form-table dar-form-table">
        <colgroup>
          <col class="c1" /><col class="c2" /><col class="c3" /><col class="c4" /><col class="c5" />
          <col class="c6" /><col class="c7" /><col class="c8" /><col class="c9" /><col class="c10" />
        </colgroup>
        <tbody>
          <tr class="lar-blank"><td colspan="10"></td></tr>
          <tr class="lar-title-row">
            <td class="lar-main-title" colspan="3">Disposal<br>Appropriation<br>Request and Authority</td>
            <td colspan="4"></td>
            <td class="lar-logo-cell" colspan="3"><img src="${gfcsReportLogoUrl}" alt="GFCS" /></td>
          </tr>
          <tr class="lar-info-row">
            <td>Country:</td>
            <td colspan="2">${escapeHtml(values.country)}</td>
            <td>Date request:</td>
            <td colspan="3">${escapeHtml(values.requestDate)}</td>
            <td>Program log:</td>
            <td class="check-cell">${checked(false)}</td>
            <td>In plan</td>
          </tr>
          <tr class="lar-info-row tall">
            <td>Company:</td>
            <td colspan="2">${escapeHtml(values.company)}</td>
            <td></td>
            <td colspan="3"></td>
            <td></td>
            <td class="check-cell">${checked(false)}</td>
            <td>Out of plan</td>
          </tr>
          <tr class="lar-info-row">
            <td>Business Unit:</td>
            <td colspan="2">${escapeHtml(values.businessUnit)}</td>
            <td></td>
            <td colspan="3"></td>
            <td>Asset class:</td>
            <td colspan="2">${escapeHtml(darMeta.darAssetClass || '')}</td>
          </tr>
          <tr class="lar-info-row">
            <td>Physical site:</td>
            <td colspan="2">${escapeHtml(values.department)}</td>
            <td></td>
            <td colspan="3"></td>
            <td>Estimated life:</td>
            <td>${escapeHtml(darMeta.darEstimatedLife ? String(darMeta.darEstimatedLife) : '')}</td>
            <td>years</td>
          </tr>
          <tr class="dar-title-label"><td colspan="10">Project Title Description</td></tr>
          <tr class="dar-title-area"><td colspan="10">${escapeHtml(projectDescription || '')}</td></tr>
          <tr class="dar-expense-head">
            <td class="dar-project-head" colspan="7">Project Description</td>
            <td class="dar-capital-head">Capital<br>THB</td>
            <td class="dar-lease-head">Lease<br>THB</td>
            <td class="dar-expense-label">Expense<br>THB<br>(Reference only)</td>
          </tr>
          <tr class="dar-cost-body">
            <td colspan="7">
              <svg class="dar-cost-image" viewBox="0 0 344 114" xmlns="http://www.w3.org/2000/svg" aria-label="Cost AD NBV calculation block">
                <text x="0" y="43">Cost :</text>
                <text x="0" y="62">AD :</text>
                <text x="0" y="81">NBV :</text>
                <text x="82" y="29">Original Cost</text>
                <text x="171" y="29">Revaluation</text>
                <text x="265" y="29">Balance</text>
                <text x="132" y="43">${fmt(costOrig)}</text>
                <text x="214" y="43">${fmt(costReval)}</text>
                <text x="288" y="43">${fmt(costBal)}</text>
                <text x="132" y="62">${fmt(adOrig)}</text>
                <text x="214" y="62">${fmt(adReval)}</text>
                <text x="288" y="62">${fmt(adBal)}</text>
                <rect class="dar-nbv-rule" x="78" y="68" width="232" height="1" fill="#000" />
                <text x="132" y="81">${fmt(nbvOrig)}</text>
                <text x="214" y="81">${fmt(nbvReval)}</text>
                <text x="288" y="81">${fmt(nbvBal)}</text>
                <rect class="dar-nbv-rule" x="78" y="88" width="232" height="1" fill="#000" />
                <rect class="dar-nbv-rule" x="78" y="93" width="232" height="1" fill="#000" />
              </svg>
            </td>
            <td class="money">${fmt(darCapital)}</td>
            <td class="money">${fmt(darLease)}</td>
            <td class="money">${fmt(darExpense)}</td>
          </tr>
          <tr class="dar-spacer-row"><td colspan="10"></td></tr>
          <tr class="dar-spacer-row"><td colspan="10"></td></tr>
          <tr class="lar-total-row">
            <td colspan="6"></td>
            <td>Totals:</td>
            <td class="money">${fmt(darCapital)}</td>
            <td class="money">${fmt(darLease)}</td>
            <td class="money">${fmt(darExpense)}</td>
          </tr>
        </tbody>
      </table><table class="lar-summary-table dar-bottom-table">
        <colgroup>
          <col class="s1" /><col class="s2" /><col class="s3" /><col class="s4" /><col class="s5" />
          <col class="s6" /><col class="s7" /><col class="s8" /><col class="s9" /><col class="s10" />
        </colgroup>
        <tbody>
          <tr class="lar-summary-head">
            <td>Status</td>
            <td colspan="2">Current Estimate<br>THB</td>
            <td colspan="3">Cash Flow Summary (THB'000)</td>
            <td colspan="4">Profit &amp; Loss Summary (THB'000)</td>
          </tr>
          <tr class="lar-summary-sub">
            <td></td>
            <td colspan="2"></td>
            <td></td>
            <td>Pay out</td>
            <td>Cum.</td>
            <td></td>
            <td colspan="2">Amount</td>
            <td>Cum.</td>
          </tr>
          ${months
            .map((month, index) => {
              const status =
                index === 1 ? 'Total Planned' : index === 4 ? 'Appropriated<br>To Date' : index === 7 ? 'Amount of<br>This Request' : index === 10 ? 'Balance' : ''
              const estimate =
                index === 1 ? totalPlanned : index === 4 ? 0 : index === 7 ? amountThisRequest : index === 10 ? Math.max(totalPlanned - amountThisRequest, 0) : null
              return `
                <tr class="lar-summary-row">
                  <td>${status}</td>
                  <td colspan="2" class="money">${estimate === null ? '' : estimate ? formatMoney(estimate) : '-'}</td>
                  <td>${month}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td>${month}</td>
                  <td colspan="2" class="money">-</td>
                  <td class="money">-</td>
                </tr>
              `
            })
            .join('')}
          <tr class="lar-sign-head"><td colspan="3">Prepared by</td><td colspan="2">Signature &amp; Date</td><td colspan="3">Checked/Approved by</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-sign-blank dar-sign-extra"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-blank"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-gap"><td colspan="10"></td></tr>
          <tr class="lar-approval-head"><td colspan="3">Local Approval</td><td colspan="2">Signature &amp; Date</td><td colspan="3">HQ Approval</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nittaya Chimthim</strong><small>Administration Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Catherine Zuo</strong><small>Chief Financial Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Sirichaya Yanyongdilok</strong><small>F&A Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Olivia Wang</strong><small>Chief Executive Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nathamon Charoenthanwa</strong><small>Financial Controller</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Kelvin Chu</strong><small>Managing Director</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
        </tbody>
      </table>
      <footer class="lar-footer dar-footer">
        <span>แบบฟอร์มนี้ใช้แทนแบบฟอร์มฉบับก่อนหน้านี้</span>
        <span>HR-AD-005-18</span>
      </footer>
    </section>
  `
}

const carReportHtml = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const year = reportYear(detail)
  const months = yearMonths(year)
  const rows = itemRows(detail, 8).slice(0, 8)
  const projectDescription = values.title || values.remark || joinedItems(detail)
  const totalPlanned = summary.totalAmount
  const amountThisRequest = summary.totalAmount
  const totalThousand = summary.totalAmount / 1000

  return `
    <section class="car-report lar-xlsx">
      <table class="lar-form-table car-form-table">
        <colgroup>
          <col class="c1" /><col class="c2" /><col class="c3" /><col class="c4" /><col class="c5" />
          <col class="c6" /><col class="c7" /><col class="c8" /><col class="c9" /><col class="c10" />
        </colgroup>
        <tbody>
          <tr class="lar-blank"><td colspan="10"></td></tr>
          <tr class="lar-title-row">
            <td class="lar-main-title" colspan="3">Capital and Lease<br>Appropriation<br>Request and Authority</td>
            <td colspan="4"></td>
            <td class="lar-logo-cell" colspan="3"><img src="${gfcsReportLogoUrl}" alt="GFCS" /></td>
          </tr>
          <tr class="lar-info-row">
            <td>Country:</td>
            <td colspan="2">${escapeHtml(values.country)}</td>
            <td>Date request:</td>
            <td colspan="2">${escapeHtml(values.requestDate)}</td>
            <td>Program log:</td>
            <td>${escapeHtml(values.docNo)}</td>
            <td class="check-cell">${checked(false)}</td>
            <td>In plan</td>
          </tr>
          <tr class="lar-info-row tall">
            <td>Company:</td>
            <td colspan="2">${escapeHtml(values.company)}</td>
            <td></td>
            <td colspan="2"></td>
            <td></td>
            <td></td>
            <td class="check-cell">${checked(false)}</td>
            <td>Out of plan</td>
          </tr>
          <tr class="lar-info-row">
            <td>Business Unit:</td>
            <td colspan="2">${escapeHtml(values.businessUnit)}</td>
            <td>Date Open:</td>
            <td colspan="2"></td>
            <td>Asset class:</td>
            <td colspan="3"></td>
          </tr>
          <tr class="lar-info-row">
            <td>Physical site:</td>
            <td colspan="2">${escapeHtml(values.department)}</td>
            <td>Date Closed:</td>
            <td colspan="2"></td>
            <td>Estimated life:</td>
            <td></td>
            <td>years</td>
            <td></td>
          </tr>
          <tr class="lar-project-title"><td colspan="10">Project Title Description</td></tr>
          <tr class="lar-project-area"><td colspan="10">${escapeHtml(projectDescription || '')}</td></tr>
          <tr class="lar-blank"><td colspan="10"></td></tr>
          <tr class="lar-expense-head car-expense-head">
            <td colspan="6">Project Description</td>
            <td>Capital<br>(Incl. VAT<br>if any)<br>THB</td>
            <td>Lease<br>(Incl. VAT<br>if any)<br>THB</td>
            <td colspan="2">Expense<br>THB<br>( Excl. VAT if any )</td>
          </tr>
          ${rows
            .map(
              (row) => `
                <tr class="lar-expense-row">
                  <td colspan="6">${escapeHtml(row.description)}</td>
                  <td class="money">${row.amount ? formatMoney(row.amount) : '-'}</td>
                  <td class="money">-</td>
                  <td colspan="2" class="money">-</td>
                </tr>
              `
            )
            .join('')}
          <tr class="lar-total-row">
            <td colspan="5"></td>
            <td>Totals:</td>
            <td class="money">${formatMoney(summary.totalAmount)}</td>
            <td class="money">-</td>
            <td colspan="2" class="money">-</td>
          </tr>
        </tbody>
      </table>

      <table class="lar-summary-table">
        <colgroup>
          <col class="s1" /><col class="s2" /><col class="s3" /><col class="s4" /><col class="s5" />
          <col class="s6" /><col class="s7" /><col class="s8" /><col class="s9" /><col class="s10" />
        </colgroup>
        <tbody>
          <tr class="lar-summary-head">
            <td>Status</td>
            <td colspan="2">Current Estimate<br>THB</td>
            <td colspan="3">Cash Flow Summary (THB'000)</td>
            <td colspan="4">Profit &amp; Loss Summary (THB'000)</td>
          </tr>
          <tr class="lar-summary-sub">
            <td></td>
            <td colspan="2"></td>
            <td></td>
            <td>Pay out</td>
            <td>Cum.</td>
            <td></td>
            <td colspan="2">Amount</td>
            <td>Cum.</td>
          </tr>
          ${months
            .map((month, index) => {
              const status =
                index === 1 ? 'Total Planned' : index === 4 ? 'Appropriated<br>To Date' : index === 7 ? 'Amount of<br>This Request' : index === 10 ? 'Balance' : ''
              const estimate =
                index === 1 ? totalPlanned : index === 4 ? 0 : index === 7 ? amountThisRequest : index === 10 ? Math.max(totalPlanned - amountThisRequest, 0) : null
              return `
                <tr class="lar-summary-row">
                  <td>${status}</td>
                  <td colspan="2" class="money">${estimate === null ? '' : estimate ? formatMoney(estimate) : '-'}</td>
                  <td>${month}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td class="money">${index === 0 ? formatMoney(totalThousand) : '-'}</td>
                  <td>${month}</td>
                  <td colspan="2" class="money">-</td>
                  <td class="money">-</td>
                </tr>
              `
            })
            .join('')}
          <tr class="lar-payment-row"><td colspan="10">Vendor Name ชื่อผู้ขาย:</td></tr>
          <tr class="lar-payment-row"><td colspan="10">${escapeHtml(values.vendorName)}</td></tr>
          <tr class="lar-sign-head"><td colspan="3">Prepared by</td><td colspan="2">Signature &amp; Date</td><td colspan="3">Checked/Approved by</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-sign-blank"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-blank"><td colspan="3"></td><td colspan="2"></td><td colspan="3"></td><td colspan="2"></td></tr>
          <tr class="lar-sign-gap"><td colspan="10"></td></tr>
          <tr class="lar-approval-head"><td colspan="3">Local Approval</td><td colspan="2">Signature &amp; Date</td><td colspan="3">HQ Approval</td><td colspan="2">Signature &amp; Date</td></tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nittaya Chimthim</strong><small>Administration Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Catherine Zuo</strong><small>Chief Financial Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Sirichaya Yanyongdilok</strong><small>F&A Manager</small></td>
            <td colspan="2"></td>
            <td colspan="3"><strong>Olivia Wang</strong><small>Chief Executive Officer</small></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Nathamon Charoenthanwa</strong><small>Financial Controller</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
          <tr class="lar-approval-row">
            <td colspan="3"><strong>Kelvin Chu</strong><small>Managing Director</small></td>
            <td colspan="2"></td>
            <td colspan="3"></td>
            <td colspan="2"></td>
          </tr>
        </tbody>
      </table>
      <footer class="lar-footer">
        <span>แบบฟอร์มนี้ใช้แทนแบบฟอร์มฉบับก่อนหน้านี้</span>
        <span>AD-PCM-012-18</span>
      </footer>
    </section>
  `
}

const pettyCashReportHtml = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const rows = itemRows(detail, 9).slice(0, 9)
  const dept = (values.department || '').toLowerCase()
  const bu = (values.businessUnit || '').toLowerCase()
  const deptBu = dept + ' ' + bu

  const knownDepts = ['admin','atm','flm','bd','cct','cdc','cit','cpc','finance','hr','isu','it','md','training','tsd','gdm','legal']
  const isOther = knownDepts.every(k => !deptBu.includes(k))

  const chk = (...keywords) => {
    const matched = keywords.length > 0 && keywords.some(k => deptBu.includes(k.toLowerCase()))
    return `<span class="pc-box">${matched ? '✓' : ''}</span>`
  }

  return `
    <section class="pc-report">
      <table class="pc-table">
        <colgroup>
          <col style="width:9.5%"/>  <col style="width:7.7%"/>  <col style="width:7.7%"/>
          <col style="width:7.7%"/>  <col style="width:7.7%"/>  <col style="width:7.7%"/>
          <col style="width:11.2%"/> <col style="width:8.4%"/>  <col style="width:7.5%"/>
          <col style="width:6.4%"/>  <col style="width:8.1%"/>  <col style="width:10.5%"/>
        </colgroup>
        <tbody>
          <tr>
            <td colspan="12" class="pc-company">Guardforce Cash Solutions Security ( Thailand ) Company Limited</td>
          </tr>
          <tr class="pc-logo-row">
            <td colspan="3"><img src="${gfcsReportLogoUrl}" alt="GFCS" class="pc-logo"/></td>
            <td colspan="9" class="pc-nb"></td>
          </tr>
          <tr>
            <td colspan="12" class="pc-title">Petty Cash Requistion Form</td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr class="pc-check-row">
            <td colspan="12">${chk('admin')} Admin &nbsp;&nbsp;&nbsp; ${chk('atm','replenishment')} ATM (ATM - Replenishment) &nbsp;&nbsp;&nbsp; ${chk('flm')} ATM ( FLM-Maintainance ) &nbsp;&nbsp;&nbsp; ${chk('bd')} BD &nbsp;&nbsp;&nbsp; ${chk('cct','cash center')} CCT (Cash Center)</td>
          </tr>
          <tr class="pc-check-row">
            <td colspan="12">${chk('cdc','cheque distribution')} CDC (Cheque Distribution Center) &nbsp;&nbsp;&nbsp; ${chk('cit')} CIT &nbsp;&nbsp;&nbsp; ${chk('cpc')} CPC &nbsp;&nbsp;&nbsp; ${chk('finance')} Finance &nbsp;&nbsp;&nbsp; ${chk('hr')} HR &nbsp;&nbsp;&nbsp; ${chk('isu')} ISU</td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr class="pc-check-row">
            <td colspan="12">${chk('it','information technology')} IT &nbsp;&nbsp; ${chk('md','managing director')} MD &nbsp;&nbsp; ${chk('training')} Training &nbsp;&nbsp; ${chk('tsd','gdm')} TSD/GDM &emsp;&emsp;&emsp;&emsp; ${chk('legal')} Legal &emsp;&emsp;&emsp;&emsp; ${isOther ? '<span class="pc-box">✓</span>' : '<span class="pc-box"></span>'} Other</td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr>
            <td colspan="8" class="pc-nb"></td>
            <td class="pc-lbl">Date</td>
            <td colspan="3">${escapeHtml(values.requestDate)}</td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr>
            <td class="pc-lbl">Name :</td>
            <td colspan="5">${escapeHtml(values.requester)}</td>
            <td class="pc-nb"></td>
            <td colspan="2" class="pc-lbl">Employee No</td>
            <td colspan="3">${escapeHtml(values.employeeNo)}</td>
          </tr>
          <tr>
            <td class="pc-lbl">Department :</td>
            <td colspan="3">${escapeHtml(values.department)}</td>
            <td colspan="3" class="pc-nb"></td>
            <td colspan="2" class="pc-lbl">Cost Centre</td>
            <td colspan="3"></td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr>
            <td class="pc-lbl">Payment to:</td>
            <td colspan="11">${escapeHtml(values.bank)}</td>
          </tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr class="pc-tiny"><td colspan="12"></td></tr>
          <tr class="pc-head">
            <td class="pc-th">Item No.</td>
            <td colspan="8" class="pc-th">Descriptions</td>
            <td colspan="2" class="pc-th">Account Code</td>
            <td class="pc-th pc-amount">Amount</td>
          </tr>
          ${rows
            .map(
              (row) => `
              <tr class="pc-item-row">
                <td class="pc-center">${row.no || ''}</td>
                <td colspan="8">${escapeHtml(row.description)}</td>
                <td colspan="2"></td>
                <td class="pc-amount">${row.amount ? formatMoney(row.amount) : ''}</td>
              </tr>`
            )
            .join('')}
          <tr class="pc-total-row">
            <td colspan="8"></td>
            <td colspan="3" class="pc-lbl">Total amount (THB)</td>
            <td class="pc-amount">${formatMoney(summary.totalAmount)}</td>
          </tr>
          <tr class="pc-total-row">
            <td colspan="8"></td>
            <td colspan="3" class="pc-lbl">Net amount (THB)</td>
            <td class="pc-amount">${formatMoney(summary.totalAmount)}</td>
          </tr>
          <tr>
            <td class="pc-lbl">Remark :</td>
            <td colspan="9">${escapeHtml(values.remark)}</td>
            <td colspan="2"></td>
          </tr>
          <tr class="pc-remark-extra"><td colspan="12"></td></tr>
          <tr class="pc-sig-gap"><td colspan="12"></td></tr>
          <tr class="pc-sig-gap"><td colspan="12"></td></tr>
          <tr class="pc-sig-head">
            <td colspan="4">Requested by / Date</td>
            <td colspan="4">Received by / Date</td>
            <td colspan="4">Authorized by / Date</td>
          </tr>
          <tr class="pc-sig-row"><td colspan="4"></td><td colspan="4"></td><td colspan="4"></td></tr>
          <tr class="pc-sig-row"><td colspan="4"></td><td colspan="4"></td><td colspan="4"></td></tr>
          <tr class="pc-finance-head"><td colspan="12">For Finance Dept. / MD Only</td></tr>
          <tr class="pc-sig-gap"><td colspan="12"></td></tr>
          <tr class="pc-sig-head">
            <td colspan="4">Reviewed by / Date</td>
            <td colspan="4">F&amp;A Manager or Financial Controller</td>
            <td colspan="4">Managing Director / Date</td>
          </tr>
          <tr class="pc-sig-row"><td colspan="4"></td><td colspan="4"></td><td colspan="4"></td></tr>
          <tr class="pc-sig-row"><td colspan="4"></td><td colspan="4"></td><td colspan="4"></td></tr>
        </tbody>
      </table>
    </section>
  `
}

// Hand-built to match form_doc/Form_Petty Cash Settlement.xlsx (the master
// paper form) - the 20 fixed expense categories come from
// dbo.PettyCashSettlementCategories (fetched via useApprovalReport, sorted by
// SortOrder) rather than being hardcoded here, so Finance can add/relabel a
// category without a frontend redeploy. Only categories that were actually
// used, plus any genuinely custom (no-category) line items, get an amount
// row - no blank placeholder rows are ever rendered.
const pettyCashSettlementReportHtml = (detail) => {
  const values = commonValues(detail)
  const items = detail?.pettyCashSettlementItems?.items || []
  const categories = [...(detail?.pettyCashSettlementItems?.categories || [])].sort(
    (a, b) => Number(a.SortOrder) - Number(b.SortOrder)
  )

  const amountsOf = (rowItems) =>
    rowItems.reduce(
      (acc, item) => {
        acc.before += Number(item.AmountBeforeVat) || 0
        acc.vat += Number(item.VatAmount) || 0
        acc.wht += Number(item.WhtAmount) || 0
        acc.net += Number(item.NetAmount) || 0
        return acc
      },
      { before: 0, vat: 0, wht: 0, net: 0 }
    )

  const amountCell = (value) => `<td class="pcs-amount">${value ? formatMoney(value) : '-'}</td>`

  // "Other (please specify)" (the last category, SortOrder 20) is the slot for
  // any expense that doesn't fit the fixed categories above it - a
  // custom-labeled item goes INTO that row (replacing its placeholder text),
  // not as an extra row tacked on after it. A no-category item with no
  // matching "Other" category (data issue) still falls back to that same
  // bucket by CategoryId alone.
  const lastCategory = categories[categories.length - 1] || null
  const fixedCategories = lastCategory ? categories.slice(0, -1) : categories
  const otherItems = items.filter(
    (item) => !item.CategoryId || (lastCategory && Number(item.CategoryId) === Number(lastCategory.Id))
  )

  const categoryRowsHtml = fixedCategories
    .map((cat) => {
      const catItems = items.filter((item) => Number(item.CategoryId) === Number(cat.Id))
      const amounts = amountsOf(catItems)
      return `
        <tr class="pcs-item-row">
          <td class="pcs-center">${escapeHtml(cat.SortOrder)}</td>
          <td>${escapeHtml(cat.CategoryLabelTh)}</td>
          <td>${escapeHtml(cat.CategoryLabelEn)}</td>
          <td class="pcs-center">${escapeHtml(cat.ACCode || '')}</td>
          ${amountCell(amounts.before)}${amountCell(amounts.vat)}${amountCell(amounts.wht)}${amountCell(amounts.net)}
        </tr>`
    })
    .join('')

  // The first "Other" item (if any) takes over row 20's own label/A-C code;
  // its amounts fill row 20 too. Any further "Other" items (more than one
  // custom expense on the same document) spill into their own rows right
  // after it, same as row 20, just without a category number.
  const otherRowHtml = lastCategory
    ? (() => {
        const [firstOther, ...restOther] = otherItems
        const label = firstOther?.CategoryLabelTh || lastCategory.CategoryLabelTh
        const labelEn = firstOther ? '' : lastCategory.CategoryLabelEn
        const acCode = firstOther?.ACCode || lastCategory.ACCode || ''
        const amounts = amountsOf(firstOther ? [firstOther] : [])
        const firstRow = `
          <tr class="pcs-item-row">
            <td class="pcs-center">${escapeHtml(lastCategory.SortOrder)}</td>
            <td>${escapeHtml(label)}</td>
            <td>${escapeHtml(labelEn)}</td>
            <td class="pcs-center">${escapeHtml(acCode)}</td>
            ${amountCell(amounts.before)}${amountCell(amounts.vat)}${amountCell(amounts.wht)}${amountCell(amounts.net)}
          </tr>`
        const extraRows = restOther
          .map(
            (item) => `
          <tr class="pcs-item-row">
            <td class="pcs-center">-</td>
            <td colspan="2">${escapeHtml(item.CategoryLabelTh || '')}</td>
            <td class="pcs-center">${escapeHtml(item.ACCode || '')}</td>
            ${amountCell(item.AmountBeforeVat)}${amountCell(item.VatAmount)}${amountCell(item.WhtAmount)}${amountCell(item.NetAmount)}
          </tr>`
          )
          .join('')
        return firstRow + extraRows
      })()
    : ''

  const totals = amountsOf(items)

  return `
    <section class="pcs-report">
      <table class="pcs-table">
        <colgroup>
          <col style="width:4%"/><col style="width:19%"/><col style="width:19%"/><col style="width:11%"/>
          <col style="width:11.75%"/><col style="width:11.75%"/><col style="width:11.75%"/><col style="width:11.75%"/>
        </colgroup>
        <tbody>
          <tr>
            <td rowspan="3" colspan="2" class="pcs-logo-cell"><img src="${gfcsReportLogoUrl}" alt="GFCS" class="pcs-logo"/></td>
            <td colspan="6" class="pcs-company">Guardforce Cash Solutions Security (Thailand) Company Limited</td>
          </tr>
          <tr><td colspan="6" class="pcs-title">Summary Petty Cash</td></tr>
          <tr><td colspan="6" class="pcs-subtitle">รายงานเบิกเงินสดย่อย</td></tr>
          <tr class="pcs-tiny"><td colspan="8"></td></tr>
          <tr>
            <td colspan="5" class="pcs-nb"></td>
            <td colspan="3" class="pcs-headerbox">PC No.&nbsp; ${escapeHtml(values.docNo)}</td>
          </tr>
          <tr>
            <td colspan="5" class="pcs-period">For the period of &nbsp;${escapeHtml(values.requestDate)}</td>
            <td colspan="3" class="pcs-headerbox">Department :&nbsp; ${escapeHtml(values.department)}</td>
          </tr>
          <tr>
            <td colspan="5" class="pcs-nb"></td>
            <td colspan="3" class="pcs-headerbox">Branch :&nbsp; ${escapeHtml(values.branch)}</td>
          </tr>
          <tr class="pcs-tiny"><td colspan="8"></td></tr>
          <tr class="pcs-head">
            <td class="pcs-th pcs-th-orange" rowspan="2">No.</td>
            <td class="pcs-th pcs-th-orange" rowspan="2">รายละเอียด</td>
            <td class="pcs-th pcs-th-orange" rowspan="2">Description</td>
            <td class="pcs-th pcs-th-orange" rowspan="2">A/C Code</td>
            <td class="pcs-th pcs-th-blue" colspan="4">Paid</td>
          </tr>
          <tr class="pcs-head">
            <td class="pcs-th pcs-th-pink">ค่าใช้จ่ายก่อนVAT</td>
            <td class="pcs-th pcs-th-pink">Vat 7%</td>
            <td class="pcs-th pcs-th-pink">หัก (WHT) 3%,5%</td>
            <td class="pcs-th pcs-th-pink">จ่ายสุทธิ</td>
          </tr>
          ${categoryRowsHtml}
          ${otherRowHtml}
          <tr class="pcs-remark"><td colspan="8">การหัก WHT /// และส่งบัญชี ก่อนส่งมาบันทึกบัญชีค่ะ</td></tr>
          <tr class="pcs-remark"><td colspan="8">*****Remark ค่าเช่า หัก Witholding Tax = 5%</td></tr>
          <tr class="pcs-remark"><td colspan="8">*****Remark ค่าบริการ หัก Witholding Tax = 3% _จากยอดก่อน VAT</td></tr>
          <tr class="pcs-total-row">
            <td colspan="4" class="pcs-total-lbl">รวม / Total</td>
            ${amountCell(totals.before)}${amountCell(totals.vat)}${amountCell(totals.wht)}${amountCell(totals.net)}
          </tr>
          <tr>
            <td colspan="8" class="pcs-bank">
              <div class="pcs-bank-row">
                <span class="pcs-bank-lbl">ชื่อบัญชี</span><span class="pcs-bank-fill"></span>
                <span class="pcs-bank-lbl">เลขที่บัญชี</span><span class="pcs-bank-fill"></span>
                <span class="pcs-bank-lbl">ธนาคารกรุงเทพ สาขา</span><span class="pcs-bank-fill"></span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  `
}

const nonCapReportHtml = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const itemsText = joinedItems(detail) || values.title
  return `
    <section class="noncap-report">
      <header class="noncap-head">
        <div class="noncap-heading">
          <h1>Request for Expenditure and/or Purchase Authorization</h1>
          <div class="noncap-kind"><span class="checkbox"></span><strong>Non Capital Items</strong></div>
        </div>
        <div class="noncap-logo-block">
          <div class="noncap-logo">Guardforce</div>
          <div class="doc-box">
            <div><span>Doc. No.</span><b>${escapeHtml(values.docNo)}</b></div>
            <div><span>PO No.</span><b></b></div>
          </div>
        </div>
      </header>

      <div class="noncap-line two">
        <div>Requested Date วันที่ขอซื้อ: <u>${escapeHtml(values.requestDate)}</u></div>
        <div>Needed Date วันที่ต้องการ: <u></u></div>
      </div>

      <div class="noncap-line">
        <div>1. Department แผนก: <span class="checks">□ CIT&nbsp;&nbsp;□ ATM&nbsp;&nbsp;□ CPC&nbsp;&nbsp;□ HR&nbsp;&nbsp;□ Admin&nbsp;&nbsp;□ TDS&nbsp;&nbsp;□ Legal&nbsp;&nbsp;□ IT&nbsp;&nbsp;□ Finance&nbsp;&nbsp;□ Payroll&nbsp;&nbsp;□ Operations&nbsp;&nbsp;□ Security&nbsp;&nbsp;□ Other (Pls specify)</span></div>
      </div>

      <div class="noncap-line two">
        <div>Branch Name สาขา: <u>${escapeHtml(values.department)}</u></div>
        <div>Assignment No. รหัสหน่วยงาน: <u>${escapeHtml(values.businessUnit)}</u></div>
      </div>

      <div class="noncap-line two">
        <div>Client Name ชื่อลูกค้า: <u></u></div>
        <div>Included in JCS. รวมอยู่ใน JCS: □ Yes มี&nbsp;□ No ไม่มี</div>
      </div>

      <div class="noncap-section item-section">
        <div class="section-label">2. Item(s) and reason of request รายการและเหตุผลของการขอซื้อ:</div>
        <div class="ruled-area">${escapeHtml(itemsText)}</div>
      </div>

      <div class="noncap-line">3. Supporting documentation เอกสารแนบ : □ JCS&nbsp;&nbsp;□ Other (Pls specify) <u>${escapeHtml(values.remark)}</u></div>
      <div class="noncap-line">4. Document from Purchasing dept. เอกสารแนบที่ได้รับจากแผนกจัดซื้อ :</div>
      <div class="noncap-line indent">□ Price comparison&nbsp;&nbsp;&nbsp;□ Quotation&nbsp;&nbsp;&nbsp;□ Specification Sheet&nbsp;&nbsp;&nbsp;□ Other (Pls specify)</div>

      <div class="noncap-line amount-line">
        <span>5. Total amount ราคารวม:</span>
        <strong>${formatMoney(summary.totalAmount)}</strong>
        <span>Baht. (Including VAT รวมภาษีมูลค่าเพิ่ม)</span>
      </div>

      <div class="noncap-line signature-line">
        <div>6. Requested by : <u>${escapeHtml(values.requester)}</u></div>
        <div>Signature : <u></u></div>
        <div>Date : <u>${escapeHtml(values.requestDate)}</u></div>
      </div>

      <div class="noncap-line two">
        <div>Date of Cheque : 30 days after delivery</div>
        <div>Checked by Related Department : <u></u></div>
      </div>

      <div class="noncap-line">Methods of Payment วิธีการจ่ายเงินชำระ :</div>
      <div class="noncap-line payment-line">
        <div>□ By Cash เงินสด</div>
        <div>□ Legal</div>
        <div>□ Payroll</div>
        <div>□ Other<u></u></div>
      </div>
      <div class="noncap-line">Vendor Name ชื่อผู้ขาย : <u>${escapeHtml(values.vendorName)}</u></div>

      <table class="noncap-sign-table">
        <tbody>
          <tr>
            <th>Prepared by :</th>
            <th>Signature &amp; Date</th>
            <th>Checked/Approved by</th>
            <th>Signature &amp; Date</th>
          </tr>
          <tr><td></td><td></td><td></td><td></td></tr>
          <tr>
            <th>Local Approval</th>
            <th>Signature &amp; Date</th>
            <th>HQ Approval</th>
            <th>Signature &amp; Date</th>
          </tr>
          <tr><td><b>Nittaga Chimthim</b><br><small>Administration Manager</small></td><td></td><td><b>Catherine Zuo</b><br><small>Chief Financial Officer</small></td><td></td></tr>
          <tr><td><b>Sirichaya Yangongdidol</b><br><small>F&A Manager</small></td><td></td><td><b>Olivia Vang</b><br><small>Chief Executive Officer</small></td><td></td></tr>
          <tr><td><b>Nathamon Charoenthanwa</b><br><small>Financial Controller</small></td><td></td><td></td><td></td></tr>
          <tr><td><b>Kelvin Chu</b><br><small>Managing Director</small></td><td></td><td></td><td></td></tr>
        </tbody>
      </table>
    </section>
  `
}

const nonCapReportHtmlV2 = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const itemsText = joinedItems(detail) || values.title
  return `
    <section class="noncap-report noncap-v2">
      <div class="noncap-form">
        <header class="noncap-head">
          <div class="noncap-heading">
            <h1>Request for Expenditure and/or Purchase Authorization</h1>
            <div class="noncap-kind"><span class="checkbox"></span><strong>Non Capital Items</strong></div>
          </div>
          <div class="noncap-logo-block">
            <div class="noncap-logo">Guardforce</div>
            <div class="doc-box">
              <div><span>Doc. No.</span><b>${escapeHtml(values.docNo)}</b></div>
              <div><span>PO No.</span><b></b></div>
            </div>
          </div>
        </header>

        <div class="noncap-line two">
          <div>Requested Date วันที่ขอซื้อ: <u>${escapeHtml(values.requestDate)}</u></div>
          <div>Needed Date วันที่ต้องการ: <u></u></div>
        </div>
        <div class="noncap-line">1. Department แผนก: <span class="checks">□ CIT&nbsp;&nbsp;□ ATM&nbsp;&nbsp;□ CPC&nbsp;&nbsp;□ HR&nbsp;&nbsp;□ Admin&nbsp;&nbsp;□ TDS&nbsp;&nbsp;□ Legal&nbsp;&nbsp;□ IT&nbsp;&nbsp;□ Finance&nbsp;&nbsp;□ Payroll&nbsp;&nbsp;□ Operations&nbsp;&nbsp;□ Security&nbsp;&nbsp;□ Other (Pls specify)</span></div>
        <div class="noncap-line two">
          <div>Branch Name สาขา: <u>${escapeHtml(values.department)}</u></div>
          <div>Assignment No. รหัสหน่วยงาน: <u>${escapeHtml(values.businessUnit)}</u></div>
        </div>
        <div class="noncap-line two">
          <div>Client Name ชื่อลูกค้า: <u></u></div>
          <div>Included in JCS. รวมอยู่ใน JCS: □ Yes มี&nbsp;□ No ไม่มี</div>
        </div>

        <div class="noncap-section item-section">
          <div class="section-label">2. Item(s) and reason of request รายการและเหตุผลของการขอซื้อ:</div>
          <div class="ruled-area">${escapeHtml(itemsText)}</div>
        </div>

        <div class="noncap-line">3. Supporting documentation เอกสารแนบ : □ JCS&nbsp;&nbsp;□ Other (Pls specify) <u>${escapeHtml(values.remark)}</u></div>
        <div class="noncap-line">4. Document from Purchasing dept. เอกสารแนบที่ได้รับจากแผนกจัดซื้อ :</div>
        <div class="noncap-line indent">□ Price comparison&nbsp;&nbsp;&nbsp;□ Quotation&nbsp;&nbsp;&nbsp;□ Specification Sheet&nbsp;&nbsp;&nbsp;□ Other (Pls specify)</div>

        <div class="noncap-line amount-line">
          <span>5. Total amount ราคารวม:</span>
          <strong>${formatMoney(summary.totalAmount)}</strong>
          <span>Baht. (Including VAT รวมภาษีมูลค่าเพิ่ม)</span>
        </div>

        <div class="noncap-line signature-line">
          <div>6. Requested by : <u>${escapeHtml(values.requester)}</u></div>
          <div>Signature : <u></u></div>
          <div>Date : <u>${escapeHtml(values.requestDate)}</u></div>
        </div>

        <div class="noncap-line two">
          <div>Date of Cheque : 30 days after delivery</div>
          <div>Checked by Related Department : <u></u></div>
        </div>
        <div class="noncap-line payment-title">Methods of Payment วิธีการจ่ายเงินชำระ :</div>
        <div class="noncap-line payment-grid">
          <div>□ By Cash เงินสด</div>
          <div>□ Legal</div>
          <div>□ Payroll</div>
          <div>□ Other<u></u></div>
        </div>
        <div class="noncap-line">Vendor Name ชื่อผู้ขาย : <u>${escapeHtml(values.vendorName)}</u></div>

        <table class="noncap-sign-table">
          <tbody>
            <tr><th>Prepared by :</th><th>Signature &amp; Date</th><th>Checked/Approved by</th><th>Signature &amp; Date</th></tr>
            <tr><td></td><td></td><td></td><td></td></tr>
            <tr><th>Local Approval</th><th>Signature &amp; Date</th><th>HQ Approval</th><th>Signature &amp; Date</th></tr>
            <tr><td><b>Nittaga Chimthim</b><br><small>Administration Manager</small></td><td></td><td><b>Catherine Zuo</b><br><small>Chief Financial Officer</small></td><td></td></tr>
            <tr><td><b>Sirichaya Yangongdidol</b><br><small>F&A Manager</small></td><td></td><td><b>Olivia Vang</b><br><small>Chief Executive Officer</small></td><td></td></tr>
            <tr><td><b>Nathamon Charoenthanwa</b><br><small>Financial Controller</small></td><td></td><td></td><td></td></tr>
            <tr><td><b>Kelvin Chu</b><br><small>Managing Director</small></td><td></td><td></td><td></td></tr>
          </tbody>
        </table>
      </div>
      <footer class="noncap-footer">
        <span>แบบฟอร์มนี้ใช้แทนเอกสารประกอบการขอซื้อเท่านั้น</span>
        <span>AD-PCM-010-17</span>
      </footer>
    </section>
  `
}

const checked = (isChecked = true) => `<span class="box ${isChecked ? 'checked' : ''}">${isChecked ? '✓' : ''}</span>`

const advanceReportHtml = (detail) => {
  const values = commonValues(detail)
  const advMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const needDate = advMeta.needDate || ''
  const dueDate = addDays(values.requestDate, 15)
  const items = detail.Items || []
  const subTotal = items.reduce((sum, item) => sum + getItemAmount(item), 0)
  const summary = getDetailVatSummary(detail, items)
  const steps = detail.Steps || []

  // 13 item rows (rows 19–31 in Excel template). No Withholding Tax column —
  // VAT is opt-in per line via item.TaxType ('VAT' | 'NONE').
  const itemRowsHtml = Array.from({ length: 13 }, (_, i) => {
    const item = items[i]
    const amt = item ? getItemAmount(item) : null
    const isVat = item && (item.taxType ?? item.TaxType) === 'VAT'
    const vatAmt = isVat ? roundMoney((amt * summary.vatRate) / 100) : null
    return `<tr class="adv-item-row">
      <td class="adv-c">${item ? i + 1 : ''}</td>
      <td class="adv-desc">${item ? escapeHtml(item.ItemDescription || '') : ''}</td>
      <td class="adv-m">${amt !== null ? formatMoney(amt) : ''}</td>
      <td class="adv-m">${vatAmt !== null ? formatMoney(vatAmt) : (item ? '-' : '')}</td>
      <td class="adv-m">${amt !== null ? formatMoney(amt + (vatAmt || 0)) : ''}</td>
    </tr>`
  }).join('')

  const stepsHtml = steps.length
    ? steps.map((step) => `<tr class="adv-sign-row">
        <td>${escapeHtml(step.StepName || step.ApproverRole || '')}</td>
        <td>${escapeHtml(step.ApproverName || step.ApproverFullName || '')}</td>
        <td>${signatureImgTag(step.SignatureFile)}</td>
        <td>${step.SignedAt ? escapeHtml(formatDateForUI(step.SignedAt)) : ''}</td>
      </tr>`).join('')
    : `<tr class="adv-sign-row"><td>Requested &amp; Acknowledged by</td><td>${escapeHtml(values.requester)}</td><td></td><td></td></tr>
       <tr class="adv-sign-row"><td>Verified and Review By</td><td></td><td></td><td></td></tr>
       <tr class="adv-sign-row"><td>Approved by Director / MD</td><td></td><td></td><td></td></tr>
       <tr class="adv-sign-row"><td>Reviewed By F&A Manager</td><td></td><td></td><td></td></tr>
       <tr class="adv-sign-row"><td>Approved by CM/FD</td><td></td><td></td><td></td></tr>`

  return `
    <section class="adv-report">
      <table class="adv-t">
        <colgroup>
          <col style="width:13%">
          <col style="width:57%">
          <col style="width:17%">
          <col style="width:13%">
        </colgroup>
        <tbody>

          <!-- ── Header row 1: Logo | Company name | Form No ── -->
          <tr style="height:10mm">
            <td rowspan="2" class="adv-logo-cell"><img class="adv-logo" src="${gfcsReportLogoUrl}" alt="GFCS" /></td>
            <td class="adv-co-name">Guardforce Cash Solutions Security (Thailand) Company Limited</td>
            <td colspan="2" rowspan="2" class="adv-formno-cell">Form&nbsp;No.003-2017</td>
          </tr>
          <!-- ── Header row 2: | Form title | ── -->
          <tr style="height:8mm">
            <td class="adv-frm-title">ADVANCED&nbsp;&nbsp;REQUISITION&nbsp;&nbsp;FORM</td>
          </tr>

          <!-- ── Adv.No. / Logbook rows ── -->
          <tr style="height:9mm">
            <td colspan="2" class="adv-noborder"></td>
            <td class="adv-rlbl adv-advno-bg">Adv. No.</td>
            <td class="adv-rval adv-advno-bg">${escapeHtml(values.docNo)}</td>
          </tr>
          <tr style="height:7mm">
            <td colspan="2" class="adv-noborder"></td>
            <td class="adv-rlbl">Logbook No.</td>
            <td class="adv-rval adv-dotted"></td>
          </tr>

          <!-- ── Staff Name / Request Date ── -->
          <tr style="height:10mm">
            <td class="adv-llbl">Staff Name :</td>
            <td class="adv-lval">${escapeHtml(values.requester)}</td>
            <td class="adv-rlbl">Request Date:</td>
            <td class="adv-rval adv-dotted">${escapeHtml(values.requestDate)}</td>
          </tr>

          <!-- ── Position / Need Date ── -->
          <tr style="height:10mm">
            <td class="adv-llbl">Position :</td>
            <td class="adv-lval"></td>
            <td class="adv-rlbl">Need Date :</td>
            <td class="adv-rval adv-dotted">${escapeHtml(needDate)}</td>
          </tr>

          <!-- ── Employee code / Advance amount ── -->
          <tr style="height:10mm">
            <td class="adv-llbl">Employee code</td>
            <td class="adv-lval">${escapeHtml(values.employeeNo)}</td>
            <td class="adv-rlbl adv-amt-lbl">Advance amount</td>
            <td class="adv-rval adv-amt-val">${formatMoney(subTotal)}</td>
          </tr>

          <!-- ── Division / Due Date ── -->
          <tr style="height:10mm">
            <td class="adv-llbl">Division</td>
            <td class="adv-lval">${escapeHtml(values.businessUnit)}</td>
            <td class="adv-rlbl">Due Date Clear 15Day</td>
            <td class="adv-rval adv-dotted">${escapeHtml(dueDate)}</td>
          </tr>

          <!-- ── Advance Purpose ── -->
          <tr style="height:10mm">
            <td class="adv-llbl">Advance Purpose</td>
            <td colspan="3" class="adv-purpose-val">${escapeHtml(values.title || values.remark)}</td>
          </tr>

          <!-- ── Spacer ── -->
          <tr style="height:2mm"><td colspan="4" class="adv-noborder"></td></tr>

        </tbody>
      </table>

      <!-- ── Items Table ── -->
      <table class="adv-items-t">
        <colgroup>
          <col style="width:5%">
          <col style="width:52%">
          <col style="width:14%">
          <col style="width:14%">
          <col style="width:15%">
        </colgroup>
        <thead>
          <tr class="adv-ih">
            <th class="adv-c">Item</th>
            <th class="adv-c adv-est-lbl">Estimate expense</th>
            <th class="adv-c adv-est-lbl">AMOUNT<br>(ก่อนVAT)</th>
            <th class="adv-c adv-est-lbl">VAT</th>
            <th class="adv-c adv-est-lbl">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
        <tfoot>
          <tr class="adv-sum">
            <td></td>
            <td class="adv-r adv-b">Sum</td>
            <td class="adv-m adv-b">${formatMoney(summary.subTotalAmount)}</td>
            <td class="adv-m adv-b">${summary.vatAmount ? formatMoney(summary.vatAmount) : '-'}</td>
            <td class="adv-m adv-b">${formatMoney(summary.totalAmount)}</td>
          </tr>
        </tfoot>
      </table>

      <!-- ── Payment (same 5-col as items) ── -->
      <table class="adv-pay-t">
        <colgroup>
          <col style="width:5%">
          <col style="width:52%">
          <col style="width:14%">
          <col style="width:14%">
          <col style="width:15%">
        </colgroup>
        <tbody>
          <tr style="height:7mm">
            <td colspan="3" class="adv-bank-cell">Vendor Name : ${escapeHtml(values.vendorName)}</td>
            <td class="adv-pay-lbl">TOTAL Net Paid</td>
            <td class="adv-pay-val adv-r">${formatMoney(summary.totalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Approval section 1 ── -->
      <table class="adv-sign-t" style="margin-top:1mm">
        <colgroup>
          <col style="width:43%"><col style="width:36%"><col style="width:21%">
        </colgroup>
        <thead>
          <tr class="adv-sh"><th>ACTION</th><th>NAME</th><th class="adv-c">Signature</th></tr>
        </thead>
        <tbody>
          <tr class="adv-sign-row adv-sr-y">
            <td>Requested &amp; Acknowlage &amp; Responsible Received by Vender By :</td>
            <td>${escapeHtml(steps[0]?.ApproverName || steps[0]?.ApproverFullName || '')}</td>
            <td></td>
          </tr>
          <tr class="adv-sign-row">
            <td>Verified and Review By:</td>
            <td>${escapeHtml(steps[1]?.ApproverName || steps[1]?.ApproverFullName || '')}</td>
            <td></td>
          </tr>
          <tr class="adv-sign-empty"><td colspan="3"></td></tr>
          <tr class="adv-sign-row adv-sr-a">
            <td>Approved by Director / MD</td>
            <td>${escapeHtml(steps[2]?.ApproverName || steps[2]?.ApproverFullName || '')}</td>
            <td></td>
          </tr>
        </tbody>
      </table>

      <!-- ── Approval section 2 ── -->
      <table class="adv-sign-t" style="margin-top:1mm">
        <colgroup>
          <col style="width:43%"><col style="width:36%"><col style="width:21%">
        </colgroup>
        <thead>
          <tr class="adv-sh"><th>ACTION</th><th>NAME</th><th class="adv-c">Signature</th></tr>
        </thead>
        <tbody>
          <tr class="adv-sign-row">
            <td>Reviewed By F&A Manager</td>
            <td>${escapeHtml(steps[3]?.ApproverName || steps[3]?.ApproverFullName || '')}</td>
            <td></td>
          </tr>
          <tr class="adv-sign-row">
            <td>Approved by CM/FD :</td>
            <td>${escapeHtml(steps[4]?.ApproverName || steps[4]?.ApproverFullName || '')}</td>
            <td></td>
          </tr>
        </tbody>
      </table>

      <div class="adv-doc-footer"><strong>Received Document Account :Date/By:</strong></div>
    </section>
  `
}

const nonCapReportHtmlV3 = (detail) => {
  const values = commonValues(detail)
  const summary = getDetailVatSummary(detail, detail.Items || [])
  const itemsText = joinedItems(detail) || values.title
  const requestedBy = values.requester || ''
  const requestDate = values.requestDate || ''
  return `
    <section class="noncap-report noncap-v3">
      <div class="noncap-form">
        <header class="v3-head">
          <div class="v3-title-block">
            <h1>Request for Expenditure and/or Purchase Authorization</h1>
            <div class="v3-doc-type">${checked(true)}<strong>Non Capital Items</strong></div>
          </div>
          <div class="v3-doc-block">
            <img class="v3-logo" src="${gfcsReportLogoUrl}" alt="GFCS" />
            <div class="v3-doc-box">
              <div><span>Doc No.</span><b>${escapeHtml(values.docNo)}</b></div>
              <div><span>PO No.</span><b></b></div>
            </div>
          </div>
        </header>

        <div class="v3-line v3-two">
          <div>Requested Date วันที่ขอซื้อ: <u>${escapeHtml(requestDate)}</u></div>
          <div>Needed Date วันที่ต้องการ : <u></u></div>
        </div>

        <div class="v3-line">1. Department แผนก:
          ${checked(false)} CIT&nbsp;&nbsp;${checked(false)} ATM&nbsp;&nbsp;${checked(false)} CPC&nbsp;&nbsp;${checked(false)} HR&nbsp;&nbsp;${checked(false)} Admin&nbsp;&nbsp;${checked(false)} TDS&nbsp;&nbsp;${checked(false)} Legal&nbsp;&nbsp;${checked(true)} IT&nbsp;&nbsp;${checked(false)} Finance&nbsp;&nbsp;${checked(false)} Payroll
        </div>
        <div class="v3-line v3-other">${checked(false)} Operations&nbsp;&nbsp;${checked(false)} Security&nbsp;&nbsp;${checked(false)} Other (Pls specify)<u></u></div>

        <div class="v3-line v3-two">
          <div>Branch Name สาขา : <u>${escapeHtml(values.department || 'สำนักงานใหญ่')}</u></div>
          <div>Assignment No. รหัสหน่วยงาน : <u>${escapeHtml(values.businessUnit)}</u></div>
        </div>
        <div class="v3-line v3-two">
          <div>Client Name ชื่อลูกค้า : <u></u></div>
          <div>Included in JCS. รวมอยู่ใน JCS : ${checked(false)} Yes มี&nbsp;${checked(false)} No ไม่มี</div>
        </div>

        <div class="v3-section">
          <div class="v3-section-label">2. Item(s) and reason of request รายการและเหตุผลของการขอซื้อ :</div>
          <div class="v3-ruled">${escapeHtml(itemsText)}</div>
        </div>

        <div class="v3-line v3-amount">
          <span>3. Total amount ราคารวม :</span>
          <strong>${formatMoney(summary.totalAmount)}</strong>
          <span>Baht. (Including VAT รวมภาษีมูลค่าเพิ่ม)</span>
        </div>
        <div class="v3-line v3-sign">
          <div>4. Requested by : <u>${escapeHtml(requestedBy)}</u></div>
          <div>Signature : <u>${signatureImgTag(detail.RequesterSignatureFile)}</u></div>
          <div>Date : <u>${escapeHtml(requestDate)}</u></div>
        </div>

        <div class="v3-payment">
          <div class="v3-pay-left">
            <div>Date of Cheque : 30 days after delivery</div>
            <div>Methods of Payment วิธีการจ่ายเงินชำระ :</div>
            <div>${checked(false)} By Cash เงินสด</div>
            <div>${checked(false)} By Crossed Cheque in favour of เช็คขีดคร่อมสั่งจ่าย :</div>
          </div>
          <div class="v3-pay-right">
            <div>Checked by Related Department : <u></u></div>
            <div>ตรวจสอบโดยแผนกที่เกี่ยวข้อง</div>
            <div>${checked(false)} Legal&nbsp;&nbsp;&nbsp;&nbsp;${checked(false)} Payroll&nbsp;&nbsp;&nbsp;&nbsp;${checked(false)} Other<u></u></div>
          </div>
        </div>
        <div class="v3-line">Vendor Name ชื่อผู้ขาย : <u>${escapeHtml(values.vendorName)}</u></div>

        <table class="v3-sign-table">
          <tbody>
            <tr><th>Prepared by :</th><th>Signature &amp; Date</th><th>Checked/Approved by</th><th>Signature &amp; Date</th></tr>
            <tr>
              <td><b>${escapeHtml(requestedBy)}</b><br><small>IT Technical Support</small></td>
              <td class="center">${signatureImgTag(detail.RequesterSignatureFile)}${escapeHtml(requestDate)}</td>
              <td><b>Akkarat Chaysatang</b><br><small>IT Manager</small></td>
              <td></td>
            </tr>
            <tr><th>Local Approval</th><th>Signature &amp; Date</th><th>HQ Approval</th><th>Signature &amp; Date</th></tr>
            <tr><td><b>Nittaga Chimthim</b><br><small>Administration Manager</small></td><td></td><td><b>Catherine Zuo</b><br><small>Chief Financial Officer</small></td><td></td></tr>
            <tr><td><b>Sirichaya Yangongdidol</b><br><small>F&A Manager</small></td><td></td><td><b>Olivia Vang</b><br><small>Chief Executive Officer</small></td><td></td></tr>
            <tr><td><b>Nathamon Charoenthanwa</b><br><small>Financial Controller</small></td><td></td><td></td><td></td></tr>
            <tr><td><b>Kelvin Chu</b><br><small>Managing Director</small></td><td></td><td></td><td></td></tr>
          </tbody>
        </table>
      </div>
      <footer class="noncap-footer">
        <span>แบบฟอร์มนี้ใช้แทนเอกสารประกอบการขอซื้อเท่านั้น</span>
        <span>AD-PCM-010-18</span>
      </footer>
    </section>
  `
}

// No Withholding Tax — VAT is opt-in per line via item.taxType/item.TaxType ('VAT' | 'NONE').
const settlItemTotal = (item) => {
  const amt = Number(item.Amount ?? item.amount ?? 0)
  const isVat = (item.taxType ?? item.TaxType) === 'VAT'
  const vat = isVat ? Number(item.VatAmount ?? item.vatAmt ?? 0) : 0
  return amt + vat
}

const advanceSettlementReportHtml = (detail) => {
  const values = commonValues(detail)
  const advMeta = (() => { try { return JSON.parse(detail.AdvanceMeta || '{}') } catch { return {} } })()
  const refNo = advMeta.refNo || ''
  const advancedAmount = Number(advMeta.advancedAmount) || 0
  const items = detail.Items || []
  const expenses = items.reduce((s, item) => s + settlItemTotal(item), 0)
  const returnAmount = advancedAmount - expenses
  const steps = detail.Steps || []

  const MAX_ROWS = 20
  const itemRowsHtml = Array.from({ length: MAX_ROWS }, (_, i) => {
    const item = items[i]
    if (!item) return `<tr class="as-item-row">
      <td></td><td></td><td class="as-r"></td><td class="as-r"></td><td class="as-r"></td>
    </tr>`
    const amt = Number(item.Amount ?? item.amount ?? 0)
    const isVat = (item.taxType ?? item.TaxType) === 'VAT'
    const vatAmt = isVat ? Number(item.VatAmount ?? item.vatAmt ?? 0) : 0
    const total = amt + vatAmt
    const dateVal = item.ItemDate ? formatDateForUI(item.ItemDate) : (item.date || '')
    return `<tr class="as-item-row">
      <td>${escapeHtml(dateVal)}</td>
      <td>${escapeHtml(item.ItemDescription || item.desc || '')}</td>
      <td class="as-r">${formatMoney(amt)}</td>
      <td class="as-r">${vatAmt ? formatMoney(vatAmt) : '-'}</td>
      <td class="as-r">${formatMoney(total)}</td>
    </tr>`
  }).join('')

  const stepsHtml = steps.length
    ? steps.map((step) => `<tr class="as-sign-row">
        <td>${escapeHtml(step.StepName || step.ApproverRole || '')}</td>
        <td>${escapeHtml(step.ApproverName || step.ApproverFullName || '')}</td>
        <td>${signatureImgTag(step.SignatureFile)}</td>
      </tr>`).join('')
    : `<tr class="as-sign-row"><td>Requested</td><td>${escapeHtml(values.requester)}</td><td></td></tr>
       <tr class="as-sign-row"><td>Verified</td><td></td><td></td></tr>
       <tr class="as-sign-row"><td>Approved</td><td></td><td></td></tr>`

  return `
    <section class="as-report">
      <!-- ── Header ── -->
      <table class="as-head-t">
        <colgroup>
          <col style="width:8%">
          <col style="width:52%">
          <col style="width:40%">
        </colgroup>
        <tbody>
          <tr style="height:12mm">
            <td rowspan="2" class="as-logo-cell"><img class="as-logo" src="${gfcsReportLogoUrl}" alt="GFCS" /></td>
            <td class="as-co-name">Guardforce Cash Solutions Security (Thailand) Company Limited</td>
            <td rowspan="2" class="as-formno-cell">Form&nbsp;No.003-2017</td>
          </tr>
          <tr style="height:8mm">
            <td class="as-frm-title">ADVANCED&nbsp;&nbsp;SETTLEMENT&nbsp;&nbsp;FORM</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Staff info + Summary ── -->
      <table class="as-info-t">
        <colgroup>
          <col style="width:18%">
          <col style="width:34%">
          <col style="width:24%">
          <col style="width:24%">
        </colgroup>
        <tbody>
          <tr style="height:7mm">
            <td class="as-nb" colspan="2"></td>
            <td class="as-nb as-red-lbl">Date :</td>
            <td class="as-nb as-rval-box">${escapeHtml(values.requestDate)}</td>
          </tr>
          <tr style="height:7mm">
            <td class="as-nb" colspan="2"></td>
            <td class="as-nb as-red-lbl">Ref.Advance No. :</td>
            <td class="as-nb as-rval-box">${escapeHtml(refNo)}</td>
          </tr>
          <tr style="height:7mm">
            <td class="as-nb as-red-lbl">Staff Name :</td>
            <td class="as-nb as-val">${escapeHtml(values.requester)}</td>
            <td class="as-nb as-sum-lbl as-red-lbl">ADVANCED</td>
            <td class="as-nb as-sum-val as-sum-adv">${formatMoney(advancedAmount)}</td>
          </tr>
          <tr style="height:7mm">
            <td class="as-nb as-red-lbl">Position :</td>
            <td class="as-nb as-val"></td>
            <td class="as-nb as-sum-lbl">EXPENSES</td>
            <td class="as-nb as-sum-val as-sum-exp">${formatMoney(expenses)}</td>
          </tr>
          <tr style="height:7mm">
            <td class="as-nb as-red-lbl">ID No. :</td>
            <td class="as-nb as-val">${escapeHtml(values.employeeNo)}</td>
            <td class="as-nb as-sum-lbl">Return/Add To Guardforce</td>
            <td class="as-nb as-sum-val as-sum-ret">${formatMoney(Math.abs(returnAmount))}${returnAmount < 0 ? ' (Add)' : ''}</td>
          </tr>
          <tr style="height:7mm">
            <td class="as-nb as-red-lbl" colspan="4">Pay-in to bank account of : Bank Name &nbsp;&nbsp; ${escapeHtml(values.bank)}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Items Table ── -->
      <table class="as-items-t">
        <colgroup>
          <col style="width:10%">
          <col style="width:48%">
          <col style="width:14%">
          <col style="width:14%">
          <col style="width:14%">
        </colgroup>
        <thead>
          <tr class="as-ih">
            <th>DATE</th>
            <th>DESCRIPTION</th>
            <th class="as-r">AMOUNT</th>
            <th class="as-r">VAT</th>
            <th class="as-r">TOTAL</th>
          </tr>
        </thead>
        <tbody>${itemRowsHtml}</tbody>
        <tfoot>
          <tr class="as-total-row">
            <td colspan="4" class="as-r as-b">TOTAL AMOUNT</td>
            <td class="as-r as-b">${formatMoney(expenses)}</td>
          </tr>
        </tfoot>
      </table>

      <!-- ── Approval ── -->
      <table class="as-sign-t" style="margin-top:2mm">
        <colgroup>
          <col style="width:30%">
          <col style="width:40%">
          <col style="width:30%">
        </colgroup>
        <thead>
          <tr class="as-sh">
            <th>ACTION</th><th>NAME</th><th>SIGNATURE</th>
          </tr>
        </thead>
        <tbody>${stepsHtml}</tbody>
      </table>

      <!-- ── Bank return ── -->
      <div class="as-bank-return">
        <div>Bank account for return fund to Guardforce Cash Solutions Security (Thailand) Co.Ltd.</div>
        <div>BBL (Laksi) C/A&nbsp; 189-300-3267 &nbsp;(แจ้งทุกครั้งที่มีเงินเข้าบัญชี)</div>
        <div>Email: Siriwan.Panpakdee@guardforcecash.co.th</div>
      </div>
    </section>
  `
}

const costSheetPageHtml = (detail) => {
  const items = detail?.costSheet?.items || []
  const total = items.reduce((s, it) => s + Number(it.Amount || 0), 0)
  const rows = items.length
    ? items.map((item, i) => `
    <tr>
      <td class="csr-center">${i + 1}</td>
      <td>${escapeHtml(item.ServiceType || '-')}</td>
      <td class="csr-center">${item.CostCenter || '-'}</td>
      <td class="csr-amount">${formatMoney(Number(item.Amount || 0))}</td>
      <td>${item.LocationCode ? `${escapeHtml(item.LocationCode)} - ${escapeHtml(item.LocationName || '')}` : '-'}</td>
    </tr>`).join('')
    : `<tr><td colspan="5" class="csr-center" style="height:8mm;color:#aaa">-</td></tr>`
  return `
  <div class="csr-page">
    <div class="csr-company">Guardforce Cash Solutions Security (Thailand) Company Limited</div>
    <div class="csr-title">COST SHEET</div>
    <table class="csr-table">
      <thead>
        <tr>
          <th class="csr-center" style="width:8%">No</th>
          <th style="width:38%">Service Type</th>
          <th class="csr-center" style="width:14%">Cost Center</th>
          <th class="csr-amount" style="width:20%">Amount (THB)</th>
          <th style="width:20%">Location (Please circle)</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="csr-total">
          <td colspan="3" class="csr-total-lbl">Total Expenses</td>
          <td class="csr-amount csr-total-val">${formatMoney(total)}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  </div>`
}

export const reportWorkbookToHtml = (workbook, detail) => {
  const key = resolveTemplateKey(detail?.DocTypeName || detail?.DocumentType || detail?.DocType)
  let mainHtml = ''
  if (key === 'advancesettlement') mainHtml = advanceSettlementReportHtml(detail)
  else if (key === 'advance') mainHtml = advanceReportHtml(detail)
  else if (key === 'noncap') mainHtml = nonCapReportHtmlV3(detail)
  else if (key === 'pettycash') mainHtml = pettyCashReportHtml(detail)
  else if (key === 'car') mainHtml = carReportHtml(detail)
  else if (key === 'lar') mainHtml = larReportHtml(detail)
  else if (key === 'dar') mainHtml = darReportHtml(detail)
  else if (key === 'pettycashsettlement') mainHtml = pettyCashSettlementReportHtml(detail)
  else {
    const sheet = workbook?.Sheets?.[workbook.SheetNames[0]]
    mainHtml = sheet ? sheetToHtml(sheet) : ''
  }
  return key === 'dar' ? mainHtml : mainHtml + costSheetPageHtml(detail)
}

export const buildReportPrintDocument = (contentHtml, title = 'Report') => `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4; margin: 0; }
      html, body {
        width: 210mm;
        min-height: 297mm;
        margin: 0;
        padding: 0;
        background: #fff;
      }
      * { box-sizing: border-box; }
      .sig-img { max-height: 12mm; max-width: 100%; object-fit: contain; vertical-align: middle; }
      .report-sheet {
        width: 210mm;
        min-height: 297mm;
        margin: 0;
        padding: 5mm 7mm;
        background: #fff;
        color: #111;
      }
      .excel-sheet-canvas {
        position: relative;
        font-family: Arial, sans-serif;
        background: #fff;
      }
      .excel-cell {
        position: absolute;
        display: flex;
        padding: 1px 3px;
        font-size: 8px;
        line-height: 1.15;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        overflow: hidden;
        background: #fff;
        color: #111;
        font-family: Arial, sans-serif;
      }
      .lar-report {
        width: 194mm;
        min-height: 271mm;
        color: #111;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 10px;
        line-height: 1.25;
        background: #fff;
      }
      .lar-head {
        display: grid;
        grid-template-columns: 1fr 48mm;
        gap: 8mm;
        align-items: start;
        padding-bottom: 5mm;
        border-bottom: 2px solid #111;
      }
      .lar-eyebrow {
        margin: 0 0 2mm;
        color: #16823c;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0;
        text-transform: uppercase;
      }
      .lar-head h1 { margin: 0; font-size: 20px; line-height: 1.1; }
      .lar-doc {
        display: grid;
        grid-template-columns: 17mm 1fr;
        gap: 2mm;
        padding: 3mm;
        border: 1px solid #111;
      }
      .lar-doc strong { min-height: 5mm; border-bottom: 1px solid #111; text-align: center; }
      .lar-panel { margin-top: 4mm; border: 1px solid #333; }
      .lar-section-title {
        padding: 1.5mm 2mm;
        border-bottom: 1px solid #333;
        background: #f0f4f2;
        font-weight: 800;
      }
      .lar-grid { display: grid; grid-template-columns: 25mm 1fr 25mm 1fr; }
      .lar-grid label,
      .lar-grid div {
        min-height: 7mm;
        padding: 1.6mm 2mm;
        border-right: 1px solid #bbb;
        border-bottom: 1px solid #bbb;
      }
      .lar-grid label { background: #fafafa; font-weight: 800; }
      .lar-grid div:nth-child(4n) { border-right: 0; }
      .lar-grid label:nth-last-child(-n + 4),
      .lar-grid div:nth-last-child(-n + 4) { border-bottom: 0; }
      .lar-description { min-height: 22mm; padding: 2mm; white-space: pre-wrap; }
      .lar-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .lar-table th,
      .lar-table td {
        height: 7mm;
        padding: 1.4mm 2mm;
        border: 1px solid #777;
        vertical-align: top;
        overflow-wrap: anywhere;
      }
      .lar-table th { background: #fafafa; font-weight: 800; text-align: left; }
      .lar-table tfoot td { font-weight: 800; background: #f7faf8; }
      .lar-table .center { text-align: center; }
      .lar-table .money { text-align: right; }
      .lar-two-col { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 4mm; }
      .lar-compact th,
      .lar-compact td { height: 5.8mm; padding: 1mm 1.5mm; }
      .lar-xlsx {
        width: 190mm;
        min-height: 271mm;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 8.3px;
        line-height: 1.1;
        color: #000;
      }
      .dar-report {
        position: relative;
        width: 194mm;
        min-height: 283mm;
        padding-bottom: 11mm;
      }
      .lar-xlsx table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .lar-xlsx td {
        border: 1px solid #111;
        padding: 1mm 1.2mm;
        color: #000;
        background: #fff;
        vertical-align: top;
        overflow-wrap: anywhere;
      }
      .lar-form-table .c1 { width: 10.5%; }
      .lar-form-table .c2 { width: 10%; }
      .lar-form-table .c3 { width: 12.3%; }
      .lar-form-table .c4 { width: 10.2%; }
      .lar-form-table .c5 { width: 12.3%; }
      .lar-form-table .c6 { width: 10.9%; }
      .lar-form-table .c7 { width: 9.8%; }
      .lar-form-table .c8 { width: 13%; }
      .lar-form-table .c9 { width: 3.8%; }
      .lar-form-table .c10 { width: 7.2%; }
      .lar-blank td { height: 4mm; padding: 0; }
      .lar-title-row td { height: 19mm; padding: 0.5mm 1mm; }
      .dar-report .lar-title-row td {
        height: 19.5mm;
        border-right: 0;
        border-left: 0;
      }
      .dar-report .lar-title-row td:first-child { border-left: 1px solid #111; }
      .dar-report .lar-title-row td:last-child { border-right: 1px solid #111; }
      .lar-main-title {
        font-size: 16px;
        font-weight: 800;
        line-height: 1.3;
        text-align: center;
        vertical-align: middle !important;
      }
      .lar-logo-cell { text-align: center; vertical-align: middle !important; }
      .lar-logo-cell img { width: 31mm; height: auto; }
      .lar-info-row td { height: 7.5mm; }
      .lar-info-row.tall td { height: 10mm; }
      .dar-report .lar-info-row td { height: 7.2mm; padding-top: 0.7mm; padding-bottom: 0.7mm; }
      .dar-report .lar-info-row.tall td { height: 9.6mm; }
      .check-cell { text-align: center; vertical-align: middle !important; }
      .lar-xlsx .box { width: 2.4mm; height: 2.4mm; font-size: 0; }
      .lar-project-title td { height: 5.7mm; font-weight: 400; }
      .lar-project-area td { height: 20mm; }
      .dar-title-label td { height: 5.4mm; }
      .dar-title-area td { height: 29mm; }
      .dar-report .dar-title-area td { height: 26mm; }
      .dar-spacer-row td { height: 1mm; padding: 0; }
      .dar-bottom-table .lar-summary-row td,
      .dar-bottom-table .lar-summary-sub td { height: 4.4mm; }
      .dar-bottom-table .lar-approval-row td { height: 8.6mm; }
      .dar-form-table .c1 { width: 10%; }
      .dar-form-table .c2 { width: 8%; }
      .dar-form-table .c3 { width: 9%; }
      .dar-form-table .c4 { width: 12%; }
      .dar-form-table .c5 { width: 9%; }
      .dar-form-table .c6 { width: 9%; }
      .dar-form-table .c7 { width: 9%; }
      .dar-form-table .c8 { width: 11%; }
      .dar-form-table .c9 { width: 11%; }
      .dar-form-table .c10 { width: 12%; }
      .dar-expense-head td {
        height: 9.5mm;
        padding: 0.8mm 1.2mm;
        font-weight: 800;
        line-height: 1;
      }
      .dar-expense-head .dar-project-head {
        font-weight: 400;
        vertical-align: bottom;
      }
      .dar-expense-head td:nth-child(n + 2) { text-align: center; vertical-align: middle; }
      .dar-expense-head .dar-capital-head,
      .dar-expense-head .dar-expense-label {
        font-size: 8px;
      }
      .dar-expense-head .dar-lease-head {
        font-size: 8px;
      }
      .dar-cost-row td { height: 6.5mm; }
      .dar-cost-body td {
        height: 31mm;
        padding: 1.2mm 1.6mm;
      }
      .dar-cost-body td:nth-child(n + 2) {
        vertical-align: top;
      }
      .dar-cost-image {
        width: 76mm;
        height: auto;
        display: block;
        margin-top: 3mm;
      }
      .dar-cost-image text {
        fill: #000;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 12px;
        font-weight: 400;
      }
      .dar-cost-image line {
        stroke: #000;
        stroke-width: 1.5;
        shape-rendering: crispEdges;
      }
      .dar-cost-image rect {
        fill: #000;
        shape-rendering: crispEdges;
      }
      .dar-cost-body td:nth-child(4),
      .dar-expense-head td:nth-child(4) {
        border-left-width: 2px;
        border-right-width: 2px;
      }
      .dar-cost-box {
        position: relative;
        width: 78mm;
        height: 16mm;
        margin-top: 3.8mm;
        margin-left: 0;
      }
      .dar-cost-box span {
        position: absolute;
        display: block;
        line-height: 1;
      }
      .dar-cost-label { left: 0; top: 4.8mm; }
      .dar-ad-label { left: 0; top: 8.7mm; }
      .dar-nbv-label { left: 0; top: 12.6mm; }
      .dar-original { left: 19mm; top: 0; }
      .dar-revaluation { left: 42mm; top: 0; }
      .dar-balance { left: 61mm; top: 0; }
      .dar-cost-dash { left: 72mm; top: 4.8mm; }
      .dar-ad-dash { left: 72mm; top: 8.7mm; }
      .dar-nbv-line {
        left: 18mm;
        top: 14.3mm;
        width: 57mm;
        height: 0;
        border-top: 1px solid #111;
        border-bottom: 1px solid #111;
      }
      .dar-nbv-dash { top: 12.6mm; }
      .dar-nbv-dash-1 { left: 30mm; }
      .dar-nbv-dash-2 { left: 52mm; }
      .dar-nbv-dash-3 { left: 71mm; }
      .lar-expense-head td { height: 11mm; font-weight: 800; }
      .lar-expense-head td:nth-child(n + 2) { text-align: center; vertical-align: middle; }
      .lar-expense-row td { height: 7.4mm; }
      .lar-total-row td { height: 4.8mm; }
      .lar-total-row td:nth-child(2) { text-align: right; }
      .lar-summary-table { margin-top: -1px; }
      .lar-summary-table .s1 { width: 10%; }
      .lar-summary-table .s2 { width: 10.5%; }
      .lar-summary-table .s3 { width: 10.8%; }
      .lar-summary-table .s4 { width: 10.7%; }
      .lar-summary-table .s5 { width: 11%; }
      .lar-summary-table .s6 { width: 10%; }
      .lar-summary-table .s7 { width: 10.7%; }
      .lar-summary-table .s8 { width: 10.8%; }
      .lar-summary-table .s9 { width: 7.5%; }
      .lar-summary-table .s10 { width: 8%; }
      .lar-summary-head td { height: 8.5mm; text-align: center; vertical-align: middle; }
      .lar-summary-sub td,
      .lar-summary-row td { height: 5.2mm; padding-top: 0.5mm; padding-bottom: 0.5mm; }
      .lar-payment-row td { height: 5.2mm; }
      .lar-sign-head td { height: 4.8mm; font-weight: 800; vertical-align: middle; }
      .lar-sign-blank td { height: 10mm; }
      .lar-sign-gap td { height: 4.8mm; padding: 0; }
      .lar-approval-head td { height: 4.8mm; font-weight: 800; vertical-align: middle; }
      .lar-approval-row td { height: 11.2mm; }
      .lar-approval-row strong { display: block; font-size: 11px; line-height: 1.15; }
      .lar-approval-row small { display: block; margin-top: 2mm; font-size: 6.5px; }
      .dar-bottom-table .dar-sign-extra { display: none; }
      .dar-bottom-table .lar-sign-gap td { height: 4mm; }
      .lar-footer {
        display: flex;
        justify-content: space-between;
        padding: 1.2mm 3mm 0;
        color: #000;
        font-size: 8px;
        line-height: 1;
      }
      .dar-footer {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        padding: 0;
      }
      .lar-xlsx .money { text-align: right; white-space: nowrap; }
      /* ── ADVANCE REPORT ─────────────────────────────────── */
      .adv-report {
        width: 196mm; height: 283mm; min-height: 0;
        display: flex; flex-direction: column;
        font-family: Arial, Tahoma, sans-serif; font-size: 8px;
        line-height: 1.25; color: #000; background: #fff;
      }
      .adv-report table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .adv-report td, .adv-report th { border: 1px solid #666; padding: 0.5mm 1.5mm; vertical-align: middle; overflow-wrap: anywhere; }
      .adv-noborder { border: none !important; background: #fff; }
      /* Header */
      .adv-logo-cell { text-align: center; vertical-align: middle; }
      .adv-logo { max-height: 10mm; max-width: 100%; width: auto; height: auto; display: block; margin: 0 auto; }
      .adv-co-name { font-size: 9px; font-weight: 800; color: #0070C0; text-align: center; vertical-align: bottom; padding-bottom: 1mm; border-bottom: none !important; }
      .adv-frm-title { font-size: 10px; font-weight: 900; text-align: center; vertical-align: top; padding-top: 1mm; letter-spacing: 1px; border-top: none !important; }
      .adv-formno-cell { font-size: 8px; font-weight: 800; text-align: center; vertical-align: middle; }
      /* Info panel */
      .adv-t td { padding: 0.6mm 1.5mm; }
      .adv-llbl { font-weight: 700; font-size: 7.5px; white-space: nowrap; }
      .adv-lval { }
      .adv-rlbl { font-weight: 700; font-size: 7.5px; text-align: left; }
      .adv-rval { }
      .adv-dotted { border-bottom: 1px dotted #888 !important; }
      .adv-advno-bg { font-weight: 800; }
      .adv-amt-lbl { font-weight: 800; }
      .adv-amt-val { font-weight: 800; text-align: right; }
      .adv-purpose-val { font-weight: 700; vertical-align: middle; }
      /* Items */
      .adv-items-t { margin-top: -1px; flex: 1; }
      .adv-ih th { font-weight: 800; font-size: 7.5px; text-align: center; vertical-align: middle; height: 7mm; border: 1px solid #666; padding: 0.5mm; }
      .adv-item-row td { height: 5mm; padding: 0.4mm 1.5mm; border-bottom: 1px dashed #888 !important; }
      .adv-rmk td { height: 5mm; border-bottom: 1px dashed #888 !important; font-size: 7px; }
      .adv-sum td { height: 6mm; border-top: 1px solid #555 !important; }
      .adv-c { text-align: center; }
      .adv-r { text-align: right; }
      .adv-m { text-align: right; white-space: nowrap; }
      .adv-b { font-weight: 700; }
      /* Payment */
      .adv-pay-t { margin-top: -1px; border-collapse: collapse; }
      .adv-pay-t td { padding: 0.5mm 1.5mm; border: none !important; vertical-align: middle; font-size: 7.5px; }
      .adv-pay-t td.adv-pay-lbl { font-weight: 700; white-space: nowrap; border: none !important; padding: 0.3mm 1mm; }
      .adv-pay-t td.adv-pay-val { font-weight: 700; text-align: right; border: 1px solid #555 !important; }
      /* Approval */
      .adv-sign-t th, .adv-sign-t td { border: 1px solid #666; padding: 0.5mm 1.5mm; }
      .adv-sh th { height: 6mm; font-size: 7.5px; font-weight: 800; text-align: left; }
      .adv-sign-row td { height: 9mm; vertical-align: top; padding-top: 1mm; font-size: 7.5px; }
      .adv-sign-empty td { height: 5mm; }
      .adv-doc-footer { padding: 1.5mm 0 0; font-size: 7.5px; }
      /* ── ADVANCE SETTLEMENT ──────────────────────────────── */
      .as-report { width: 196mm; min-height: 0; display: flex; flex-direction: column; font-family: Arial, Tahoma, sans-serif; font-size: 8px; line-height: 1.3; color: #000; background: #fff; }
      .as-report table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .as-report td, .as-report th { padding: 0.5mm 1.5mm; vertical-align: middle; overflow-wrap: anywhere; border: none; }
      .as-logo-cell { text-align: center; vertical-align: middle; }
      .as-logo { max-height: 12mm; max-width: 100%; width: auto; height: auto; display: block; margin: 0 auto; }
      .as-co-name { font-size: 9px; font-weight: 800; color: #0070C0; text-align: center; vertical-align: bottom; padding-bottom: 1mm; }
      .as-frm-title { font-size: 10px; font-weight: 900; text-align: center; vertical-align: top; padding-top: 1mm; letter-spacing: 1px; }
      .as-formno-cell { font-size: 8px; font-weight: 800; text-align: center; vertical-align: middle; }
      .as-head-t { margin-bottom: 0; }
      .as-info-t { margin-bottom: 1mm; }
      .as-nb { border: none !important; }
      .as-red-lbl { font-weight: 700; font-size: 7.5px; color: #C00000; white-space: nowrap; }
      .as-val { font-size: 7.5px; border-bottom: 1px solid #bbb !important; }
      .as-rval-box { font-size: 7.5px; border-bottom: 1px solid #bbb !important; text-align: center; }
      .as-sum-lbl { font-weight: 800; font-size: 7.5px; color: #C00000; }
      .as-sum-val { font-weight: 800; font-size: 7.5px; text-align: right; padding-right: 1.5mm; }
      .as-items-t { flex: 1; margin-top: 1mm; }
      .as-ih th { font-weight: 800; font-size: 7.5px; text-align: center; vertical-align: middle; height: 7mm; border: 1px solid #666 !important; padding: 0.5mm; }
      .as-item-row td { height: 5.5mm; padding: 0.4mm 1.5mm; border: 1px solid #ccc !important; border-bottom: 1px dashed #aaa !important; }
      .as-remark-row td { height: 5mm; font-size: 7px; border: 1px solid #ccc !important; }
      .as-total-row td { height: 6mm; border-top: 2px solid #555 !important; border: 1px solid #666 !important; }
      .as-r { text-align: right; }
      .as-b { font-weight: 700; }
      .as-sign-t th, .as-sign-t td { border: 1px solid #666 !important; padding: 0.5mm 1.5mm; }
      .as-sh th { height: 6mm; font-size: 7.5px; font-weight: 800; text-align: left; }
      .as-sign-row td { height: 10mm; vertical-align: top; padding-top: 1mm; font-size: 7.5px; }
      .as-bank-return { padding: 2mm 0 0; font-size: 7px; }
      .as-bank-return div { margin-bottom: 0.5mm; }
      /* ───────────────────────────────────────────────────── */
      .noncap-report {
        width: 196mm;
        min-height: 0;
        color: #111;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 10px;
        line-height: 1.2;
        background: #fff;
      }
      .noncap-head { display: grid; grid-template-columns: 1fr 190px; min-height: 76px; border-bottom: 3px solid #111; }
      .noncap-heading { padding: 10px 8px 8px; }
      .noncap-heading h1 { margin: 0 0 24px; font-size: 15px; font-weight: 800; }
      .noncap-kind { display: flex; align-items: center; gap: 32px; padding-left: 34px; font-size: 15px; }
      .checkbox { width: 11px; height: 11px; border: 1px solid #111; display: inline-block; }
      .noncap-logo-block { padding: 6px 8px; }
      .noncap-logo { color: #16823c; text-align: right; font-size: 22px; font-style: italic; font-weight: 900; }
      .doc-box { margin-top: 12px; border: 1px solid #111; padding: 6px 8px; }
      .doc-box div { display: grid; grid-template-columns: 55px 1fr; gap: 8px; min-height: 20px; }
      .noncap-report u { display: inline-block; min-width: 120px; border-bottom: 1px solid #111; text-decoration: none; font-weight: 400; }
      .doc-box b { display: block; min-width: 0; width: 100%; border-bottom: 1px solid #111; text-align: center; font-weight: 400; overflow: hidden; }
      .noncap-line { min-height: 23px; padding: 4px 6px; border-bottom: 1px solid #111; }
      .noncap-line.two, .signature-line, .payment-line { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .signature-line { grid-template-columns: 1fr 1fr 1fr; }
      .payment-line { grid-template-columns: 1.2fr 0.45fr 0.55fr 1fr; }
      .checks { white-space: normal; }
      .noncap-section { border-bottom: 1px solid #111; }
      .section-label { padding: 4px 6px; }
      .ruled-area {
        min-height: 72px;
        padding: 5px 10px;
        white-space: pre-wrap;
        background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 23px, #111 24px);
      }
      .indent { padding-left: 18px; }
      .amount-line { display: grid; grid-template-columns: auto 150px 1fr; gap: 10px; align-items: center; }
      .amount-line strong { border-bottom: 1px solid #111; text-align: center; }
      .noncap-sign-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .noncap-sign-table th, .noncap-sign-table td {
        border: 1px solid #111;
        padding: 4px 6px;
        height: 33px;
        vertical-align: top;
        text-align: left;
      }
      .noncap-sign-table th { height: 22px; font-weight: 800; }
      .noncap-sign-table small { font-size: 8px; }
      .noncap-v2 {
        width: 190mm;
        min-height: 283mm;
        display: flex;
        flex-direction: column;
        font-size: 8.5px;
        line-height: 1.18;
      }
      .noncap-v2 .noncap-form { border: 1px solid #777; }
      .noncap-v2 .noncap-head { grid-template-columns: 1fr 145px; min-height: 31mm; border-bottom: 2px solid #111; }
      .noncap-v2 .noncap-heading { padding: 8mm 2mm 2mm; }
      .noncap-v2 .noncap-heading h1 { margin: 0 0 8mm; font-size: 12px; letter-spacing: 0; }
      .noncap-v2 .noncap-kind { gap: 9mm; padding-left: 8mm; font-size: 11px; }
      .noncap-v2 .noncap-logo-block { padding: 3mm 2mm 2mm; }
      .noncap-v2 .noncap-logo { font-size: 16px; }
      .noncap-v2 .doc-box { margin-top: 4mm; padding: 2mm; }
      .noncap-v2 .doc-box div { grid-template-columns: 38px 1fr; min-height: 16px; }
      .noncap-v2 .noncap-line { min-height: 5.9mm; padding: 1.25mm 1.6mm; }
      .noncap-v2 .ruled-area {
        min-height: 20mm;
        padding: 2mm;
        background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 6.7mm, #111 6.9mm);
      }
      .noncap-v2 .amount-line { grid-template-columns: auto 28mm 1fr; }
      .noncap-v2 .payment-grid { display: grid; grid-template-columns: 1fr 20mm 22mm 1fr; gap: 5mm; }
      .noncap-v2 .noncap-sign-table th,
      .noncap-v2 .noncap-sign-table td { height: 10mm; padding: 1.4mm; }
      .noncap-v2 .noncap-sign-table th { height: 5mm; }
      .noncap-v2 .noncap-footer {
        margin-top: auto;
        display: flex;
        justify-content: space-between;
        padding-top: 18mm;
        font-size: 8px;
      }
      .noncap-v3 {
        width: 196mm;
        min-height: 283mm;
        display: flex;
        flex-direction: column;
        font-size: 8.4px;
        line-height: 1.16;
      }
      .noncap-v3 .noncap-form { border: 1px solid #8a8a8a; }
      .v3-head { display: grid; grid-template-columns: 1fr 130px; min-height: 28mm; border-bottom: 2px solid #111; }
      .v3-title-block { padding: 7.5mm 1.5mm 1.5mm; }
      .v3-title-block h1 { margin: 0 0 7.2mm; font-size: 12.5px; font-weight: 800; letter-spacing: 0; }
      .v3-doc-type { display: flex; align-items: center; gap: 9mm; padding-left: 7mm; font-size: 12px; }
      .box {
        width: 10px;
        height: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #111;
        font-size: 10px;
        line-height: 1;
        vertical-align: -1px;
      }
      .v3-doc-block { padding: 1.8mm 2mm; }
      .v3-logo {
        display: block;
        width: 34mm;
        max-width: 100%;
        height: auto;
        margin-bottom: 4mm;
        margin-left: auto;
      }
      .v3-doc-box { border: 1px solid #111; padding: 2mm; }
      .v3-doc-box div { display: grid; grid-template-columns: 35px 1fr; gap: 5px; min-height: 5mm; }
      .v3-doc-box b,
      .noncap-v3 u {
        display: inline-block;
        min-width: 28mm;
        border-bottom: 1px solid #111;
        text-decoration: none;
        font-weight: 600;
        text-align: center;
      }
      .v3-doc-box b { min-width: 0; width: 100%; }
      .v3-line { min-height: 5.45mm; padding: 1.05mm 1.5mm; border-bottom: 1px solid #111; }
      .v3-two { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
      .v3-other, .v3-indent { padding-left: 4mm; }
      .v3-section { border-bottom: 1px solid #111; }
      .v3-section-label { padding: 1.05mm 1.5mm; }
      .v3-ruled {
        min-height: 22mm;
        padding: 2mm 7mm;
        white-space: pre-wrap;
        background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 6.6mm, #111 6.8mm);
      }
      .v3-amount { display: grid; grid-template-columns: auto 30mm 1fr; align-items: center; gap: 7mm; }
      .v3-amount strong { border-bottom: 1px solid #111; text-align: center; }
      .v3-sign { display: grid; grid-template-columns: 1.2fr 1fr 0.8fr; gap: 3mm; }
      .v3-payment { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #111; }
      .v3-pay-left, .v3-pay-right { padding: 1.05mm 1.5mm; min-height: 20mm; }
      .v3-pay-right { border-left: 1px solid #111; }
      .v3-bank { font-weight: 800; padding-left: 8mm; }
      .v3-email { border: 1px solid #008b45; color: #111; }
      .v3-sign-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .v3-sign-table th,
      .v3-sign-table td {
        border: 1px solid #111;
        height: 8.2mm;
        padding: 1mm 1.5mm;
        vertical-align: top;
        text-align: left;
      }
      .v3-sign-table th { height: 4.8mm; font-weight: 800; }
      .v3-sign-table small { font-size: 7px; }
      .v3-sign-table .center { text-align: center; vertical-align: bottom; font-weight: 800; }
      /* ── PETTY CASH REPORT ────────────────────── */
      .pc-report {
        width: 190mm;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 8.5px;
        line-height: 1.2;
        color: #000;
        background: #fff;
        padding: 4mm;
        box-sizing: border-box;
      }
      .pc-company { text-align: center; font-size: 11px; font-weight: bold; color: #8B0000; border: none !important; }
      .pc-logo-row td { border: none !important; padding: 1mm 2mm; }
      .pc-logo { height: 10mm; }
      .pc-title { text-align: center; font-size: 13px; font-weight: bold; border: none !important; }
      .pc-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .pc-table td { border: 1px solid #555; padding: 1.5mm 2mm; vertical-align: middle; font-size: 8px; }
      .pc-nb { border: none !important; background: transparent; }
      .pc-box { display: inline-block; width: 10px; height: 10px; border: 1.5px solid #333; margin-right: 3px; vertical-align: middle; }
      .pc-lbl { font-weight: bold; white-space: nowrap; }
      .pc-th { font-weight: bold; text-align: center; background: #6B1010; color: white; }
      .pc-amount { text-align: right; white-space: nowrap; }
      .pc-center { text-align: center; }
      .pc-item-row td { height: 7mm; }
      .pc-total-row td { font-weight: bold; }
      .pc-tiny td { height: 3mm; border: none !important; }
      .pc-check-row td { padding: 1mm 2mm; border: none !important; font-size: 8px; }
      .pc-sig-head td { font-weight: bold; font-size: 8px; text-align: center; }
      .pc-sig-row td { height: 14mm; }
      .pc-finance-head td { font-weight: bold; font-size: 10px; border: none !important; padding-top: 3mm; }
      .pc-remark-extra td { height: 6mm; border-top: none !important; }
      .pc-sig-gap td { height: 4mm; border: none !important; }
      /* ── PETTY CASH SETTLEMENT ────────────────────────────── */
      .pcs-report { width: 190mm; font-family: Arial, Tahoma, sans-serif; font-size: 8.5px; line-height: 1.25; color: #000; background: #fff; padding: 4mm; box-sizing: border-box; }
      .pcs-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .pcs-table td { border: 1px solid #555 !important; padding: 1mm 1.5mm; vertical-align: middle; overflow-wrap: anywhere; }
      .pcs-table td.pcs-logo-cell { text-align: center; vertical-align: middle; border: none !important; }
      .pcs-logo { max-height: 9mm; max-width: 100%; width: auto; height: auto; display: block; margin: 0 auto; }
      .pcs-table td.pcs-company { text-align: center; font-size: 11px; font-weight: bold; color: #0070C0; border: none !important; }
      .pcs-table td.pcs-title { text-align: center; font-size: 12px; font-weight: bold; border: none !important; }
      .pcs-table td.pcs-subtitle { text-align: center; font-size: 10px; font-weight: bold; border: none !important; }
      .pcs-table tr.pcs-tiny td { height: 2mm; border: none !important; }
      .pcs-table td.pcs-nb { border: none !important; }
      .pcs-table td.pcs-period { border: none !important; font-weight: bold; color: #C00000; }
      .pcs-table td.pcs-headerbox { font-weight: bold; background: #FFFF00; color: #C00000; border: 1px solid #C00000 !important; }
      .pcs-th { font-weight: bold; font-size: 7.5px; text-align: center; }
      .pcs-th-orange { background: #ED7D31; color: #fff; }
      .pcs-th-blue { background: #DCE6F1; color: #000; }
      .pcs-th-pink { background: #FF9EDB; color: #002060; }
      .pcs-item-row td { height: 5mm; }
      .pcs-center { text-align: center; }
      .pcs-amount { text-align: right; white-space: nowrap; }
      .pcs-remark td { font-weight: bold; font-size: 7.5px; background: #FFFF00; color: #C00000; border: 1px solid #C00000 !important; }
      .pcs-total-row td { font-weight: bold; background: #FFFF00; }
      .pcs-total-lbl { text-align: center; }
      .pcs-bank { font-size: 8px; height: 9mm; padding: 1mm 2mm; }
      .pcs-bank-row { display: flex; align-items: flex-end; gap: 2mm; height: 100%; }
      .pcs-bank-lbl { white-space: nowrap; font-weight: bold; padding-bottom: 0.8mm; }
      .pcs-bank-fill { flex: 1; border-bottom: 1px dotted #000; margin-bottom: 0.8mm; }
      .noncap-v3 .noncap-footer {
        margin-top: auto;
        display: flex;
        justify-content: space-between;
        padding-top: 20mm;
        font-size: 7px;
      }
      .csr-page {
        width: 194mm;
        min-height: 271mm;
        font-family: Arial, Tahoma, sans-serif;
        font-size: 9px;
        color: #111;
        padding-top: 6mm;
        page-break-before: always;
        break-before: page;
      }
      .csr-company {
        text-align: center;
        font-size: 10px;
        font-weight: bold;
        margin-bottom: 1mm;
      }
      .csr-title {
        text-align: center;
        font-size: 13px;
        font-weight: bold;
        margin-bottom: 4mm;
        text-decoration: underline;
      }
      .csr-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }
      .csr-table th,
      .csr-table td {
        border: 1px solid #555;
        padding: 1.5mm 2mm;
        vertical-align: middle;
        font-size: 9px;
      }
      .csr-table th {
        background: #1a5c36;
        color: #fff;
        font-weight: bold;
        text-align: center;
      }
      .csr-center { text-align: center; }
      .csr-amount { text-align: right; white-space: nowrap; }
      .csr-total td { border-top: 2px solid #333; font-weight: bold; }
      .csr-total-lbl { text-align: right; font-weight: bold; }
      .csr-total-val { text-align: right; font-weight: bold; }
    </style>
  </head>
  <body>
    <main class="report-sheet">${contentHtml || ''}</main>
  </body>
</html>
`

export const readTemplateWorkbook = async (template) => {
  const response = await fetch(template.url)
  if (!response.ok) throw new Error('Cannot load report template.')
  const buffer = await response.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellStyles: true, cellDates: true, dateNF: dateFormat })
  workbook.__templateBuffer = buffer
  return workbook
}

export const writeWorkbookBlob = (workbook) => {
  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array', cellStyles: true })
  return new Blob([output], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
