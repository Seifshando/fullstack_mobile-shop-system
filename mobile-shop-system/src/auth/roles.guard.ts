import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest();
    
    // 🔍 حط السطر ده حالا عشان تشوف الـ user جواه إيه بالظبط في الـ Terminal عندك!
    console.log('👤 User from Guard:', user); 

    // تأكد إن المقارنة بتحول الـ Role لكابيتال عشان تفادي أي لغبطة حروف
    return requiredRoles.some((role) => user?.role?.toUpperCase() === role.toUpperCase());
  }
}