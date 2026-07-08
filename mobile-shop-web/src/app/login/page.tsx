"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/services/api";
import { getErrorMessage } from "@/utils/error-handler";

interface LoginResponse {
  access_token: string;
  user: {
    id: string;
    username: string;
    role: string;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // 🔍 فحص هل المستخدم مسجل دخول بالفعل أول ما يفتح الصفحة
    const token = localStorage.getItem("token");
    if (token) {
      // 🚀 طالما التوكن موجود، يقذفه فوراً على إدارة المخزن
      router.replace("/inventory");
    } else {
      // 🔓 لو مش مسجل، نقفل شاشة التحميل ونظهر الفورم
      setIsChecking(false);
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const response = await api.post<LoginResponse>("/auth/login", {
        username,
        password,
      });

      // 💾 حفظ البيانات في الـ Local Storage أولاً
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("userRole", response.data.user.role);
      
      // 🎯 التعديل السحري: حفظ أوبجكت الـ user كامل عشان الـ Sidebar يقفشه بالملي
      localStorage.setItem("user", JSON.stringify({
        id: response.data.user.id,
        username: response.data.user.username,
        role: response.data.user.role
      }));

      console.log("Login successful, Token and User Object saved! ✅");

      // 🚀 التوجيه الصريح والمباشر لإدارة المخزن
      router.replace("/inventory");
    } catch (err: any) {
      // 🕵️‍♂️ لقطة هندسية: لو راديس قاله أنت مسجل بالفعل، خذ التوكن النشطة وادخل فوراً!
      const activeToken = err.response?.data?.activeToken;

      if (activeToken) {
        localStorage.setItem("token", activeToken);
        localStorage.setItem("userRole", "ADMIN"); 
        
        // 🎯 تأمين أوبجكت الـ user في حالة الدخول الاستثنائي عبر راديس برضه
        localStorage.setItem("user", JSON.stringify({
          username: username,
          role: "ADMIN"
        }));

        console.log("تم إعادة استخدام الجلسة النشطة من راديس والدخول بها! ⚡");
        router.replace("/inventory");
        return;
      }

      // لو خطأ تاني خالص اظهر الرسالة العادية
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // 🛡️ شاشة انتظار فحص الأمان
  if (isChecking) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-slate-950"
        dir="rtl"
      >
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="text-emerald-400 font-medium text-lg animate-pulse">
            جاري تأمين الجلسة وفحص الصلاحيات... 🔄
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-950 p-4"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-2xl bg-slate-900 p-8 shadow-xl border border-slate-800">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">خالد ستور 📱</h1>
          <p className="text-sm text-slate-400">لوحة تحكم الإدارة الذكية</p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400 border border-red-500/20 text-center">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6" autoComplete="off">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              اسم المستخدم
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors text-right"
              placeholder="ادخل اسم المستخدم"
              autoComplete="none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              كلمة المرور
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors text-right"
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-500 p-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "جاري التحقق من البيانات..." : "تسجيل الدخول 🚀"}
          </button>
        </form>
      </div>
    </div>
  );
}