import { ConflictException, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { User, UserDocument } from './schemas/user.schema';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  constructor(@InjectModel(User.name) private readonly users: Model<UserDocument>) {}

  async onModuleInit() {
    const email = (process.env.ADMIN_EMAIL || 'admin@shopverse.com').toLowerCase();
    if (!(await this.users.findOne({ email }))) {
      await this.users.create({ name: 'Store Admin', email, role: 'admin',
        passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin123!', 10) });
      this.logger.log(`Seeded admin account ${email}`);
    }
  }

  private sign(u: UserDocument) {
    const payload = { sub: String(u._id), email: u.email, name: u.name, role: u.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '12h' });
    return { token, user: payload };
  }

  async register(dto: RegisterDto) {
    if (await this.users.findOne({ email: dto.email.toLowerCase() })) throw new ConflictException('Email already registered');
    const u = await this.users.create({ name: dto.name, email: dto.email, passwordHash: await bcrypt.hash(dto.password, 10) });
    return this.sign(u);
  }

  async login(dto: LoginDto) {
    const u = await this.users.findOne({ email: dto.email.toLowerCase() });
    if (!u || !(await bcrypt.compare(dto.password, u.passwordHash))) throw new UnauthorizedException('Invalid email or password');
    return this.sign(u);
  }

  async me(userId: string) {
    const u = await this.users.findById(userId).select('-passwordHash');
    if (!u) throw new UnauthorizedException();
    return u;
  }
}
