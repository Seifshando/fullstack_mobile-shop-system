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

  // الـ Form State المتوافق مع الـ DTO بالباكيند بالملي
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [supplierName, setSupplierName] = useState('');

  // جلب المنتجات المتاحة بالسيستم لربط الفاتورة بها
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

  // تحديث افتراضي لسعر الشراء بمجرد اختيار المنتج لتسهيل الإدخال على المستخدم
  const handleProductChange = (id: string) => {
    setProductId(id);
    const selectedProd = products.find(p => p._id === id);
    if (selectedProd) {
      setPurchasePrice(selectedProd.purchasePrice); // يقترح سعر الشراء الأخير له
    }
  };

  // إرسال البيانات إلى POST /purchases
// إرسال البيانات إلى POST /purchases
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

    // 🛡️ تشييك وحماية فورية في الفرونت إند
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
        <div className="max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* اختيار المنتج */}
            <div>
              <label className="block text-sm text-slate-300 font-medium mb-1.5">الهاتف المستهدف بالتوريد</label>
              <select
                required
                value={productId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              >
                <option value="">-- اختر الهاتف لتزويد مخزونه --</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (الستوك الحالي: {p.quantity} قطع | سعر الشراء الأخير: {p.purchasePrice.toLocaleString('ar-EG')} ج.م)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* الكمية المشتراة */}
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

              {/* سعر الشراء من المورد الحالي */}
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

            {/* اسم المورد */}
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

            {/* حسبة لايف إجمالية تكلفة الفاتورة للمستخدم */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex justify-between items-center text-sm">
              <span className="text-slate-400">إجمالي تكلفة الشحنة الحالية:</span>
              <span className="text-lg font-bold text-emerald-400">{(quantity * purchasePrice).toLocaleString('ar-EG')} ج.م</span>
            </div>

            {/* زر الحفظ والتسجيل */}
            <button
              type="submit"
              disabled={submitLoading || !productId || purchasePrice <= 0}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold py-3.5 px-4 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
            >
              {submitLoading ? 'جاري تحديث متوسط الأسعار وضبط الستوك... 🔄' : '📥 تسجيل الفاتورة وضخ البضاعة للمخزن'}
            </button>

          </form>
        </div>
      )}
    </div>
  );
}