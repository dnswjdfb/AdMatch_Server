import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { ChatMessageEntity } from '../chats/entities/chat-message.entity';
import { ChatRoomEntity } from '../chats/entities/chat-room.entity';
import { avatarUrl } from '../common/mappers';
import { ModelProfileEntity } from '../profiles/entities/model-profile.entity';
import { User } from '../user/entities/user.entity';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(ModelProfileEntity)
    private readonly profiles: Repository<ModelProfileEntity>,
    @InjectRepository(ChatRoomEntity)
    private readonly rooms: Repository<ChatRoomEntity>,
    @InjectRepository(ChatMessageEntity)
    private readonly messages: Repository<ChatMessageEntity>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    await this.ensureAdminAccount();
  }

  async register(dto: RegisterDto) {
    const taken = await this.users.findOne({
      where: { username: dto.username.toLowerCase() },
    });
    if (taken) {
      throw new ConflictException('Username is already in use.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.users.create({
      username: dto.username.toLowerCase(),
      passwordHash,
      role: dto.role,
      status: 'ACTIVE',
    });
    await this.users.save(user);

    if (dto.role === 'MODEL') {
      await this.profiles.save(
        this.profiles.create({
          userId: user.id,
          name: user.username,
          age: 24,
          height: 170,
          category: ['fashion'],
          region: 'Seoul',
          price: 'Negotiable',
          rating: 0,
          reviewCount: 0,
          images: [avatarUrl(user.username)],
          style: 'Minimal',
          description: '',
        }),
      );
    }

    const userId = String(user.id);
    await this.seedWelcomeRoom(userId);
    return this.buildTokenResponse(user);
  }

  async login(username: string, password: string) {
    const user = await this.users.findOne({
      where: { username: username.toLowerCase() },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid username or password.');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid username or password.');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is suspended.');
    }

    return this.buildTokenResponse(user);
  }

  async me(userId: string) {
    const user = await this.users.findOne({ where: { id: Number(userId) } });
    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      id: String(user.id),
      username: user.username,
      role: user.role,
      status: user.status,
    };
  }

  private buildTokenResponse(user: User) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      access_token: this.jwt.sign(payload),
      user: {
        id: String(user.id),
        username: user.username,
        role: user.role,
        status: user.status,
      },
    };
  }

  private async ensureAdminAccount() {
    const username = this.config.get<string>('ADMIN_USERNAME')?.toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');

    if (!username || !password) {
      return;
    }

    const existing = await this.users.findOne({ where: { username } });
    if (existing) {
      existing.role = 'ADMIN';
      existing.status = 'ACTIVE';
      await this.users.save(existing);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await this.users.save(
      this.users.create({
        username,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
      }),
    );
  }

  private participantsKey(a: string, b: string): string {
    return [a, b].sort((x, y) => x.localeCompare(y)).join('|');
  }

  private async seedWelcomeRoom(userId: string): Promise<void> {
    const model = await this.users.findOne({
      where: { role: 'MODEL' },
      order: { id: 'ASC' },
    });
    if (!model) return;

    const otherId = String(model.id);
    const key = this.participantsKey(userId, otherId);
    const existing = await this.rooms.findOne({ where: { participantsKey: key } });
    if (existing) return;

    const room = this.rooms.create({
      participantsKey: key,
      participantIds: [userId, otherId].sort((x, y) => x.localeCompare(y)),
      lastMessage: 'Welcome to AdMatch.',
      lastMessageAt: new Date(),
    });
    await this.rooms.save(room);

    const seed = [
      {
        roomId: room.id,
        senderId: otherId,
        text: 'Thanks for checking my portfolio.',
      },
      {
        roomId: room.id,
        senderId: otherId,
        text: 'Welcome to AdMatch.',
      },
    ];
    for (const row of seed) {
      await this.messages.save(this.messages.create(row));
    }
  }
}
