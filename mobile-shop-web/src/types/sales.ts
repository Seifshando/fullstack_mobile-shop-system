export interface SaleItemDto {
  productId: string;
  quantity: number;
}

export interface CreateSaleDto {
  items: SaleItemDto[];
  discount: number;
  sellerName: string;
}

export interface SaleResponse {
  _id: string;
  invoiceNumber: string;
  items: Array<{
    productId: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  discount: number;
  finalAmount: number;
  sellerName: string;
  createdAt: string;
}