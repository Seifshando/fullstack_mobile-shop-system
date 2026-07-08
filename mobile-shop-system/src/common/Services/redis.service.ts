import { Injectable, OnModuleInit } from '@nestjs/common';
import { Redis } from '@upstash/redis'; // استيراد العميل الرسمي لـ Upstash
import { Types } from 'mongoose';
// import * as dotenv from 'dotenv';

// dotenv.config(); // تحميل المتغيرات من .env

export type KeyType = { email: string; subject: string; title?: string };

@Injectable()
export class RedisService implements OnModuleInit {
  private client!: Redis;

onModuleInit() {
  const url = "https://generous-loon-68771.upstash.io";
  const token = "gQAAAAAAAQyjAAIncDJiNGM2NmVmNmZhNGQ0NTM1OTA4NWE4ZDM5NmQ4OGFmZnAyNjg3NzE";

  if (!url || !token) {
    console.error('❌ [Upstash Redis] Error: Missing URL or TOKEN in .env');
    return;
  }

  // تمرير يدوي صريح ومأمن
  this.client = new Redis({
    url: url,
    token: token,
  });

  console.log(`⚡ Upstash Redis (HTTP Rest) initialized successfully! ❤`);
}

  baseRevokeTokenKey = (userId: Types.ObjectId | string): string => {
    return `revokedToken::${userId}`;
  };

  revokeTokenKey = ({ userId, jti }: { userId: Types.ObjectId | string; jti: string }): string => {
    return `${this.baseRevokeTokenKey(userId)}::${jti}`;
  };

  otpKey = ({ email, subject }: KeyType): string => {
    return `OTP::${email}::${subject}`;
  };

  // ميثود الـ Set المعتمدة والـ TTL بالثواني (ex) من غير any
  async set(key: string, value: string | object | number, ttlInSeconds?: number): Promise<'OK' | null> {
    try {
      const options = ttlInSeconds ? { ex: ttlInSeconds } : undefined;
      return await this.client.set(key, value, options) as  'OK' | null;
    } catch (error) {
      console.error(`Fail with redis set operation:`, error);
      return null;
    }
  }

  // ميثود الـ Get الذكية (Upstash بيعمل JSON.parse لوحده لو الداتا عبارة عن Object)
  async get<T = string>(key: string): Promise<T | null> {
    try {
      return await this.client.get<T>(key);
    } catch (error) {
      console.error(`Fail with redis get operation:`, error);
      return null;
    }
  }

  // ميثود الـ Delete
  async deleteKey(key: string): Promise<number> {
    try {
      return await this.client.del(key);
    } catch (error) {
      console.error(`Fail with redis delete operation:`, error);
      return 0;
    }
  }

  async exists(key: string): Promise<number> {
    try {
      return await this.client.exists(key);
    } catch (error) {
      console.error(`Fail with redis exists operation:`, error);
      return 0;
    }
  }
}