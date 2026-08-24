export const DEFAULT_VAT_RATE = 7

export const roundMoney = (value) => Number((Number(value) || 0).toFixed(2))

// Line total for a single item, used both for the subtotal sum and (when
// taxType === 'VAT') as the base the per-line VAT amount is computed from.
const lineAmount = (item) => (Number(item.qty ?? item.Qty) || 0) * (Number(item.price ?? item.Price) || 0)

// VAT is opt-in per line via `taxType` ('VAT' | 'NONE'), client-side camelCase
// with a PascalCase `TaxType` fallback for records coming straight from the API.
// There is no Withholding Tax concept anywhere in this calculation.
export const calculateVatSummary = (items = [], vatRate = DEFAULT_VAT_RATE) => {
  const subTotalAmount = roundMoney(items.reduce((sum, item) => sum + lineAmount(item), 0))
  const normalizedVatRate = roundMoney(vatRate)
  const vatAmount = roundMoney(
    items
      .filter((item) => (item.taxType ?? item.TaxType) === 'VAT')
      .reduce((sum, item) => sum + (lineAmount(item) * normalizedVatRate) / 100, 0)
  )
  const totalAmount = roundMoney(subTotalAmount + vatAmount)

  return {
    subTotalAmount,
    vatRate: normalizedVatRate,
    vatAmount,
    totalAmount,
  }
}

export const getDetailVatSummary = (detail = {}, fallbackItems = []) => {
  const hasStoredSummary =
    detail &&
    (detail.SubTotalAmount !== undefined || detail.VatRate !== undefined || detail.VatAmount !== undefined)

  if (hasStoredSummary) {
    const subTotalAmount = roundMoney(detail.SubTotalAmount)
    const vatRate = roundMoney(detail.VatRate)
    const vatAmount = roundMoney(detail.VatAmount)
    const totalAmount = roundMoney(detail.Amount ?? subTotalAmount + vatAmount)
    return { subTotalAmount, vatRate, vatAmount, totalAmount }
  }

  return calculateVatSummary(
    fallbackItems.map((item) => ({
      qty: item.qty ?? item.Qty,
      price: item.price ?? item.Price,
      taxType: item.taxType ?? item.TaxType,
    })),
    DEFAULT_VAT_RATE
  )
}
