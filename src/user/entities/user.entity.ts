import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type AppUserRole = 'ADVERTISER' | 'MODEL' | 'ADMIN';
export type AppUserStatus = 'ACTIVE' | 'SUSPENDED';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 32 })
  username: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ type: 'varchar', length: 20 })
  role: AppUserRole;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: AppUserStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
