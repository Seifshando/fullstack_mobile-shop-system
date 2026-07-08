export interface SellerPerformance {
  sellerName: string;
  salesCount: number;
  revenue: number;
}

export interface DashboardSummaryResponse {
  totalSalesRevenue: number;
  totalStockValue: number;
  netProfit: number;
  sellersPerformance: SellerPerformance[];
}