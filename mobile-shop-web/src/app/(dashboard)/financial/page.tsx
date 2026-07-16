"use client";

import React, { useState, useEffect } from "react";
import api from "@/services/api";

interface Transaction {
  _id: string;
  type: "CASH_IN" | "CASH_OUT";
  category: string;
  amount: number;
  reason: string;
  performedById: { _id: string; name: string; username: string };
  beneficiaryId?: { _id: string; name: string; username: string };
  createdAt: string;
}

interface Employee {
  _id: string;
  name: string;
  role: string;
}

export default function FinancialPage() {
  const [history, setHistory] = useState<Transaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // حالات الـ Modals
  const [isCashInOpen, setIsCashInOpen] = useState(false);
  const [isAdvanceOpen, setIsAdvanceOpen] = useState(false);

  // بيانات الفورم للإيداع
  const [cashInData, setCashInData] = useState({ amount: "", reason: "" });

  // بيانات الفورم للسلف
  const [advanceData, setAdvanceData] = useState({
    employeeId: "",
    amount: "",
    reason: "",
  });

  // حالات التعديل
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState("");

  // 1. جلب سجل الخزنة والموظفين
  const fetchData = async () => {
    try {
      setLoading(true);
      const [historyRes, usersRes] = await Promise.all([
        api.get("/financial/history"),
        api.get("/users"), // بنجيب الموظفين عشان نختار منهم في السلف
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

  // 2. تنفيذ عملية الإيداع الكاش
  const handleCashInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/financial/cash-in", {
        amount: Number(cashInData.amount),
        reason: cashInData.reason,
      });
      setIsCashInOpen(false);
      setCashInData({ amount: "", reason: "" });
      fetchData(); // ريفريش للجدول والبالانس
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل تسجيل الإيداع!");
    }
  };

  // 3. تنفيذ عملية صرف السلفة
  const handleAdvanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!advanceData.employeeId) return alert("برجاء اختيار الموظف أولاً!");
    try {
      await api.post("/financial/advance", {
        employeeId: advanceData.employeeId,
        amount: Number(advanceData.amount),
        reason: advanceData.reason,
      });
      setIsAdvanceOpen(false);
      setAdvanceData({ employeeId: "", amount: "", reason: "" });
      fetchData(); // ريفريش
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل تسجيل السلفة!");
    }
  };

  // 1. إضافة دالة الحذف
  const handleDelete = async (txId: string) => {
    if (confirm("هل أنت متأكد من إلغاء هذه الحركة نهائياً؟")) {
      await api.delete(`/financial/transaction/${txId}`);
      fetchData();
    }
  };

  // دالة فتح نافذة التعديل وتجهيز البيانات
  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx); // حفظ الحركة اللي هنعدلها
    setEditAmount(tx.amount.toString()); // وضع الرقم القديم في الـ Input
    setIsEditOpen(true); // فتح النافذة
  };

  // دالة إرسال التعديل للباك اند
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;

    try {
      // إرسال الطلب للباك اند (تأكد إن الـ Route متوافق مع الباك اند عندك)
      await api.patch(`/financial/transaction/${editingTx._id}`, { 
        newAmount: Number(editAmount) 
      });
      
      setIsEditOpen(false); // قفل النافذة
      setEditingTx(null); // تفريغ الحركة
      fetchData(); // تحديث الجدول والرصيد
    } catch (err: any) {
      alert(err.response?.data?.message || "فشل في تعديل الحركة!");
    }
  };

  // حساب إجمالي كاش الخزنة الحالي يدوياً سريعا للعرض
  const totalCash = history.reduce((acc, curr) => {
    return curr.type === "CASH_IN" ? acc + curr.amount : acc - curr.amount;
  }, 0);

 return (
    <div className="space-y-6" dir="rtl">
      {/* الـ Upper Dashboard Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* كارت رصيد الخزنة الحالي */}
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

        {/* أزرار العمليات السريعة */}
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
            onClick={() => setIsAdvanceOpen(true)}
            className="w-full h-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 text-base shadow-md shadow-amber-500/10"
          >
            💸 صرف سلفة لموظف (Cash-Out)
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
                <th className="p-4">المستفيد</th>
                <th className="p-4">السبب / البيان</th>
                <th className="p-4 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {history.map((tx) => (
                <tr
                  key={tx._id}
                  className="hover:bg-slate-800/20 transition-colors"
                >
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
                  <td className="p-4 text-slate-400">
                    {tx.category === "ADVANCE_PAYMENT"
                      ? `👤 ${tx.beneficiaryId?.name || "موظف"}`
                      : "ــ"}
                  </td>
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

      {/* 📥 الـ Modal الخاص بالإيداع كاش */}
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
                  البيان / سبب الإيداع:
                </label>
                <textarea
                  required
                  value={cashInData.reason}
                  onChange={(e) =>
                    setCashInData({ ...cashInData, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-emerald-500 h-20 resize-none"
                  placeholder="مبيعات وردية الصباح أو عهدة مستردة..."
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

      {/* 💸 الـ Modal الخاص بصرف السلفة */}
      {isAdvanceOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-amber-400">
              💸 صرف وتسجيل سلفة جديدة على موظف
            </h2>
            <form onSubmit={handleAdvanceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  اختر الموظف / المندوب:
                </label>
                <select
                  required
                  value={advanceData.employeeId}
                  onChange={(e) =>
                    setAdvanceData({ ...advanceData, employeeId: e.target.value })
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
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  قيمة السلفة (ج.م):
                </label>
                <input
                  type="number"
                  required
                  value={advanceData.amount}
                  onChange={(e) =>
                    setAdvanceData({ ...advanceData, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 font-bold focus:border-amber-500 text-sm"
                  placeholder="500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  سبب السلفة / ملاحظات:
                </label>
                <textarea
                  required
                  value={advanceData.reason}
                  onChange={(e) =>
                    setAdvanceData({ ...advanceData, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 text-sm focus:border-amber-500 h-20 resize-none"
                  placeholder="سلفة طارئة لحساب مصاريف انتقالات المندوب..."
                />
              </div>
              <div className="flex gap-2 justify-end pt-2 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setIsAdvanceOpen(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 rounded-lg hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-600"
                >
                  تأكيد صرف السلفة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✏️ المودال الخاص بتعديل المبلغ */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-indigo-400">
              ✏️ تعديل قيمة الحركة المالية
            </h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  المبلغ الجديد (ج.م):
                </label>
                <input
                  type="number"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 font-bold focus:border-indigo-500 text-sm"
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
    </div>
  );
}
