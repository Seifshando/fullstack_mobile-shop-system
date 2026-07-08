import axios from 'axios';

export function getErrorMessage(err: unknown): string {
  // 1. الكشف إذا كان الخطأ قادم من مكتبة Axios
  if (axios.isAxiosError(err)) {
    // قراءة الرسالة المبعوثة من الـ Validation أو الـ Exception في NestJS
    const serverMessage = err.response?.data?.message;
    
    if (Array.isArray(serverMessage)) {
      return serverMessage[0]; // لو راجع مصفوفة أخطاء من الـ Validation (class-validator)
    }
    if (typeof serverMessage === 'string') {
      return serverMessage;
    }
    return err.message || 'حدث خطأ في الاتصال بالسيرفر!';
  }

  // 2. الأخطاء القياسية الأخرى
  if (err instanceof Error) {
    return err.message;
  }

  if (typeof err === 'string') {
    return err;
  }

  return 'حدث خطأ غير متوقع، برجاء المحاولة مرة أخرى!';
}