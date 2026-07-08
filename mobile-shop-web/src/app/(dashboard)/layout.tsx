'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';

interface MenuItem {
  name: string;
  path: string;
  allowedRoles: string[];
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  
  // حالات لتأمين الجلسة والصلاحية
  const [userRole, setUserRole] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    // 1️⃣ نقرأ الـ userRole المباشر أولاً
    let currentRole = localStorage.getItem('userRole');

    // 2️⃣ لو مش موجود (كخط دفاع بديل) نقرأ من أوبجكت الـ user
    if (!currentRole) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          if (user && user.role) {
            currentRole = user.role;
          }
        } catch (e) {
          console.error('Error parsing user object:', e);
        }
      }
    }

    // 3️⃣ نثبت الصلاحية في الـ State
    if (currentRole) {
      setUserRole(currentRole.toUpperCase());
    } else {
      setUserRole('GUEST'); // حماية افتراضية
    }

    setIsLoaded(true);
  }, [pathname]);

  // 🔥 دالة تسجيل الخروج المحترفة: تنظيف الباكيند والفرونت إند الشامل
  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // إرسال التوكن صراحة في الهيدر لضمان عبور الـ AuthGuard بأمان
      await api.post('/auth/logout', {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      console.log('تم تنظيف الجلسة من راديس بنجاح! 🧼');
    } catch (error) {
      console.error('فشل تنظيف الجلسة من السيرفر، سيتم الخروج محلياً:', error);
    } finally {
      // 🚨 تنظيف شامل وحاسم لكل شيء في الـ LocalStorage عشان الـ user ما يثبتش
      localStorage.clear(); 
      
      // التوجيه القاطع باستخدام window لإنعاش المتصفح وتصفية الـ State تماماً
      window.location.href = '/login';
    }
  };

  // مصفوفة الروابط مدعومة بالصلاحيات (Allowed Roles)
  const menuItems: MenuItem[] = [
    { name: '📊 اللوحة الرئيسية', path: '/', allowedRoles: ['ADMIN'] },
    { name: '📦 إدارة المخزن', path: '/inventory', allowedRoles: ['ADMIN', 'CASHIER'] },
    { name: '📥 فاتورة مشتريات', path: '/purchases', allowedRoles: ['ADMIN', 'CASHIER'] },
    { name: '🛒 نقطة البيع', path: '/sales', allowedRoles: ['ADMIN', 'CASHIER', 'EMPLOYEE'] },
    { name: '📜 سجل الفواتير', path: '/sales/history', allowedRoles: ['ADMIN', 'CASHIER', 'EMPLOYEE'] },
    { name: '🔄 إدارة المرتجعات', path: '/returns', allowedRoles: ['ADMIN', 'CASHIER'] },
    { name: '💰 المبيعات والخزنة', path: '/financial', allowedRoles: ['ADMIN', 'CASHIER'] },
    { name: '👥 المناديب والموظفين', path: '/employees', allowedRoles: ['ADMIN'] },
  ];

  // فلترة القائمة بناءً على صلاحية المستخدم الحالي
  const filteredMenu = menuItems.filter((item) =>
    item.allowedRoles.includes(userRole)
  );

  // حماية من وميض الشاشة: منع عرض الأزرار الإدارية حتى ينتهي فحص الصلاحية تماماً
  if (!isLoaded) {
    return <div className="flex h-screen bg-slate-950 text-slate-100" dir="rtl"></div>;
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      {/* الـ Sidebar الجانبي */}
      <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col justify-between p-4 shrink-0">
        <div>
          <div className="text-xl font-bold text-emerald-400 mb-2 flex items-center gap-2 p-2">
            <span>خالد ستور 📱</span>
          </div>
          <div className="px-2 mb-6">
            <span className="text-[10px] text-slate-500 font-mono tracking-wider">
              الصلاحية الحالية: <span className="text-slate-300 font-bold">{userRole}</span>
            </span>
          </div>
          
          <nav className="space-y-2">
            {filteredMenu.map((item) => {
              // التحقق هل الرابط الحالي يطابق الزرار (مع دعم التفرعات مثل sales/history)
              const isActive = item.path === '/sales' 
                ? pathname === '/sales' 
                : pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`block w-full text-right px-4 py-3 rounded-lg font-medium border transition-all ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-md shadow-emerald-500/5'
                      : 'text-slate-400 border-transparent hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* زرار تسجيل الخروج الفوري */}
        <button 
          onClick={handleLogout}
          className="w-full text-right px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors font-medium border border-transparent hover:border-red-500/20"
        >
          🚪 تسجيل الخروج
        </button>
      </aside>

      {/* منطقة المحتوى الرئيسي */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* الـ Header العلوي */}
        <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-8 shrink-0">
          <h2 className="text-lg font-semibold text-slate-200">مرحباً بك يا هندسة 👋🏼</h2>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-sm text-slate-400 font-medium">السيرفر متصل لايف</span>
          </div>
        </header>

        {/* محتوى الصفحة المتغير */}
        <div className="p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}