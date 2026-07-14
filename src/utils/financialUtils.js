export const DEFAULT_VAT_RATE = 7

export const roundMoney = (value) => Number((Number(value) || 0).toFixed(2))

export const calculateVatSummary = (items = [], vatRate = DEFAULT_VAT_RATE) => {
  const subTotalAmount = roundMoney(
    items.reduce((sum, item) => sum + (Number(item.qty ?? item.Qty) || 0) * (Number(item.price ?? item.Price) || 0), 0)
  )
  const normalizedVatRate = roundMoney(vatRate)
  const vatAmount = roundMoney(subTotalAmount * normalizedVatRate / 100)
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
    })),
    DEFAULT_VAT_RATE
  )
}
