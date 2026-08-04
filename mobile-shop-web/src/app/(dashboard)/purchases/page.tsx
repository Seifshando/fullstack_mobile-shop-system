'use client';

import { useEffect, useState } from 'react';
import api from '@/services/api';
import { getErrorMessage } from '@/utils/error-handler';
import { ProductItem } from '@/types/inventory';

export default function CreatePurchasePage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [supplierName, setSupplierName] = useState('');

  // 🆕 خانة البحث
  const [searchQuery, setSearchQuery] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/products');
      if (Array.isArray(response.data)) {
        setProducts(response.data);
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        setProducts(response.data.data);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // 🆕 فلترة المنتجات حسب البحث
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // 🆕 الدوس على المربع يختار المنتج (بدل الـ dropdown)
  const handleSelectProduct = (prod: ProductItem) => {
    setProductId(prod._id);
    setPurchasePrice(prod.purchasePrice);
  };

  const selectedProduct = products.find((p) => p._id === productId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    setSuccess('');

    if (!productId) {
      setError('يرجى تحديد المنتج أولاً!');
      setSubmitLoading(false);
      return;
    }

    const selectedProd = products.find(p => p._id === productId);
    if (selectedProd) {
      const totalOldCost = selectedProd.quantity * selectedProd.purchasePrice;
      const totalNewCost = quantity * purchasePrice;
      const totalAllQuantity = selectedProd.quantity + quantity;
      const estimatedAvgPrice = Math.round((totalOldCost + totalNewCost) / totalAllQuantity);

      if (estimatedAvgPrice >= selectedProd.sellingPrice) {
        setError(`⚠️ تحذير: متوسط الشراء الجديد (${estimatedAvgPrice} ج.م) سيتخطى سعر البيع الحالي للمنتج (${selectedProd.sellingPrice} ج.م)! يرجى زيادة سعر البيع من المخزن أولاً.`);
        setSubmitLoading(false);
        return;
      }
    }

    const payload = {
      productId,
      quantity,
      purchasePrice,
      supplierName: supplierName || 'مورد عام',
    };

    try {
      await api.post('/purchases', payload);
      setSuccess('🚀 تم تسجيل فاتورة المشتريات، وحساب متوسط السعر، وتحديث الستوك بالمخزن لايف!');
      setProductId('');
      setQuantity(1);
      setPurchasePrice(0);
      setSupplierName('');
      setSearchQuery('');
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">📥 توريد بضاعة ومشتريات جديدة</h1>
        <p className="text-sm text-slate-400">تسجيل كميات داخلة للمخزن وضبط أسعار الشراء المرجحة أوتوماتيكياً.</p>
      </div>

      {error && <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm">⚠️ {error}</div>}
      {success && <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-emerald-400 text-sm">✅ {success}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-400 animate-pulse">جاري جلب بيانات المنتجات المتوفرة... 🔄</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 🆕 عمود المربعات والبحث */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">📱 اختر الهاتف المستهدف بالتوريد</h3>
              <span className="text-xs text-slate-500">{filteredProducts.length} منتج</span>
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 دور باسم الجهاز..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white text-sm focus:outline-none focus:border-emerald-500"
            />

            {filteredProducts.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">
                مفيش منتجات مطابقة للبحث 📭
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[560px] overflow-y-auto pr-1">
                {filteredProducts.map((p) => {
                  const isSelected = p._id === productId;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className={`relative text-right p-3 rounded-xl border transition-all ${
                        isSelected
                          ? "bg-emerald-500/10 border-emerald-500/50 ring-1 ring-emerald-500/40"
                          : "bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-slate-600"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute -top-2 -left-2 bg-emerald-500 text-slate-950 text-xs font-black w-6 h-6 rounded-full flex items-center justify-center shadow-md">
                          ✓
                        </span>
                      )}
                      <div className="text-2xl mb-1">📱</div>
                      <div className="text-sm font-bold text-white leading-tight line-clamp-2 min-h-[2.5rem]">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        الستوك الحالي: {p.quantity}
                      </div>
                      <div className="text-xs font-bold text-indigo-400 mt-1">
                        آخر سعر شراء: {p.purchasePrice.toLocaleString('ar-EG')} ج.م
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* عمود الفورم */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit shadow-xl">
            <form onSubmit={handleSubmit} className="space-y-5">

              {selectedProduct ? (
                <div className="bg-slate-950 border border-emerald-500/20 rounded-xl p-3">
                  <span className="text-xs text-slate-400 block mb-1">المنتج المختار:</span>
                  <span className="text-sm font-bold text-emerald-400">{selectedProduct.name}</span>
                </div>
              ) : (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center text-xs text-slate-500">
                  اختر منتج من المربعات على اليمين 👉
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-300 font-medium mb-1.5">الكمية الجديدة</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-emerald-500 text-center"
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-300 font-medium mb-1.5">سعر شراء القطعة الحالية (ج.م)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={purchasePrice || ''}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    placeholder="مثال: 22000"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-emerald-500 text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-300 font-medium mb-1.5">اسم المورد / الشركة</label>
                <input
                  type="text"
                  placeholder="مثال: شركة الصافي أو مورد جملة"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex justify-between items-center text-sm">
                <span className="text-slate-400">إجمالي تكلفة الشحنة الحالية:</span>
                <span className="text-lg font-bold text-emerald-400">{(quantity * purchasePrice).toLocaleString('ar-EG')} ج.م</span>
              </div>

              <button
                type="submit"
                disabled={submitLoading || !productId || purchasePrice <= 0}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold py-3.5 px-4 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
              >
                {submitLoading ? 'جاري تحديث متوسط الأسعار وضبط الستوك... 🔄' : '📥 تسجيل الفاتورة وضخ البضاعة للمخزن'}
              </button>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}