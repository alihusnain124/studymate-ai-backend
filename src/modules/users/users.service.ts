import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { In, Repository } from "typeorm";
import { Country } from "../countries/entities/country.entity";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UpdateStudentProfileDto } from "./dto/update-student-profile.dto";
import { UpdateMyConsultantProfileDto } from "./dto/update-my-consultant-profile.dto";
import { User, UserRole } from "./entities/user.entity";
import { StudentProfile } from "./entities/student-profile.entity";
import { ConsultantProfile } from "./entities/consultant-profile.entity";

export interface MyProfile {
  user: User;
  studentProfile: StudentProfile | null;
  consultantProfile: ConsultantProfile | null;
}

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
    @InjectRepository(Country)
    private readonly countriesRepository: Repository<Country>,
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
      avatarUrl: createUserDto.avatarUrl ?? null,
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

  /** The signed-in user plus whichever role profile they own. */
  async getMyProfile(userId: string): Promise<MyProfile> {
    const user = await this.findOne(userId);

    return {
      user,
      studentProfile:
        user.role === UserRole.STUDENT
          ? await this.studentProfilesRepository.findOne({ where: { userId } })
          : null,
      consultantProfile:
        user.role === UserRole.CONSULTANT
          ? await this.consultantProfilesRepository.findOne({
              where: { userId },
              relations: ["countries"],
            })
          : null,
    };
  }

  async setAvatar(userId: string, avatarUrl: string): Promise<User> {
    await this.usersRepository.update(userId, { avatarUrl });
    return this.findOne(userId);
  }

  /**
   * Onboarding's personal-details step for students. Completing it is what
   * flips `isOnboarded`, so the app stops routing them back here.
   */
  async updateStudentProfile(userId: string, dto: UpdateStudentProfileDto): Promise<StudentProfile> {
    const profile = await this.studentProfilesRepository.findOne({ where: { userId } });

    if (!profile) {
      throw new NotFoundException("No student profile for this account");
    }

    const { fullName, ...profileFields } = dto;
    Object.assign(profile, this.nullifyBlanks(profileFields));
    const saved = await this.studentProfilesRepository.save(profile);

    await this.usersRepository.update(userId, { fullName, isOnboarded: true });

    return saved;
  }

  /** The consultant counterpart: identity plus the practice details students see. */
  async updateConsultantProfile(
    userId: string,
    dto: UpdateMyConsultantProfileDto,
  ): Promise<ConsultantProfile> {
    const profile = await this.consultantProfilesRepository.findOne({
      where: { userId },
      relations: ["countries"],
    });

    if (!profile) {
      throw new NotFoundException("No consultant profile for this account");
    }

    const { fullName, countryIds, ...profileFields } = dto;
    Object.assign(profile, this.nullifyBlanks(profileFields));

    if (countryIds !== undefined) {
      profile.countries =
        countryIds.length > 0 ? await this.countriesRepository.findBy({ id: In(countryIds) }) : [];
    }

    const saved = await this.consultantProfilesRepository.save(profile);

    await this.usersRepository.update(userId, { fullName, isOnboarded: true });

    return saved;
  }

  /**
   * Optional fields arrive as "" from a form the user left blank — store them
   * as NULL so "not provided" reads the same however it was submitted.
   */
  private nullifyBlanks<T extends object>(fields: T): T {
    return Object.fromEntries(
      Object.entries(fields)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [
          key,
          typeof value === "string" && value.trim() === "" ? null : value,
        ]),
    ) as T;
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
