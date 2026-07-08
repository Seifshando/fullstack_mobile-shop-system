"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link"; 
import { usePathname, useRouter } from "next/navigation";
import api from '@/services/api'; // 👈 استدعاء الأبي لتنظيف راديس عند الخروج

interface MenuItem {
  title: string;
  path: string;
  icon: string;
  allowedRoles: string[];
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    let currentRole = localStorage.getItem("userRole");

    if (!currentRole) {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          if (user && user.role) {
            currentRole = user.role;
          }
        } catch (e) {
          console.error("Error parsing user object:", e);
        }
      }
    }

    if (currentRole) {
      setUserRole(currentRole.toUpperCase());
    } else {
      setUserRole("GUEST");
    }

    setIsLoaded(true);
  }, [pathname]);

  const menuItems: MenuItem[] = [
    {
      title: "📊 اللوحة الرئيسية",
      path: "/",
      allowedRoles: ["ADMIN"],
      icon: ""
    },
    {
      title: "📦 إدارة المخزن",
      path: "/inventory",
      allowedRoles: ["ADMIN", "CASHIER"],
      icon: ""
    },
    {
      title: "📥 فاتورة مشتريات",
      path: "/purchases",
      allowedRoles: ["ADMIN", "CASHIER"],
      icon: ""
    },
    {
      title: "🛒 نقطة البيع",
      path: "/sales",
      allowedRoles: ["ADMIN", "CASHIER", "EMPLOYEE"],
      icon: ""
    },
    {
      title: "📜 سجل الفواتير",
      path: "/sales/history",
      allowedRoles: ["ADMIN", "CASHIER", "EMPLOYEE"],
      icon: ""
    },
    {
      title: "🔄 إدارة المرتجعات",
      path: "/returns",
      allowedRoles: ["ADMIN", "CASHIER"],
      icon: ""
    },
    {
      title: "💰 المبيعات والخزنة",
      path: "/financial",
      allowedRoles: ["ADMIN", "CASHIER"],
      icon: ""
    },
    {
      title: "👥 المناديب والموظفين",
      path: "/employees",
      allowedRoles: ["ADMIN"],
      icon: ""
    },
  ];

  const filteredMenu = menuItems.filter((item) =>
    item.allowedRoles.includes(userRole)
  );

  // 🔥 دالة تسجيل الخروج المحترفة: تنظيف راديس والـ LocalStorage معاً
  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      await api.post('/auth/logout', {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      console.log('تم تنظيف الجلسة من راديس بنجاح! 🧼');
    } catch (error) {
      console.error('فشل تنظيف الجلسة من السيرفر، سيتم الخروج محلياً:', error);
    } finally {
      localStorage.clear(); // تصفية شاملة لكل الكاش
      window.location.href = "/login";
    }
  };

  if (!isLoaded) return <div className="w-64 bg-slate-900 h-screen border-l border-slate-800 shrink-0"></div>;

  return (
    <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col justify-between p-4 shrink-0" dir="rtl">
      <div>
        <div className="mb-6 p-2 border-b border-slate-800">
          <Link href="/">
            <h2 className="text-xl font-bold text-emerald-400 cursor-pointer hover:opacity-90 transition-opacity">
              خالد ستور 📱
            </h2>
          </Link>
          <p className="text-[10px] text-slate-500 mt-2 font-mono tracking-wider">
            الصلاحية: <span className="text-slate-300 font-bold">{userRole || "جاري الفحص..."}</span>
          </p>
        </div>

        <nav className="space-y-2">
          {filteredMenu.map((item) => {
            const isActive = item.path === "/sales" 
              ? pathname === "/sales" 
              : pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                href={item.path}
                className={`block w-full text-right px-4 py-3 rounded-lg font-medium border transition-all ${
                  isActive
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-md shadow-emerald-500/5"
                    : "text-slate-400 border-transparent hover:bg-slate-800 hover:text-white"
                }`}
              >
                {item.title}
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        onClick={handleLogout}
        className="w-full text-right px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors font-medium border border-transparent hover:border-red-500/20"
      >
        🚪 تسجيل الخروج
      </button>
    </aside>
  );
}