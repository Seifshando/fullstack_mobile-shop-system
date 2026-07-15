import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}
  
  async create(createUserDto: CreateUserDto): Promise<any> {
    // ضيف advanceBalance هنا للـ destructuring
    const { username, password, name, role, baseSalary, advanceBalance } =
      createUserDto;

    const existingUser = await this.userModel.findOne({ username }).exec();
    if (existingUser) {
      throw new BadRequestException('اسم المستخدم مسجل بالفعل بالسيستم!');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = new this.userModel({
      username,
      passwordHash,
      name,
      role: role.toUpperCase(),
      baseSalary: baseSalary || 0,
      advanceBalance: advanceBalance || 0, // استخدم القيمة اللي جاية من الـ DTO
      totalSales: 0,
    });

    const savedUser = await newUser.save();
    const { passwordHash: _, ...userObj } = savedUser.toObject();
    return userObj;
  }

  async findAll(): Promise<User[]> {
    return await this.userModel.find().select('-passwordHash').exec();
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<any> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException(`المستخدم ذو المعرف ${id} غير موجود!`);
    }

    if (updateUserDto.password) {
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(updateUserDto.password, salt);
    }

    if (updateUserDto.username) user.username = updateUserDto.username;
    if (updateUserDto.name) user.name = updateUserDto.name;
    if (updateUserDto.baseSalary !== undefined)
      user.baseSalary = updateUserDto.baseSalary;
    if (updateUserDto.advanceBalance !== undefined)
      user.advanceBalance = updateUserDto.advanceBalance;

    if (updateUserDto.role) {
      user.role = updateUserDto.role.toUpperCase();
    } else {
      user.role = user.role.toUpperCase();
    }

    const updatedUser = await user.save();

    const { passwordHash: _, ...userObj } = updatedUser.toObject();
    return userObj;
  }

  async remove(id: string): Promise<{ message: string }> {
    const result = await this.userModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`المستخدم ذو المعرف ${id} غير موجود لحذفه!`);
    }
    return { message: 'تم حذف الموظف بنجاح من النظام 🗑️' };
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return await this.userModel.findOne({ username }).exec();
  }
}
