'use client';

import { useState } from 'react';
import api from '@/services/api';
import { getErrorMessage } from '@/utils/error-handler';

interface InvoiceItem {
  productId: {
    _id: string;
    name: string;
  } | null;
  quantity: number;
  price: number;
}

interface ActiveInvoice {
  _id: string;
  invoiceNumber: string;
  items: InvoiceItem[];
  finalAmount: number;
}

export default function ReturnsPage() {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<ActiveInvoice | null>(null);
  
  // Return Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState<number>(1);

  // Status States
  const [searchLoading, setSearchLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 🔍 البحث عن الفاتورة ومحتوياتها
  const handleFindInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceNumber.trim()) return;

    try {
      setSearchLoading(true);
      setError('');
      setActiveInvoice(null);
      setSuccess('');
      setSelectedProductId('');
      setQuantity(1);

      // بنجيب الفواتير ونفلتر برقم الفاتورة المكتوب
      const response = await api.get('/sales');
      const allSales: ActiveInvoice[] = response.data;
      const found = allSales.find(s => s.invoiceNumber === invoiceNumber.trim());

      if (!found) {
        setError(`⚠️ عذراً، الفاتورة رقم (${invoiceNumber}) غير موجودة بالنظام!`);
      } else if (found.items.length === 0) {
        setError(`⚠️ هذه الفاتورة فارغة بالفعل أو تم إرجاع كافة منتجاتها سابقاً!`);
      } else {
        setActiveInvoice(found);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } {
      setSearchLoading(false);
    }
  };

  // 🚀 إرسال طلب المرتجع إلى POST /returns
  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice || !selectedProductId) return;

    try {
      setSubmitLoading(true);
      setError('');
      setSuccess('');

      const payload = {
        invoiceNumber: activeInvoice.invoiceNumber,
        productId: selectedProductId,
        quantity,
      };

      await api.post('/returns', payload);
      setSuccess('✅ تم تسجيل حركة المرتجع بنجاح، وتعديل الفاتورة وإعادة البضاعة للستوك لايف!');
      
      // تصغير وتصفير الواجهة
      setActiveInvoice(null);
      setInvoiceNumber('');
      setSelectedProductId('');
      setQuantity(1);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitLoading(false);
    }
  };

  const currentItem = activeInvoice?.items.find(i => i.productId?._id === selectedProductId);

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">🔄 إدارة المرتجعات والتسويات</h1>
        <p className="text-sm text-slate-400">إرجاع أجهزة من فواتير صادرة مسبقاً، استرداد المبالغ وضبط الستوك أوتوماتيكياً.</p>
      </div>

      {error && <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm">⚠️ {error}</div>}
      {success && <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-4 text-emerald-400 text-sm">✅ {success}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* اليمين: حقل البحث عن الفاتورة وتفاصيلها */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-md font-bold text-slate-200 mb-4">🔍 الخطوة 1: ابحث برقم الفاتورة الأصلية</h3>
            <form onSubmit={handleFindInvoice} className="flex gap-3">
              <input
                type="text"
                required
                placeholder="مثال: INV-171..."
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm font-mono focus:outline-none focus:border-emerald-500 text-left"
              />
              <button
                type="submit"
                disabled={searchLoading}
                className="bg-slate-800 hover:bg-slate-700 text-white font-medium px-6 rounded-xl text-sm border border-slate-750 transition-colors shrink-0"
              >
                {searchLoading ? 'جاري البحث... 🔄' : 'فحص الفاتورة'}
              </button>
            </form>
          </div>

          {/* لو الفاتورة لقيت، بنعرض محتوياتها الحالية */}
          {activeInvoice && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
                <h3 className="text-md font-bold text-white">📦 المنتجات المتاحة داخل الفاتورة حالياً</h3>
                <span className="text-xs bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-mono">{activeInvoice.invoiceNumber}</span>
              </div>
              <div className="divide-y divide-slate-800">
                {activeInvoice.items.map((item, idx) => (
                  <div key={idx} className="py-3 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-semibold text-slate-200">{item.productId ? item.productId.name : 'منتج غير معرف'}</p>
                      <p className="text-xs text-slate-400">سعر البيع وقتها: {item.price.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-lg text-xs font-bold">
                      الكمية المتبقية بالفاتورة: {item.quantity} قطع
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* الشمال: كارت معالجة طلب المرتجع الحسابي */}
        {activeInvoice && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit shadow-xl">
            <h3 className="text-md font-bold text-white border-b border-slate-800 pb-3 mb-4">🛠️ الخطوة 2: إنشاء حيز المرتجع</h3>
            <form onSubmit={handleConfirmReturn} className="space-y-4">
              
              {/* اختيار الموبايل المراد إرجاعه من المتاح بالفاتورة */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">اختر المنتج المراد إرجاعه</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    setQuantity(1);
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- اختر من منتجات الفاتورة --</option>
                  {activeInvoice.items.map((item) => item.productId && (
                    <option key={item.productId._id} value={item.productId._id}>
                      {item.productId.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* تحديد الكمية المرتجعة بحد أقصى المتاح في الفاتورة */}
              {selectedProductId && currentItem && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">الكمية المستردة (الحد الأقصى: {currentItem.quantity})</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={currentItem.quantity}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 text-center font-bold"
                  />
                </div>
              )}

              {/* حسبة الصافي المسترد لايف قبل الإرسال */}
              {selectedProductId && currentItem && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 flex justify-between items-center text-xs">
                  <span className="text-slate-400">المبلغ الإجمالي المسترد للعميل:</span>
                  <span className="text-sm font-bold text-red-400">{(quantity * currentItem.price).toLocaleString('ar-EG')} ج.م</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitLoading || !selectedProductId || quantity <= 0}
                className="w-full bg-red-500 hover:bg-red-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold py-3 px-4 rounded-xl text-sm transition-colors shadow-lg flex items-center justify-center gap-2"
              >
                {submitLoading ? 'جاري تحديث الفاتورة والمخزن... 🔄' : '🔄 تأكيد المرتجع وصرف المبلغ'}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}