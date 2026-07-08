'use client';

import { useEffect, useState } from 'react';
import api from '@/services/api';
import { getErrorMessage } from '@/utils/error-handler';
import { ProductItem, CreateProductDto } from '@/types/inventory';

export default function InventoryPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  const [formData, setFormData] = useState<CreateProductDto>({
    name: '',
    sku: '',
    purchasePrice: 0,
    sellingPrice: 0,
    quantity: 1,
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/products');
      
      if (Array.isArray(response.data)) {
        setProducts(response.data);
      } else if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
        setProducts(response.data.data as ProductItem[]);
      } else {
        setProducts([]);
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

  const handleOpenEditModal = (product: ProductItem) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      quantity: product.quantity,
    });
    setIsModalOpen(true);
  };

  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setFormData({ name: '', sku: '', purchasePrice: 0, sellingPrice: 0, quantity: 1 });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.sellingPrice <= formData.purchasePrice) {
      setError('خطأ في الحسابات: يجب أن يكون سعر البيع أكبر من سعر الشراء!');
      return;
    }

    setSubmitLoading(true);
    setError('');

    try {
      if (editingProduct) {
        await api.patch(`/products/${editingProduct._id}`, formData);
      } else {
        await api.post('/products', formData);
      }
      
      setIsModalOpen(false);
      setFormData({ name: '', sku: '', purchasePrice: 0, sellingPrice: 0, quantity: 1 });
      setEditingProduct(null);
      await fetchProducts(); 
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    const confirmDelete = window.confirm(`هل أنت متأكد من حذف الهاتف (${name}) نهائياً من المخزن؟\nتنبيه: حذف المنتج نهائياً قد يؤثر على فواتير المرتجعات القديمة الخاصة به.`);
    if (!confirmDelete) return;

    try {
      setError('');
      await api.delete(`/products/${id}`);
      await fetchProducts();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* الهيدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">📦 إدارة مخزن البضاعة الحالي</h1>
          <p className="text-sm text-slate-400">متابعة الكميات المتوفرة، أسعار التكلفة، وأسعار البيع الفعلي للهواتف.</p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-lg transition-colors flex items-center gap-2 self-start sm:self-center"
        >
          <span>➕</span> إضافة هاتف جديد للمخزن
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* الجدول الرئيسي */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 animate-pulse">جاري جرد المخزن من السيرفر... 🔄</div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
          المخزن فارغ حالياً! اضغط على "إضافة هاتف جديد" لتغذية الستوك. 📱
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-800/50 border-b border-slate-800 text-slate-400 text-sm">
                  <th className="p-4 font-semibold">اسم الهاتف والوصف</th>
                  <th className="p-4 font-semibold">الـ SKU</th>
                  <th className="p-4 font-semibold">الكمية المتاحة</th>
                  <th className="p-4 font-semibold">سعر الشراء</th>
                  <th className="p-4 font-semibold">سعر البيع</th>
                  <th className="p-4 font-semibold text-center">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm text-slate-300">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 font-bold text-white">{product.name}</td>
                    <td className="p-4 font-mono text-xs text-slate-400">{product.sku}</td>
                    <td className="p-4 font-semibold text-amber-400">{product.quantity} قطع</td>
                    <td className="p-4 text-slate-300">{product.purchasePrice.toLocaleString('ar-EG')} ج.م</td>
                    <td className="p-4 text-emerald-400 font-medium">{product.sellingPrice.toLocaleString('ar-EG')} ج.م</td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEditModal(product)}
                          className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 px-2.5 py-1.5 rounded-md text-xs transition-colors"
                          title="تعديل المنتج"
                        >
                          ✏️ تعديل
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product._id, product.name)}
                          className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-2.5 py-1.5 rounded-md text-xs transition-colors"
                          title="حذف المنتج"
                        >
                          🗑️ حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* الـ Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-3">
              <h3 className="text-xl font-bold text-white">
                {editingProduct ? '✏️ تعديل بيانات الهاتف الحالي' : '➕ إضافة منتج جديد للمخزن'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">اسم الهاتف بالكامل (البراند/الموديل/المساحة)</label>
                <input
                  type="text" required placeholder="مثل: iPhone 12 Pro 256GB Black"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">كود الـ SKU المميز</label>
                <input
                  type="text" required placeholder="مثل: IPH12P256BLK"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">سعر الشراء (ج.م)</label>
                  <input
                    type="number" required min="0"
                    value={formData.purchasePrice || ''}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">سعر البيع (ج.م)</label>
                  <input
                    type="number" required min="0"
                    value={formData.sellingPrice || ''}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">الكمية المتاحة</label>
                <input
                  type="number" required min="0"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-800 mt-6">
                <button
                  type="submit" disabled={submitLoading}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold p-2.5 rounded-lg text-sm transition-colors"
                >
                  {submitLoading ? 'جاري حفظ البيانات...' : editingProduct ? 'تأكيد تعديل البيانات 💾' : 'تأكيد الحفظ في قاعدة البيانات 🚀'}
                </button>
                <button
                  type="button" onClick={() => setIsModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2.5 rounded-lg text-sm transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}