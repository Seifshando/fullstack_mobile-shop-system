'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';

// 1. ترجمة الـ Interfaces بدقة من الـ Response بتاع الـ NestJS
interface DashboardSummary {
  filterApplied: {
    startDate: string;
    endDate: string;
  };
  financials: {
    totalSalesRevenue: number;
    totalAdvancesPaid: number;
    totalExternalDeposit: number;
    totalCashInHand: number;
    totalNetProfit: number;
    totalStockValue: number;
  };
  inventory: {
    totalItemsInStock: number;
    distinctProductsCount: number;
  };
  returnsSummary: {
    totalReturnsCount: number;
    totalRefundedAmount: number;
  };
  sellersPerformance: Array<{
    sellerName: string;
    totalSales: number;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // 2. فلاتر التاريخ (Query Parameters) المربوطة بالباكيند
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // 3. دالة جلب البيانات مع تمرير الفلاتر
  const fetchSummary = async () => {
    try {
      setLoading(true);
      
      // بناء الـ Query params تلقائياً لو تم اختيار تاريخ
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get('/dashboard/summary', { params });
      setData(response.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل في تحميل تقرير لوحة التحكم! ❌');
    } finally {
      setLoading(false);
    }
  };

  // جلب البيانات أول مرة عند تحميل الصفحة
  useEffect(() => {
    fetchSummary();
  }, []);

  // دالة لتصفية الفلاتر وإعادة جلب كل الداتا (All Time)
  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    // بنمسح الفلاتر وبنجيب الداتا فوراً
    api.get('/dashboard/summary').then(res => setData(res.data));
  };

  if (loading && !data) {
    return <div className="p-12 text-center text-slate-400 animate-pulse" dir="rtl">جاري تجميع التقارير المالية وحساب أرباح المخزن... 🔄</div>;
  }

  return (
    <div className="space-y-8" dir="rtl">
      {/* الـ Header وترحيب الإدارة */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-100">📊 الإحصائيات العامة للمحل</h1>
          <p className="text-slate-400 text-sm mt-1">مراقبة حية للمبيعات، الأرباح، حركة الخزنة، وتقييم أداء المناديب.</p>
        </div>

        {/* 📅 لوحة فلاتر التاريخ (تضرب الـ Query Params لايف للباكيند) */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-3 rounded-xl border border-slate-800 shadow-md">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <span>من:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <span>إلى:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            onClick={fetchSummary}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold px-3 py-1.5 rounded transition-colors"
          >
            تصفية 🔍
          </button>
          {(startDate || endDate) && (
            <button
              onClick={handleResetFilters}
              className="bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold px-2.5 py-1.5 rounded transition-colors"
            >
              إعادة تعيين 🔄
            </button>
          )}
        </div>
      </div>

      {data && (
        <>
          {/* 💰 أولاً: كروت التقرير المالي (Financials) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* كاش الخزنة الفعلي - الحسبة المعقدة اللي عملتها */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between relative overflow-hidden">
              <div>
                <span className="text-slate-400 text-xs font-bold">💵 الكاش الفعلي بالخزنة (حالياً)</span>
                <span className={`text-2xl font-black block mt-2 ${data.financials.totalCashInHand >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {data.financials.totalCashInHand.toLocaleString()} ج.م
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-2 z-10">(المبيعات + الإيداعات) - السلف - المرتجعات</p>
            </div>

            {/* صافي الأرباح المحققة */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/10">
              <div>
                <span className="text-emerald-400 text-xs font-bold">📈 صافي أرباح الفترة</span>
                <span className="text-2xl font-black block mt-2 text-emerald-400">
                  {data.financials.totalNetProfit.toLocaleString()} ج.م
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">(إيراد مبيعات القطع - سعر تكلفتها) - الخصومات</p>
            </div>

            {/* إجمالي إيرادات المبيعات */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between">
              <div>
                <span className="text-slate-400 text-xs font-bold">🛍️ إجمالي مبيعات الفترة</span>
                <span className="text-2xl font-black block mt-2 text-slate-100">
                  {data.financials.totalSalesRevenue.toLocaleString()} ج.م
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">إجمالي قيمة الفواتير الصادرة قبل خصم التكلفة</p>
            </div>

            {/* قيمة البضاعة في المخزن (رأس المال المقيد) */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/10">
              <div>
                <span className="text-indigo-400 text-xs font-bold">📦 قيمة رصيد المخزن (رأس مال)</span>
                <span className="text-2xl font-black block mt-2 text-indigo-400">
                  {data.financials.totalStockValue.toLocaleString()} ج.م
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">ثابت لا يتأثر بالفترة (الكمية الحالية × سعر الشراء)</p>
            </div>
          </div>

          {/* 📊 ثانياً: تفاصيل الخزنة الفرعية + المخزن والمرتجعات */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* تفاصيل التدفقات المالية */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md space-y-3">
              <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2">💸 تفاصيل حركة كاش الخزنة</h3>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">📥 إجمالي الإيداعات الخارجية:</span>
                <span className="text-emerald-400 font-bold">+{data.financials.totalExternalDeposit.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">📤 إجمالي السلف المنصرفة:</span>
                <span className="text-amber-500 font-bold">-{data.financials.totalAdvancesPaid.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">🔄 إجمالي المبالغ المستردة للمرتجعات:</span>
                <span className="text-red-400 font-bold">-{data.returnsSummary.totalRefundedAmount.toLocaleString()} ج.م</span>
              </div>
            </div>

            {/* ملخص المخزن الحالي */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md space-y-3">
              <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2">📦 موقف المخزن الحالي</h3>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">🔢 إجمالي عدد القطع/الأجهزة بالمخزن:</span>
                <span className="text-slate-100 font-bold">{data.inventory.totalItemsInStock} قطعة</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">🏷️ عدد المنتجات الفريدة (الأنواع):</span>
                <span className="text-slate-100 font-bold">{data.inventory.distinctProductsCount} صنف</span>
              </div>
            </div>

            {/* ملخص المرتجعات */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md space-y-3">
              <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2">↩️ فواتير المرتجعات</h3>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">📄 عدد عمليات الارتجاع:</span>
                <span className="text-slate-100 font-bold">{data.returnsSummary.totalReturnsCount} عملية</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">💰 إجمالي الفلوس الخارجة كمرتجع:</span>
                <span className="text-red-400 font-bold">{data.returnsSummary.totalRefundedAmount.toLocaleString()} ج.م</span>
              </div>
            </div>
          </div>

          {/* 🏆 ثالثاً: جدول ترتيب أداء البائعين والمناديب */}
          <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
            <div className="p-4 border-b border-slate-800 bg-slate-950/20">
              <h2 className="text-sm font-bold text-slate-100">🏆 ترتيب كفاءة وأداء المناديب والبائعين (الأعلى مبيعاً)</h2>
            </div>
            {data.sellersPerformance.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">لا توجد مبيعات مسجلة للبائعين في هذه الفترة.</div>
            ) : (
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-950/40 text-slate-400 font-semibold border-b border-slate-800 text-xs">
                    <th className="p-3"># الترتيب</th>
                    <th className="p-3">اسم البائع / المندوب</th>
                    <th className="p-3">إجمالي قيمة مبيعاته</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300 text-xs">
                  {data.sellersPerformance.map((seller, index) => (
                    <tr key={index} className="hover:bg-slate-800/10 transition-colors">
                      <td className="p-3 font-bold text-slate-500">
                        {index === 0 ? '🥇 الأول' : index === 1 ? '🥈 الثاني' : index === 2 ? '🥉 الثالث' : `${index + 1}`}
                      </td>
                      <td className="p-3 font-bold text-slate-200">{seller.sellerName}</td>
                      <td className="p-3 text-emerald-400 font-bold">{seller.totalSales.toLocaleString()} ج.م</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}