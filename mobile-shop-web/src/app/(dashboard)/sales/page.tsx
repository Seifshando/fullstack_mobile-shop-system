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

interface CustomSaleItemDto {
  productId: string;
  quantity: number;
  price: number;
}

export default function SalesPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [sellerId, setSellerId] = useState("");
  const [discount, setDiscount] = useState<number>(0);

  // 🆕 السلة بقت بتتاح فاضية، وبتتملى بالدوس على مربعات المنتجات
  const [selectedItems, setSelectedItems] = useState<CustomSaleItemDto[]>([]);

  // 🆕 خانة البحث
  const [searchTerm, setSearchTerm] = useState("");

  const fetchPageData = async () => {
    try {
      setLoading(true);
      setError("");

      const [productsRes, usersRes] = await Promise.all([
        api.get("/products"),
        api.get("/users").catch(() => ({ data: [] })),
      ]);

      if (Array.isArray(productsRes.data)) {
        setProducts(productsRes.data);
      } else if (
        productsRes.data &&
        typeof productsRes.data === "object" &&
        "data" in productsRes.data &&
        Array.isArray(productsRes.data.data)
      ) {
        setProducts(productsRes.data.data as ProductItem[]);
      } else {
        setProducts([]);
      }

      if (Array.isArray(usersRes.data)) {
        setUsers(usersRes.data);
      } else if (
        usersRes.data &&
        typeof usersRes.data === "object" &&
        "data" in usersRes.data &&
        Array.isArray(usersRes.data.data)
      ) {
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

  // 🆕 فلترة المنتجات حسب البحث
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );

  // 🆕 الدوس على مربع المنتج بيضيفه للسلة (أو يزود كميته لو موجود بالفعل)
  const handleAddProductToCart = (prod: ProductItem) => {
    if (prod.quantity <= 0) return;

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.productId === prod._id);
      if (existingIndex !== -1) {
        const updated = [...prev];
        const newQty = Math.min(
          updated[existingIndex].quantity + 1,
          prod.quantity,
        );
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
        };
        return updated;
      }
      return [
        ...prev,
        { productId: prod._id, quantity: 1, price: prod.sellingPrice },
      ];
    });
  };

  const handleRemoveItemRow = (index: number) => {
    const updated = selectedItems.filter((_, i) => i !== index);
    setSelectedItems(updated);
  };

  const handleItemChange = (
    index: number,
    fields: Partial<CustomSaleItemDto>,
  ) => {
    const updated = [...selectedItems];
    updated[index] = { ...updated[index], ...fields };
    setSelectedItems(updated);
  };

  const calculateLiveTotal = () => {
    return selectedItems.reduce((total, item) => {
      return total + item.price * item.quantity;
    }, 0);
  };

  const totalAmount = calculateLiveTotal();
  const finalAmount = Math.max(0, totalAmount - discount);

  // عدد قطع كل منتج موجودة حالياً في السلة (عشان نعرضها كـ badge على المربع)
  const getCartQtyForProduct = (productId: string) => {
    const item = selectedItems.find((i) => i.productId === productId);
    return item ? item.quantity : 0;
  };

// 3️⃣ التحقق والـ submit بقى يبعت sellerId + sellerName مع بعض
const handleInvoiceSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setSubmitLoading(true);
  setError("");
  setSuccess("");

  if (selectedItems.length === 0) {
    setError("السلة فارغة، اختر منتج واحد على الأقل من المربعات!");
    setSubmitLoading(false);
    return;
  }

  if (!sellerId) {
    setError("يرجى تحديد اسم الكاشير / البائع المسؤول عن الفاتورة!");
    setSubmitLoading(false);
    return;
  }

  const selectedUser = users.find((u) => u._id === sellerId);

  const payload = {
    items: selectedItems,
    discount,
    sellerId,
    sellerName: selectedUser?.username || "",
  };

  try {
    await api.post("/sales", payload);
    setSuccess("🚀 تم تسجيل الفاتورة بنجاح وتحديث الستوك!");
    setSelectedItems([]);
    setSearchTerm("");
    setDiscount(0);
    setSellerId("");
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
          دوس على المنتج من المربعات تحت لإضافته للفاتورة، وعدّل السعر والكمية
          بسهولة.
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
        <form
          onSubmit={handleInvoiceSubmit}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="lg:col-span-2 space-y-4">
            {/* 🆕 خانة البحث + شبكة المنتجات */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-bold text-white">
                  📱 اختر المنتجات
                </h3>
                <span className="text-xs text-slate-500">
                  {filteredProducts.length} منتج
                </span>
              </div>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="🔍 دور باسم الجهاز..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white text-sm focus:outline-none focus:border-emerald-500"
              />

              {filteredProducts.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  مفيش منتجات مطابقة للبحث 📭
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[520px] overflow-y-auto pr-1">
                  {filteredProducts.map((p) => {
                    const cartQty = getCartQtyForProduct(p._id);
                    const outOfStock = p.quantity <= 0;
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => handleAddProductToCart(p)}
                        disabled={outOfStock}
                        className={`relative text-right p-3 rounded-xl border transition-all ${
                          cartQty > 0
                            ? "bg-emerald-500/10 border-emerald-500/40"
                            : "bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-slate-600"
                        } disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-800/40`}
                      >
                        {cartQty > 0 && (
                          <span className="absolute -top-2 -left-2 bg-emerald-500 text-slate-950 text-xs font-black w-6 h-6 rounded-full flex items-center justify-center shadow-md">
                            {cartQty}
                          </span>
                        )}
                        <div className="text-2xl mb-1">📱</div>
                        <div className="text-sm font-bold text-white leading-tight line-clamp-2 min-h-[2.5rem]">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {outOfStock
                            ? "نفذت الكمية ❌"
                            : `المتاح: ${p.quantity}`}
                        </div>
                        <div className="text-sm font-black text-emerald-400 mt-1">
                          {p.sellingPrice.toLocaleString("ar-EG")} ج.م
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 🆕 السلة: المنتجات المختارة القابلة للتعديل */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
                🧺 السلة ({selectedItems.length} منتج)
              </h3>

              {selectedItems.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  لسه مفيش منتجات مختارة، دوس على مربع منتج فوق 👆
                </div>
              ) : (
                selectedItems.map((item, index) => {
                  const prod = products.find((p) => p._id === item.productId);
                  return (
                    <div
                      key={item.productId}
                      className="flex flex-col sm:flex-row items-end gap-3 bg-slate-800/30 p-4 rounded-xl border border-slate-800"
                    >
                      <div className="flex-1 w-full">
                        <span className="block text-xs text-slate-400 mb-1">
                          المنتج
                        </span>
                        <span className="block text-sm font-bold text-white">
                          {prod?.name || "منتج"}
                        </span>
                      </div>

                      <div className="w-full sm:w-32">
                        <label className="block text-xs text-slate-400 mb-1">
                          سعر البيع (ج.م)
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={item.price || ""}
                          onChange={(e) =>
                            handleItemChange(index, {
                              price: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 font-bold text-center text-emerald-400"
                        />
                      </div>

                      <div className="w-full sm:w-24">
                        <label className="block text-xs text-slate-400 mb-1">
                          الكمية
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          max={prod?.quantity}
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, {
                              quantity: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 text-center"
                        />
                      </div>

                      <div className="w-full sm:w-28 text-left sm:text-right pb-2 shrink-0">
                        <span className="block text-xs text-slate-500">
                          إجمالي القطع
                        </span>
                        <span className="text-sm font-semibold text-slate-300">
                          {(item.price * item.quantity).toLocaleString("ar-EG")}{" "}
                          ج.م
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(index)}
                        className="text-red-400 hover:text-red-300 p-2.5 mb-0.5 rounded-lg bg-red-500/5 hover:bg-red-500/10 transition-colors"
                      >
                        🗑️
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit space-y-6">
            <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              🧾 خلاصة الفاتورة
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  اسم البائع / الكاشير المسؤول
                </label>
                // 2️⃣ الـ select بقى بيحط _id مش username
                <select
                  required
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- اختر اسم الكاشير الحالي --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.username} {u.role ? `(${u.role})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  قيمة الخصم المباشر (ج.م)
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalAmount}
                  value={discount || ""}
                  onChange={(e) =>
                    setDiscount(Math.min(Number(e.target.value), totalAmount))
                  }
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
              disabled={
                submitLoading ||
                selectedItems.length === 0 ||
                discount > totalAmount ||
                !sellerId
              }
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold py-3 px-4 rounded-xl text-sm transition-colors shadow-lg flex items-center justify-center gap-2"
            >
              {submitLoading
                ? "جاري حفظ الفاتورة... 🔄"
                : "🚀 تأكيد البيع وطباعة الفاتورة"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
