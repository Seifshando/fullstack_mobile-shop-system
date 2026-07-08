"use client";

import { useEffect, useState } from "react";
import api from "@/services/api";
import { getErrorMessage } from "@/utils/error-handler";
import { ProductItem } from "@/types/inventory";

interface UserItem {
  _id: string;
  username: string;
  role?: string;
}

// واجهة السطر المبيوع تشمل السعر القابل للتعديل
interface CustomSaleItemDto {
  productId: string;
  quantity: number;
  price: number; // 👈 السعر المالي المبيع به فعلياً
}

export default function SalesPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const [sellerName, setSellerName] = useState("");
  const [discount, setDiscount] = useState<number>(0);
  const [selectedItems, setSelectedItems] = useState<CustomSaleItemDto[]>([
    { productId: "", quantity: 1, price: 0 },
  ]);

  const fetchPageData = async () => {
    try {
      setLoading(true);
      setError("");
      
      const [productsRes, usersRes] = await Promise.all([
        api.get("/products"),
        api.get("/users").catch(() => ({ data: [] }))
      ]);

      if (Array.isArray(productsRes.data)) {
        setProducts(productsRes.data);
      } else if (productsRes.data && typeof productsRes.data === "object" && "data" in productsRes.data && Array.isArray(productsRes.data.data)) {
        setProducts(productsRes.data.data as ProductItem[]);
      } else {
        setProducts([]);
      }

      if (Array.isArray(usersRes.data)) {
        setUsers(usersRes.data);
      } else if (usersRes.data && typeof usersRes.data === "object" && "data" in usersRes.data && Array.isArray(usersRes.data.data)) {
        setUsers(usersRes.data.data as UserItem[]);
      } else {
        setUsers([]);
      }

    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, []);

  const handleAddItemRow = () => {
    setSelectedItems([...selectedItems, { productId: "", quantity: 1, price: 0 }]);
  };

  const handleRemoveItemRow = (index: number) => {
    const updated = selectedItems.filter((_, i) => i !== index);
    setSelectedItems(updated);
  };

  const handleItemChange = (index: number, fields: Partial<CustomSaleItemDto>) => {
    const updated = [...selectedItems];
    updated[index] = { ...updated[index], ...fields };
    setSelectedItems(updated);
  };

  // عند اختيار المنتج يتم سحب سعره الأصلي كقيمة مبدئية
  const handleProductSelect = (index: number, prodId: string) => {
    const prod = products.find((p) => p._id === prodId);
    const updated = [...selectedItems];
    updated[index] = {
      ...updated[index],
      productId: prodId,
      price: prod ? prod.sellingPrice : 0,
    };
    setSelectedItems(updated);
  };

  const calculateLiveTotal = () => {
    return selectedItems.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);
  };

  const totalAmount = calculateLiveTotal();
  const finalAmount = Math.max(0, totalAmount - discount);

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError("");
    setSuccess("");

    if (selectedItems.some((item) => !item.productId)) {
      setError("يرجى تحديد المنتج في جميع الأسطر المضافة!");
      setSubmitLoading(false);
      return;
    }

    if (!sellerName) {
      setError("يرجى تحديد اسم الكاشير / البائع المسؤول عن الفاتورة!");
      setSubmitLoading(false);
      return;
    }

    const payload = {
      items: selectedItems, 
      discount,
      sellerName: sellerName,
    };

    try {
      await api.post("/sales", payload);
      setSuccess("🚀 تم تسجيل الفاتورة بنجاح وتحديث الستوك!");
      setSelectedItems([{ productId: "", quantity: 1, price: 0 }]);
      setDiscount(0);
      setSellerName("");
      await fetchPageData();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">
          🛒 نقطة البيع وتوليد الفواتير
        </h1>
        <p className="text-sm text-slate-400">
          تسجيل عمليات مبيعات جديدة مع إمكانية تعديل سعر البيع مباشرة لكل حركة.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm">
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-emerald-400 text-sm">
          ✅ {success}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400 animate-pulse">
          جاري جلب الستوك والموظفين المتاحين... 🔄
        </div>
      ) : (
        <form onSubmit={handleInvoiceSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">📦 محتويات الفاتورة</h3>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
              >
                ➕ إضافة منتج آخر
              </button>
            </div>

            {selectedItems.map((item, index) => {
              const currentProduct = products.find((p) => p._id === item.productId);
              return (
                <div key={index} className="flex flex-col sm:flex-row items-end gap-3 bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                  <div className="flex-1 w-full">
                    <label className="block text-xs text-slate-400 mb-1">الهاتف / المنتج</label>
                    <select
                      required
                      value={item.productId}
                      onChange={(e) => handleProductSelect(index, e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">-- اختر من الستوك المتاح --</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id} disabled={p.quantity <= 0}>
                          {p.name} (المتاح: {p.quantity} - الافتراضي: {p.sellingPrice.toLocaleString("ar-EG")} ج.م)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* حقل السعر الجديد القابل للتعديل */}
                  <div className="w-full sm:w-32">
                    <label className="block text-xs text-slate-400 mb-1">سعر البيع (ج.م)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      disabled={!item.productId}
                      value={item.price || ""}
                      onChange={(e) => handleItemChange(index, { price: Number(e.target.value) })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 font-bold text-center text-emerald-400"
                    />
                  </div>

                  <div className="w-full sm:w-24">
                    <label className="block text-xs text-slate-400 mb-1">الكمية</label>
                    <input
                      type="number"
                      required
                      min="1"
                      disabled={!item.productId}
                      max={currentProduct?.quantity}
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, { quantity: Number(e.target.value) })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 text-center"
                    />
                  </div>

                  <div className="w-full sm:w-28 text-left sm:text-right pb-2 shrink-0">
                    <span className="block text-xs text-slate-500">إجمالي القطع</span>
                    <span className="text-sm font-semibold text-slate-300">
                      {(item.price * item.quantity).toLocaleString("ar-EG")} ج.م
                    </span>
                  </div>

                  {selectedItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItemRow(index)}
                      className="text-red-400 hover:text-red-300 p-2.5 mb-0.5 rounded-lg bg-red-500/5 hover:bg-red-500/10 transition-colors"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit space-y-6">
            <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">🧾 خلاصة الفاتورة</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">اسم البائع / الكاشير المسؤول</label>
                <select
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- اختر اسم الكاشير الحالي --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u.username}>
                      {u.username} {u.role ? `(${u.role})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">قيمة الخصم المباشر (ج.م)</label>
                <input
                  type="number"
                  min="0"
                  max={totalAmount}
                  value={discount || ""}
                  onChange={(e) => setDiscount(Math.min(Number(e.target.value), totalAmount))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>إجمالي المنتجات:</span>
                <span>{totalAmount.toLocaleString("ar-EG")} ج.م</span>
              </div>
              <div className="flex justify-between text-red-400">
                <span>الخصم الممنوح:</span>
                <span>- {discount.toLocaleString("ar-EG")} ج.م</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-emerald-400 pt-2 border-t border-dashed border-slate-800">
                <span>الصافي النهائي:</span>
                <span>{finalAmount.toLocaleString("ar-EG")} ج.م</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitLoading || totalAmount === 0 || discount > totalAmount || !sellerName}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold py-3 px-4 rounded-xl text-sm transition-colors shadow-lg flex items-center justify-center gap-2"
            >
              {submitLoading ? "جاري حفظ الفاتورة... 🔄" : "🚀 تأكيد البيع وطباعة الفاتورة"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}