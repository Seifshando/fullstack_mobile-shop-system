export interface ProductItem {
  _id: string;
  name: string;
  sku: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductDto {
  name: string;
  sku: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
}