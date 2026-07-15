"use client";

import React, { useState, useEffect } from "react";
import api from "@/services/api";

interface User {
  _id: string;
  name: string;
  username: string;
  role: string;
  baseSalary: number; // 🎯 الحقول الحسابية الجديدة
  advanceBalance: number;
  totalSales: number;
}

export default function EmployeesPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    role: "EMPLOYEE",
    baseSalary: "", // 🎯 حقل المرتب في الفورم
    advanceBalance: "",
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/users");
      setUsers(response.data);
      setError("");
    } catch (err: any) {
      setError(
        err.response?.data?.message || "فشل في تحميل بيانات الموظفين ❌",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openModal = (user: User | null = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name,
        username: user.username,
        password: "",
        role: user.role,
        baseSalary: user.baseSalary ? user.baseSalary.toString() : "0",
        advanceBalance:
          user.advanceBalance !== undefined
            ? user.advanceBalance.toString()
            : "0",
      });
    } else {
      setEditingUser(null);
      setFormData({
        name: "",
        username: "",
        password: "",
        role: "EMPLOYEE",
        baseSalary: "0",
        advanceBalance: "0",
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        baseSalary: Number(formData.baseSalary),
        advanceBalance: Number(formData.advanceBalance),
      };

      if (editingUser) {
        const updateData: any = { ...payload };
        if (!updateData.password) delete updateData.password;
        await api.patch(`/users/${editingUser._id}`, updateData);
      } else {
        if (!formData.password)
          return alert("برجاء كتابة كلمة المرور للموظف الجديد!");
        await api.post("/users", payload);
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || "حدث خطأ أثناء حفظ البيانات!");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`هل أنت متأكد من حذف الموظف "${name}" نهائياً؟`)) {
      try {
        await api.delete(`/users/${id}`);
        fetchUsers();
      } catch (err: any) {
        alert(err.response?.data?.message || "فشل حذف الموظف!");
      }
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            👥 الحسابات المالية للمناديب والموظفين
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            مراقبة المرتبات، إجمالي المبيعات، السُلف، وحساب صافي القبض المستحق
            لكل موظف.
          </p>
        </div>
        <button
          onClick={() => openModal(null)}
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-5 py-2.5 rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-emerald-500/10"
        >
          ➕ إضافة موظف جديد
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-12 text-center text-slate-400 font-medium animate-pulse">
            جاري جلب البيانات المالية للموظفين... 🔄
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            لا يوجد موظفين مسجلين حالياً بالسيستم.
          </div>
        ) : (
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-950/50 text-slate-300 font-semibold border-b border-slate-800 text-sm">
                <th className="p-4">الاسم بالكامل</th>
                <th className="p-4">الصلاحية</th>
                <th className="p-4">المرتب الأساسي</th>
                <th className="p-4">إجمالي المبيعات</th>
                <th className="p-4">رصيد السلف</th>
                <th className="p-4">صافي القبض المستحق</th>
                <th className="p-4 text-center">العمليات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {users.map((user) => {
                const netSalary =
                  (user.baseSalary || 0) +
                  (user.totalSales || 0) -
                  (user.advanceBalance || 0);

                return (
                  <tr
                    key={user._id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="p-4 font-medium text-slate-200">
                      <div>{user.name}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        @{user.username}
                      </div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-md font-semibold text-xs ${
                          user.role === "ADMIN"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : user.role === "CASHIER"
                              ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                              : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                        }`}
                      >
                        {user.role === "ADMIN"
                          ? "أدمن 👑"
                          : user.role === "CASHIER"
                            ? "كاشير 💰"
                            : "مندوب 👥"}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-300">
                      {(user.baseSalary || 0).toLocaleString()} ج.م
                    </td>
                    <td className="p-4 font-bold text-emerald-400">
                      {(user.totalSales || 0).toLocaleString()} ج.م
                    </td>
                    <td className="p-4 font-bold text-red-400">
                      {(user.advanceBalance || 0).toLocaleString()} ج.م
                    </td>
                    <td
                      className={`p-4 font-black text-base ${netSalary >= 0 ? "text-emerald-400" : "text-red-500"}`}
                    >
                      {netSalary.toLocaleString()} ج.م
                    </td>
                    <td className="p-4 text-center space-x-2 space-x-reverse">
                      <button
                        onClick={() => openModal(user)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all text-xs font-medium"
                      >
                        ✏️ تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(user._id, user.name)}
                        className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all text-xs font-medium"
                      >
                        🗑️ حذف
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-100">
              {editingUser
                ? `✏️ تعديل بيانات: ${editingUser.name}`
                : "➕ إضافة موظف جديد للسيستم"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  الاسم بالكامل:
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500 font-medium text-sm"
                  placeholder="محمد خالد..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  اسم المستخدم (Username):
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500 font-mono text-sm"
                  placeholder="khaled_dev"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  كلمة المرور {editingUser && "(اتركها فارغة لعدم التغيير)"}:
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    المرتب الأساسي (ج.م):
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.baseSalary}
                    onChange={(e) =>
                      setFormData({ ...formData, baseSalary: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500 font-bold text-sm"
                    placeholder="4000"
                  />
                </div>

                {/* 🎯 التعديل: حقل تعديل السلفة الجديد */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    رصيد السلف (ج.م):
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.advanceBalance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        advanceBalance: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-red-400 focus:outline-none focus:border-red-500 font-bold text-sm"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  الصلاحية في السيستم:
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                >
                  <option value="EMPLOYEE">MANDOUB / EMPLOYEE (مندوب)</option>
                  <option value="CASHIER">CASHIER (كاشير الخزنة)</option>
                  <option value="ADMIN">ADMIN (المدير العام)</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:bg-slate-800 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-600 transition-colors"
                >
                  {editingUser ? "حفظ التعديلات" : "إضافة الآن"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
