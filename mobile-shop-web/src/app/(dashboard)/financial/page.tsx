"use client";

import React, { useState, useEffect } from "react";
import api from "@/services/api";

interface Transaction {
  _id: string;
  type: "CASH_IN" | "CASH_OUT";
  category:
    | "SALES"
    | "SUPPLIER_PAYMENT"
    | "ADVANCE_PAYMENT"
    | "EXPENSES"
    | "EXTERNAL_DEPOSIT"
    | "GENERAL_EXPENSE";
  amount: number;
  reason: string;
  source?: string;
  performedById: { _id: string; name: string; username: string };
  beneficiaryId?: { _id: string; name: string; username: string };
  createdAt: string;
}

interface Employee {
  _id: string;
  name: string;
  role: string;
}

interface ReportData {
  period: { startDate: string | null; endDate: string | null };
  summary: {
    totalSales: number;
    totalExternalDeposits: number;
    totalAdvances: number;
    totalGeneralExpenses: number;
    totalCashOut: number;
    netCashMovement: number;
    transactionsCount: number;
  };
  transactions: Transaction[];
}

const SOURCE_OPTIONS = ["نقدي", "انستاباي", "فودافون كاش", "تحويل بنكي", "أخرى"];

export default function FinancialPage() {
  const [history, setHistory] = useState<Transaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isCashInOpen, setIsCashInOpen] = useState(false);
  const [isCashOutOpen, setIsCashOutOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Cash-In form
  const [cashInData, setCashInData] = useState({
    amount: "",
    reason: "",
    source: "نقدي",
  });

  // Cash-Out form (موحّد لسلفة أو مصروف عام)
  const [cashOutType, setCashOutType] = useState<"ADVANCE" | "EXPENSE">("ADVANCE");
  const [cashOutData, setCashOutData] = useState({
    employeeId: "",
    amount: "",
    reason: "",
  });

  // Edit form
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editSource, setEditSource] = useState("");

  // Report / الجرد
  const [reportPeriod, setReportPeriod] = useState<
    "daily" | "weekly" | "monthly" | "custom"
  >("daily");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [historyRes, usersRes] = await Promise.all([
        api.get("/financial/history"),
        api.get("/users"),
      ]);
      setHistory(historyRes.data);
      setEmployees(usersRes.data);
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل في تحميل بيانات الخزنة! ❌");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ================= Cash-In =================
  const handleCashInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/financial/cash-in", {
        amount: Number(cashInData.amount),
        reason: cashInData.reason,
        source: cashInData.source,
      });
      setIsCashInOpen(false);
      setCashInData({ amount: "", reason: "", source: "نقدي" });
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل تسجيل الإيداع!");
    }
  };

  // ================= Cash-Out (سلفة أو مصروف عام) =================
  const handleCashOutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (cashOutType === "ADVANCE") {
        if (!cashOutData.employeeId) return alert("برجاء اختيار الموظف أولاً!");
        await api.post("/financial/advance", {
          employeeId: cashOutData.employeeId,
          amount: Number(cashOutData.amount),
          reason: cashOutData.reason,
        });
      } else {
        await api.post("/financial/expense", {
          amount: Number(cashOutData.amount),
          reason: cashOutData.reason,
        });
      }
      setIsCashOutOpen(false);
      setCashOutData({ employeeId: "", amount: "", reason: "" });
      setCashOutType("ADVANCE");
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل تسجيل عملية الصرف!");
    }
  };

  // ================= Delete =================
  const handleDelete = async (txId: string) => {
    if (confirm("هل أنت متأكد من إلغاء هذه الحركة نهائياً؟")) {
      try {
        await api.delete(`/financial/transaction/${txId}`);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || "فشل إلغاء الحركة!");
      }
    }
  };

  // ================= Edit =================
  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setEditAmount(tx.amount ? tx.amount.toString() : "0");
    setEditReason(tx.reason || "");
    setEditSource(tx.source || "");
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    try {
      await api.patch(`/financial/transaction/${editingTx._id}`, {
        amount: Number(editAmount),
        reason: editReason,
        ...(editingTx.type === "CASH_IN" ? { source: editSource } : {}),
      });
      setIsEditOpen(false);
      setEditingTx(null);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل في تعديل الحركة!");
    }
  };

  // ================= الجرد =================
  const getPeriodRange = (period: "daily" | "weekly" | "monthly") => {
    const now = new Date();
    const end = new Date(now);
    let start = new Date(now);

    if (period === "weekly") {
      start.setDate(now.getDate() - 6);
    } else if (period === "monthly") {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const format = (d: Date) => d.toISOString().split("T")[0];
    return { startDate: format(start), endDate: format(end) };
  };

  const fetchReport = async (startDate?: string, endDate?: string) => {
    try {
      setReportLoading(true);
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await api.get("/financial/report", { params });
      setReportData(res.data);
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل في تحميل تقرير الجرد!");
    } finally {
      setReportLoading(false);
    }
  };

  const handlePeriodClick = (period: "daily" | "weekly" | "monthly" | "custom") => {
    setReportPeriod(period);
    if (period === "custom") {
      setReportData(null);
      return;
    }
    const { startDate, endDate } = getPeriodRange(period);
    fetchReport(startDate, endDate);
  };

  const handleCustomReport = () => {
    if (!customStart || !customEnd) return alert("برجاء اختيار بداية ونهاية الفترة!");
    fetchReport(customStart, customEnd);
  };

  const openReportPanel = () => {
    setIsReportOpen(true);
    setReportPeriod("daily");
    const { startDate, endDate } = getPeriodRange("daily");
    fetchReport(startDate, endDate);
  };

  const totalCash = history.reduce((acc, curr) => {
    return curr.type === "CASH_IN" ? acc + curr.amount : acc - curr.amount;
  }, 0);

  // عرض خانة "المستفيد / المصدر" حسب نوع الحركة
  const renderBeneficiaryCell = (tx: Transaction) => {
    if (tx.category === "ADVANCE_PAYMENT") {
      return `👤 ${tx.beneficiaryId?.name || "موظف"}`;
    }
    if (tx.category === "GENERAL_EXPENSE") {
      return "🧾 مصروف عام";
    }
    if (tx.type === "CASH_IN") {
      return `💳 ${tx.source || "نقدي"}`;
    }
    return "ــ";
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* الـ Upper Dashboard Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <span className="text-slate-400 text-sm font-medium">
            💰 رصيد الخزنة الحالي (كاش)
          </span>
          <span
            className={`text-3xl font-black mt-2 ${totalCash >= 0 ? "text-emerald-400" : "text-red-400"}`}
          >
            {totalCash.toLocaleString()} ج.م
          </span>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg flex items-center justify-center">
          <button
            onClick={() => setIsCashInOpen(true)}
            className="w-full h-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 text-base shadow-md shadow-emerald-500/10"
          >
            💰 تسجيل إيداع كاش (Cash-In)
          </button>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg flex items-center justify-center">
          <button
            onClick={() => setIsCashOutOpen(true)}
            className="w-full h-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 text-base shadow-md shadow-amber-500/10"
          >
            💸 صرف من الخزنة (Cash-Out)
          </button>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg flex items-center justify-center">
          <button
            onClick={openReportPanel}
            className="w-full h-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 text-base shadow-md shadow-indigo-500/10"
          >
            📋 الجرد (يومي / أسبوعي / شهري)
          </button>
        </div>
      </div>

      {/* جدول كشف حساب الخزنة */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
        <div className="p-5 border-b border-slate-800 bg-slate-950/30">
          <h2 className="text-lg font-bold text-slate-100">
            📜 سجل حركات الخزنة والمالية
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مراقبة حية لجميع الإيداعات والمصاريف والعمليات المالية الصادرة والواردة.
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 animate-pulse">
            جاري جلب كشف الحساب المالي... 🔄
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            الخزنة فارغة، لم يتم تسجيل أي حركات مالية بعد.
          </div>
        ) : (
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-950/50 text-slate-300 font-semibold border-b border-slate-800 text-xs uppercase tracking-wider">
                <th className="p-4">التاريخ والوقت</th>
                <th className="p-4">نوع الحركة</th>
                <th className="p-4">المبلغ</th>
                <th className="p-4">المسؤول عن الحركة</th>
                <th className="p-4">المستفيد / المصدر</th>
                <th className="p-4">السبب / البيان</th>
                <th className="p-4 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {history.map((tx) => (
                <tr key={tx._id} className="hover:bg-slate-800/20 transition-colors">
                  <td className="p-4 text-xs font-mono text-slate-400">
                    {new Date(tx.createdAt).toLocaleString("ar-EG")}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-md font-bold text-xs ${
                        tx.type === "CASH_IN"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-red-500/10 text-red-400 border border-red-500/20"
                      }`}
                    >
                      {tx.type === "CASH_IN" ? "إيداع 📥" : "صرف 📤"}
                    </span>
                  </td>
                  <td
                    className={`p-4 font-bold ${tx.type === "CASH_IN" ? "text-emerald-400" : "text-red-400"}`}
                  >
                    {tx.type === "CASH_IN" ? "+" : "-"}
                    {tx.amount.toLocaleString()} ج.م
                  </td>
                  <td className="p-4 text-slate-200">
                    {tx.performedById?.name || "غير معروف"}
                  </td>
                  <td className="p-4 text-slate-400">{renderBeneficiaryCell(tx)}</td>
                  <td className="p-4 text-xs text-slate-400 max-w-xs truncate">
                    {tx.reason || "بدون بيان"}
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleOpenEdit(tx)}
                      className="text-indigo-400 hover:text-white ml-3 transition-colors"
                      title="تعديل"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(tx._id)}
                      className="text-red-400 hover:text-white transition-colors"
                      title="حذف الحركة"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 📥 Modal: تسجيل إيداع كاش */}
      {isCashInOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-emerald-400">
              📥 تسجيل حركة إيداع (تغذية الخزنة)
            </h2>
            <form onSubmit={handleCashInSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  المبلغ المودع (ج.م):
                </label>
                <input
                  type="number"
                  required
                  value={cashInData.amount}
                  onChange={(e) =>
                    setCashInData({ ...cashInData, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 font-bold focus:border-emerald-500 text-sm"
                  placeholder="5000"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  مصدر الإيداع:
                </label>
                <select
                  value={cashInData.source}
                  onChange={(e) =>
                    setCashInData({ ...cashInData, source: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-emerald-500"
                >
                  {SOURCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  البيان / سبب الإيداع:
                </label>
                <textarea
                  required
                  value={cashInData.reason}
                  onChange={(e) =>
                    setCashInData({ ...cashInData, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-emerald-500 h-20 resize-none"
                  placeholder="فلوس محولة انستاباي من العميل فلان..."
                />
              </div>
              <div className="flex gap-2 justify-end pt-2 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setIsCashInOpen(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 rounded-lg hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-600"
                >
                  تأكيد الإيداع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 💸 Modal: صرف من الخزنة (سلفة أو مصروف عام) */}
      {isCashOutOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-amber-400">💸 صرف من الخزنة</h2>

            {/* اختيار نوع الصرف */}
            <div className="flex gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setCashOutType("ADVANCE")}
                className={`flex-1 py-2 rounded-md text-sm font-bold transition-colors ${
                  cashOutType === "ADVANCE"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                👤 سلفة لموظف
              </button>
              <button
                type="button"
                onClick={() => setCashOutType("EXPENSE")}
                className={`flex-1 py-2 rounded-md text-sm font-bold transition-colors ${
                  cashOutType === "EXPENSE"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                🧾 مصروف عام
              </button>
            </div>

            <form onSubmit={handleCashOutSubmit} className="space-y-4">
              {cashOutType === "ADVANCE" && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    اختر الموظف / المندوب:
                  </label>
                  <select
                    required
                    value={cashOutData.employeeId}
                    onChange={(e) =>
                      setCashOutData({ ...cashOutData, employeeId: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-amber-500"
                  >
                    <option value="">-- اضغط لاختيار الموظف من السيستم --</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {cashOutType === "ADVANCE" ? "قيمة السلفة (ج.م):" : "قيمة المصروف (ج.م):"}
                </label>
                <input
                  type="number"
                  required
                  value={cashOutData.amount}
                  onChange={(e) =>
                    setCashOutData({ ...cashOutData, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 font-bold focus:border-amber-500 text-sm"
                  placeholder="500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {cashOutType === "ADVANCE" ? "سبب السلفة / ملاحظات:" : "سبب الصرف / ملاحظات:"}
                </label>
                <textarea
                  required
                  value={cashOutData.reason}
                  onChange={(e) =>
                    setCashOutData({ ...cashOutData, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-amber-500 h-20 resize-none"
                  placeholder={
                    cashOutType === "ADVANCE"
                      ? "سلفة طارئة لحساب مصاريف انتقالات المندوب..."
                      : "فاتورة كهرباء المحل / إيجار / صيانة..."
                  }
                />
              </div>
              <div className="flex gap-2 justify-end pt-2 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setIsCashOutOpen(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 rounded-lg hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-600"
                >
                  تأكيد الصرف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✏️ Modal: تعديل حركة */}
      {isEditOpen && editingTx && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-indigo-400">
              ✏️ تعديل الحركة المالية
            </h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  المبلغ (ج.م):
                </label>
                <input
                  type="number"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 font-bold focus:border-indigo-500 text-sm"
                />
              </div>

              {editingTx.type === "CASH_IN" && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    مصدر الإيداع:
                  </label>
                  <select
                    value={editSource}
                    onChange={(e) => setEditSource(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-indigo-500"
                  >
                    {SOURCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  السبب / البيان:
                </label>
                <textarea
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-indigo-500 h-20 resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 rounded-lg hover:bg-slate-800 text-sm"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 text-sm"
                >
                  حفظ التعديل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📋 Modal: الجرد */}
      {isReportOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-3xl rounded-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-indigo-400">📋 جرد الخزنة</h2>
              <button
                onClick={() => setIsReportOpen(false)}
                className="text-slate-400 hover:text-white text-xl"
              >
                ✕
              </button>
            </div>

            {/* أزرار اختيار الفترة */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: "daily", label: "يومي" },
                { key: "weekly", label: "أسبوعي (آخر 7 أيام)" },
                { key: "monthly", label: "شهري (من أول الشهر)" },
                { key: "custom", label: "فترة مخصصة" },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => handlePeriodClick(p.key as any)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                    reportPeriod === p.key
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* فترة مخصصة */}
            {reportPeriod === "custom" && (
              <div className="flex flex-wrap items-end gap-3 bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">من:</label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">إلى:</label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-100 text-sm"
                  />
                </div>
                <button
                  onClick={handleCustomReport}
                  className="bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  عرض التقرير 🔍
                </button>
              </div>
            )}

            {reportLoading ? (
              <div className="p-12 text-center text-slate-400 animate-pulse">
                جاري تجهيز الجرد... 🔄
              </div>
            ) : reportData ? (
              <>
                {/* ملخص الجرد */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400 block">🛍️ إجمالي المبيعات</span>
                    <span className="text-lg font-black text-slate-100">
                      {reportData.summary.totalSales.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400 block">📥 إيداعات خارجية</span>
                    <span className="text-lg font-black text-emerald-400">
                      +{reportData.summary.totalExternalDeposits.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400 block">👤 سلف الموظفين</span>
                    <span className="text-lg font-black text-amber-400">
                      -{reportData.summary.totalAdvances.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400 block">🧾 مصاريف عامة</span>
                    <span className="text-lg font-black text-amber-400">
                      -{reportData.summary.totalGeneralExpenses.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                    <span className="text-xs text-slate-400 block">📤 إجمالي الصرف</span>
                    <span className="text-lg font-black text-red-400">
                      -{reportData.summary.totalCashOut.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/50 p-4 rounded-xl border border-indigo-500/30">
                    <span className="text-xs text-slate-400 block">📊 صافي حركة الكاش</span>
                    <span
                      className={`text-lg font-black ${reportData.summary.netCashMovement >= 0 ? "text-emerald-400" : "text-red-400"}`}
                    >
                      {reportData.summary.netCashMovement.toLocaleString()} ج.م
                    </span>
                  </div>
                </div>

                {/* جدول حركات الفترة */}
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <div className="p-3 bg-slate-950/40 text-xs text-slate-400">
                    عدد الحركات في الفترة: {reportData.summary.transactionsCount}
                  </div>
                  {reportData.transactions.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-sm">
                      لا توجد حركات في هذه الفترة.
                    </div>
                  ) : (
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                          <th className="p-3">التاريخ</th>
                          <th className="p-3">النوع</th>
                          <th className="p-3">المبلغ</th>
                          <th className="p-3">البيان</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-slate-300">
                        {reportData.transactions.map((tx) => (
                          <tr key={tx._id}>
                            <td className="p-3 font-mono text-slate-500">
                              {new Date(tx.createdAt).toLocaleString("ar-EG")}
                            </td>
                            <td className="p-3">
                              {tx.type === "CASH_IN" ? "إيداع 📥" : "صرف 📤"}
                            </td>
                            <td
                              className={`p-3 font-bold ${tx.type === "CASH_IN" ? "text-emerald-400" : "text-red-400"}`}
                            >
                              {tx.type === "CASH_IN" ? "+" : "-"}
                              {tx.amount.toLocaleString()} ج.م
                            </td>
                            <td className="p-3 text-slate-400 max-w-xs truncate">
                              {tx.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-slate-500 text-sm">
                اختر فترة عشان تعرض تقرير الجرد.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}