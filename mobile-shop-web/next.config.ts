/** @type {import('next').NextConfig} */
const nextConfig: import('next').NextConfig = {
  // async rewrites() {
  //   return [
  //     {
  //       source: '/api/:path*',
  //       // هنا يتم التوجيه لاسم الخدمة في الدوكر (backend)
  //       // destination: 'http://backend:3000/:path*', 
  //       destination: `${process.env.NEXT_PUBLIC_API_URL}/:path*`
  //     },
  //   ];
  // },
};

module.exports = nextConfig;