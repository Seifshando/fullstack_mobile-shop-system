import axios from 'axios';

const api = axios.create({
  // بما أنك تشغل الفرونت من المتصفح، localhost:3000 هو الصحيح للاتصال بالباكيند
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000', 
  // baseURL: '/api/',
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    // التأكد من أننا في بيئة المتصفح (لتجنب أخطاء Server Side Rendering)
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      } else {
        delete config.headers['Authorization'];
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;