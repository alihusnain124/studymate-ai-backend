import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User, UserRole } from "./entities/user.entity";
import { StudentProfile } from "./entities/student-profile.entity";
import { ConsultantProfile } from "./entities/consultant-profile.entity";

const SALT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(StudentProfile)
    private readonly studentProfilesRepository: Repository<StudentProfile>,
    @InjectRepository(ConsultantProfile)
    private readonly consultantProfilesRepository: Repository<ConsultantProfile>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException("A user with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, SALT_ROUNDS);
    const role = createUserDto.role ?? UserRole.STUDENT;

    const user = this.usersRepository.create({
      email: createUserDto.email,
      fullName: createUserDto.fullName,
      password: hashedPassword,
      role,
    });
    const saved = await this.usersRepository.save(user);

    if (role === UserRole.STUDENT) {
      await this.studentProfilesRepository.save(
        this.studentProfilesRepository.create({ userId: saved.id }),
      );
    } else if (role === UserRole.CONSULTANT) {
      await this.consultantProfilesRepository.save(
        this.consultantProfilesRepository.create({ userId: saved.id }),
      );
    }

    return saved;
  }

  findAll(role?: UserRole): Promise<User[]> {
    return this.usersRepository.find({ where: role ? { role } : {} });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return user;
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder("user")
      .addSelect("user.password")
      .where("user.email = :email", { email })
      .getOne();
  }

  findByEmailVerificationTokenHash(hash: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder("user")
      .addSelect(["user.emailVerificationTokenHash", "user.emailVerificationExpires"])
      .where("user.emailVerificationTokenHash = :hash", { hash })
      .getOne();
  }

  findByPasswordResetTokenHash(hash: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder("user")
      .addSelect(["user.passwordResetTokenHash", "user.passwordResetExpires"])
      .where("user.passwordResetTokenHash = :hash", { hash })
      .getOne();
  }

  async setEmailVerificationToken(userId: string, hash: string, expires: Date): Promise<void> {
    await this.usersRepository.update(userId, {
      emailVerificationTokenHash: hash,
      emailVerificationExpires: expires,
    });
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.usersRepository.update(userId, {
      isEmailVerified: true,
      emailVerificationTokenHash: null,
      emailVerificationExpires: null,
    });
  }

  async setPasswordResetToken(userId: string, hash: string, expires: Date): Promise<void> {
    await this.usersRepository.update(userId, {
      passwordResetTokenHash: hash,
      passwordResetExpires: expires,
    });
  }

  async resetPassword(userId: string, newPassword: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.usersRepository.update(userId, {
      password: hashedPassword,
      passwordResetTokenHash: null,
      passwordResetExpires: null,
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateUserDto);
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
  }
}
