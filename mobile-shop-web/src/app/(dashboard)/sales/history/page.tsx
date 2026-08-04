"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import { getErrorMessage } from "@/utils/error-handler";

export interface InvoiceItem {
  _id: string;
  invoiceNumber: string;
  createdAt: string;
  clientName?: string;
  salesPerson: string;
  sellerName?: string;
  // تحديث الـ interface ليتطابق مع الـ items المرسلة من الباكيند
  items: Array<{
    _id: string;
    productId: any; // قد يأتي string أو Object مليء بالبيانات
    productName?: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  discount: number;
  finalAmount: number;
}

export default function SalesHistoryPage() {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // فلاتر التاريخ
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/sales");
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];
      setInvoices(data);
      setFilteredInvoices(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  // 🔍 دالة الفلترة وتطبيق الجرد الزمني
  const handleSearch = () => {
    if (!startDate && !endDate) {
      setFilteredInvoices(invoices);
      return;
    }

    const filtered = invoices.filter((invoice) => {
      const invoiceDate = new Date(invoice.createdAt).setHours(0, 0, 0, 0);
      const start = startDate ? new Date(startDate).setHours(0, 0, 0, 0) : null;
      const end = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : null;

      if (start && end) return invoiceDate >= start && invoiceDate <= end;
      if (start) return invoiceDate >= start;
      if (end) return invoiceDate <= end;
      return true;
    });

    setFilteredInvoices(filtered);
  };

  // 🧹 تصفير الفلتر
  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    setFilteredInvoices(invoices);
  };

  // ⚡ فلاتر سريعة (اليوم، الأسبوع، الشهر)
  const applyQuickFilter = (type: "today" | "week" | "month") => {
    const now = new Date();
    let start = new Date();

    if (type === "today") {
      start.setHours(0, 0, 0, 0);
    } else if (type === "week") {
      start.setDate(now.getDate() - 7);
    } else if (type === "month") {
      start.setMonth(now.getMonth() - 1);
    }

    const startStr = start.toISOString().split("T")[0];
    const endStr = now.toISOString().split("T")[0];

    setStartDate(startStr);
    setEndDate(endStr);

    const filtered = invoices.filter((invoice) => {
      const invoiceDate = new Date(invoice.createdAt).getTime();
      return invoiceDate >= start.getTime() && invoiceDate <= now.getTime();
    });

    setFilteredInvoices(filtered);
  };

  // 🗑️ دالة إلغاء وحذف الفاتورة وتحديث الواجهة
  const handleDeleteInvoice = async (invoiceId: string) => {
    if (
      !window.confirm(
        "هل أنت متأكد من رغبتك في إلغاء وحذف هذه الفاتورة تماماً؟",
      )
    )
      return;

    try {
      setLoading(true);
      setError("");
      await api.delete(`/sales/${invoiceId}`);

      const updatedInvoices = invoices.filter((inv) => inv._id !== invoiceId);
      setInvoices(updatedInvoices);
      setFilteredInvoices(
        filteredInvoices.filter((inv) => inv._id !== invoiceId),
      );

      alert("تم إلغاء وحذف الفاتورة بنجاح! 🎉");
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // 💰 حساب إجمالي مبيعات الفترة المحددة
  const totalSalesOfPeriod = filteredInvoices.reduce(
    (sum, inv) => sum + (inv.finalAmount || 0),
    0,
  );

  // 📱 حساب إجمالي الأجهزة المباعة بأمان تام لمنع أي كراش
  const totalDevicesSold = filteredInvoices.reduce(
    (sum, inv) =>
      sum +
      (inv.items?.reduce(
        (pSum: number, p: any) => pSum + (p.quantity || 0),
        0,
      ) || 0),
    0,
  );

  return (
    <div className="space-y-6" dir="rtl">
      {/* الهيدر */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">
          📜 سجل الفواتير والمبيعات
        </h1>
        <p className="text-sm text-slate-400">
          مراقبة الفواتير الصادرة، وتتبع الكاشيرية، وعمل الجرد الدوري للمحل.
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* 🛠️ قسم الفلاتر والجرد الزمني */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
          🔍 محرك الجرد والبحث الزمني
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              من تاريخ
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              إلى تاريخ
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSearch}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-4 rounded-lg text-sm transition-colors"
            >
              تطبيق الفلتر 📊
            </button>
            <button
              onClick={handleReset}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-3 rounded-lg text-sm transition-colors"
              title="إعادة تعيين"
            >
              🔄
            </button>
          </div>

          {/* أزرار سريعة */}
          <div className="flex gap-2 justify-end sm:justify-start">
            <button
              onClick={() => applyQuickFilter("today")}
              className="bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 py-2 px-3 rounded-md border border-slate-700"
            >
              جرد اليوم
            </button>
            <button
              onClick={() => applyQuickFilter("week")}
              className="bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 py-2 px-3 rounded-md border border-slate-700"
            >
              آخر 7 أيام
            </button>
            <button
              onClick={() => applyQuickFilter("month")}
              className="bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 py-2 px-3 rounded-md border border-slate-700"
            >
              آخر 30 يوم
            </button>
          </div>
        </div>
      </div>

      {/* 📊 كروت ملخص الجرد */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400">
              إجمالي دخل المبيعات (للفترة المحددة)
            </p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">
              {totalSalesOfPeriod.toLocaleString("ar-EG")} ج.م
            </h3>
          </div>
          <span className="text-2xl bg-emerald-500/10 p-3 rounded-lg">💰</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400">
              إجمالي الأجهزة المباعة (للفترة المحددة)
            </p>
            <h3 className="text-2xl font-black text-amber-400 mt-1">
              {totalDevicesSold} قطعة
            </h3>
          </div>
          <span className="text-2xl bg-amber-500/10 p-3 rounded-lg">📱</span>
        </div>
      </div>

      {/* جدول الفواتير */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">
          جاري تحميل الفواتير...
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
          لا توجد فواتير صادرة في الفترة الزمنية المحددة! 📭
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-800/50 border-b border-slate-800 text-slate-400 text-sm">
                  <th className="p-4 font-semibold">رقم الفاتورة</th>
                  <th className="p-4 font-semibold">التاريخ</th>
                  <th className="p-4 font-semibold">اسم البائع</th>
                  <th className="p-4 font-semibold">المنتجات المباعة</th>
                  <th className="p-4 font-semibold">الإجمالي</th>
                  <th className="p-4 font-semibold">الخصم</th>
                  <th className="p-4 font-semibold">الصافي النهائي</th>
                  <th className="p-4 font-semibold text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm text-slate-300">
                {filteredInvoices.map((invoice) => (
                  <tr
                    key={invoice._id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="p-4 font-mono text-emerald-400 font-bold">
                      {invoice.invoiceNumber}
                    </td>
                    <td className="p-4 text-xs text-slate-400">
                      {new Date(invoice.createdAt).toLocaleDateString("ar-EG", {
                        day: "numeric",
                        month: "long",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="p-4">
                      {invoice.sellerName || invoice.salesPerson || "غير معروف"}
                    </td>

                    {/* تأمين استخراج اسم المنتج والكود بشكل آمن تماماً يمنع كراش الـ Substring أو الـ Object */}
                    <td className="p-4 text-xs text-slate-400 max-w-xs truncate">
                      {invoice.items && invoice.items.length > 0
                        ? invoice.items
                            .map((p: any) => {
                              let productName = "منتج ممسوح من المخزن";
                              let productCode = "";

                              if (p.productId) {
                                if (typeof p.productId === "object") {
                                  productName = p.productId.name || productName;
                                  productCode = p.productId._id
                                    ? `[كود: ${String(p.productId._id).substring(0, 6)}...] `
                                    : "";
                                } else if (typeof p.productId === "string") {
                                  productCode = `[كود: ${p.productId.substring(0, 6)}...] `;
                                }
                              }

                              if (p.productName) {
                                productName = p.productName;
                              }

                              return `${productCode}${productName} (${p.quantity || 0} قطع)`;
                            })
                            .join(" ، ")
                        : "لا توجد منتجات"}
                    </td>

                    <td className="p-4">
                      {invoice.totalAmount?.toLocaleString("ar-EG") || 0} ج.م
                    </td>
                    <td className="p-4 text-red-400">
                      {invoice.discount > 0
                        ? `${invoice.discount.toLocaleString("ar-EG")} ج.م`
                        : "-"}
                    </td>
                    <td className="p-4 text-emerald-400 font-bold">
                      {invoice.finalAmount?.toLocaleString("ar-EG") || 0} ج.م
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleDeleteInvoice(invoice._id)}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-md text-xs transition-colors"
                      >
                        🗑️ إلغاء وحذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
