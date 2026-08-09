import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { Application } from "../applications/entities/application.entity";
import { Country } from "../countries/entities/country.entity";
import { UserRole } from "../users/entities/user.entity";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { UpdateConsultantProfileDto } from "./dto/update-consultant-profile.dto";

export interface ConsultantListItem {
  id: string;
  fullName: string;
  title: string;
  bio: string | null;
  rating: number | null;
  isAvailable: boolean;
  isActive: boolean;
  countries: Country[];
  studentsCount: number;
}

export interface MyStudent {
  studentId: string;
  fullName: string;
  email: string;
  applications: Application[];
}

@Injectable()
export class ConsultantsService {
  constructor(
    @InjectRepository(ConsultantProfile)
    private readonly consultantProfilesRepository: Repository<ConsultantProfile>,
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    @InjectRepository(Country)
    private readonly countriesRepository: Repository<Country>,
  ) {}

  async list(
    user: AuthenticatedUser,
    params: { q?: string; countryId?: string; includeUnavailable?: boolean },
  ): Promise<ConsultantListItem[]> {
    const qb = this.consultantProfilesRepository
      .createQueryBuilder("consultant")
      .leftJoinAndSelect("consultant.user", "user")
      .leftJoinAndSelect("consultant.countries", "country")
      .addSelect(
        (subQuery) =>
          subQuery
            .select('COUNT(DISTINCT app."studentId")', "studentsCount")
            .from(Application, "app")
            .where('app."consultantId" = consultant.id'),
        "studentsCount",
      )
      .where("user.isActive = :active", { active: true });

    const includeUnavailable = params.includeUnavailable && user.role === UserRole.ADMIN;
    if (!includeUnavailable) {
      qb.andWhere("consultant.isAvailable = :available", { available: true });
    }

    if (params.q) {
      qb.andWhere("user.fullName ILIKE :q", { q: `%${params.q}%` });
    }

    if (params.countryId) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM consultant_profile_countries cpc WHERE cpc."consultantProfileId" = consultant.id AND cpc."countryId" = :countryId)',
        { countryId: params.countryId },
      );
    }

    const { entities, raw } = await qb.getRawAndEntities();

    return entities.map((consultant, index) => ({
      id: consultant.id,
      fullName: consultant.user.fullName,
      title: consultant.title ?? "Study Abroad Consultant",
      bio: consultant.bio,
      rating: consultant.rating != null ? Number(consultant.rating) : null,
      isAvailable: consultant.isAvailable,
      isActive: consultant.user.isActive,
      countries: consultant.countries ?? [],
      studentsCount: Number(raw[index]?.studentsCount ?? 0),
    }));
  }

  async myStudents(user: AuthenticatedUser): Promise<MyStudent[]> {
    const consultantProfile = await this.consultantProfilesRepository.findOne({
      where: { userId: user.id },
    });
    if (!consultantProfile) {
      throw new ForbiddenException("Only consultant accounts have students");
    }

    const applications = await this.applicationsRepository.find({
      where: { consultantId: consultantProfile.id },
      relations: ["student", "student.user", "country", "university", "program"],
      order: { updatedAt: "DESC" },
    });

    const byStudent = new Map<string, MyStudent>();
    for (const application of applications) {
      const studentId = application.student.userId;
      if (!byStudent.has(studentId)) {
        byStudent.set(studentId, {
          studentId,
          fullName: application.student.user.fullName,
          email: application.student.user.email,
          applications: [],
        });
      }
      byStudent.get(studentId)!.applications.push(application);
    }

    return Array.from(byStudent.values());
  }

  async update(id: string, dto: UpdateConsultantProfileDto): Promise<ConsultantProfile> {
    const consultant = await this.consultantProfilesRepository.findOne({
      where: { id },
      relations: ["user", "countries"],
    });
    if (!consultant) {
      throw new NotFoundException(`Consultant with id ${id} not found`);
    }

    if (dto.title !== undefined) consultant.title = dto.title;
    if (dto.bio !== undefined) consultant.bio = dto.bio;
    if (dto.rating !== undefined) consultant.rating = dto.rating != null ? String(dto.rating) : null;
    if (dto.isAvailable !== undefined) consultant.isAvailable = dto.isAvailable;
    if (dto.countryIds !== undefined) {
      consultant.countries =
        dto.countryIds.length > 0 ? await this.countriesRepository.findBy({ id: In(dto.countryIds) }) : [];
    }

    return this.consultantProfilesRepository.save(consultant);
  }
}
