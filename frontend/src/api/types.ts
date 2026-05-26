export type StockType = { id: string; name: string }

export type StockFormat = {
  id: string
  label: string
  volumeMl: number
  alcoholPercent: number
}

export type StockProductView = {
  id: string
  name: string
  description: string
  typeName: string
  formatLabel: string
  quantity: number
  criticalThreshold: number
  imageKey: string
}

export type Supplier = {
  id: string
  name: string
  email: string
}

export type ProductSupplier = Supplier & {
  unitPrice: number
}

export type OrderView = {
  id: string
  productName: string
  supplierName: string
  quantity: number
  status: string
  date: string
}

