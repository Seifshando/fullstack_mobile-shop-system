import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service'; // استيراد الخدمة مباشرة

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // app.setGlobalPrefix('api');

  // 🎯 تفعيل الـ CORS 
  app.enableCors({
    origin: ['http://localhost:5000', 'http://localhost:3001', "https://fullstack-mobile-shop-system-j4a1.vercel.app/"], 
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // 🎯 إنشاء حساب أدمن تلقائي
  const userService = app.get(UsersService); // استخدام الكلاس مباشرة أفضل
  const users = await userService.findAll();

  if (users.length === 0) {
    await userService.create({
      username: 'admin',
      password: 'adminpassword123',
      name: 'المدير العام التلقائي',
      role: 'ADMIN',
      baseSalary: 0
    });
    console.log('📢 تم إنشاء حساب الأدمن التلقائي بنجاح! Username: admin');
  }

  // 🎯 الاستماع على جميع الواجهات للدوكر
  await app.listen(3000, '0.0.0.0');
}
bootstrap();