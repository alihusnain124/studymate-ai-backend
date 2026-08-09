import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Application } from "./entities/application.entity";
import { StudentProfile } from "../users/entities/student-profile.entity";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { Country } from "../countries/entities/country.entity";
import { University } from "../universities/entities/university.entity";
import { Program } from "../programs/entities/program.entity";
import { UserRole } from "../users/entities/user.entity";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { CreateApplicationDto } from "./dto/create-application.dto";
import { UpdateApplicationDto } from "./dto/update-application.dto";
import { AssignConsultantDto } from "./dto/assign-consultant.dto";

const APPLICATION_RELATIONS = [
  "student",
  "student.user",
  "country",
  "university",
  "program",
  "consultant",
  "consultant.user",
];

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    @InjectRepository(StudentProfile)
    private readonly studentProfilesRepository: Repository<StudentProfile>,
    @InjectRepository(ConsultantProfile)
    private readonly consultantProfilesRepository: Repository<ConsultantProfile>,
    @InjectRepository(Country)
    private readonly countriesRepository: Repository<Country>,
    @InjectRepository(University)
    private readonly universitiesRepository: Repository<University>,
    @InjectRepository(Program)
    private readonly programsRepository: Repository<Program>,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateApplicationDto): Promise<Application> {
    const studentProfile = await this.studentProfilesRepository.findOne({
      where: { userId: user.id },
    });

    if (!studentProfile) {
      throw new ForbiddenException("Only student accounts can create applications");
    }

    const [country, university, program] = await Promise.all([
      this.countriesRepository.findOne({ where: { id: dto.countryId } }),
      this.universitiesRepository.findOne({ where: { id: dto.universityId } }),
      this.programsRepository.findOne({ where: { id: dto.programId } }),
    ]);

    if (!country) throw new BadRequestException("Selected country does not exist");
    if (!university) throw new BadRequestException("Selected university does not exist");
    if (!program) throw new BadRequestException("Selected program does not exist");
    if (university.countryId !== country.id) {
      throw new BadRequestException("Selected university does not belong to the selected country");
    }
    if (program.universityId !== university.id) {
      throw new BadRequestException("Selected program does not belong to the selected university");
    }

    let consultantId: string | undefined;
    if (dto.consultantId) {
      const consultant = await this.consultantProfilesRepository.findOne({
        where: { id: dto.consultantId },
        relations: ["user"],
      });
      if (!consultant) {
        throw new BadRequestException("Selected consultant does not exist");
      }
      if (!consultant.user.isActive || !consultant.isAvailable) {
        throw new BadRequestException("Selected consultant is not currently available");
      }
      consultantId = consultant.id;
    }

    const application = this.applicationsRepository.create({
      studentId: studentProfile.id,
      consultantId,
      countryId: dto.countryId,
      universityId: dto.universityId,
      programId: dto.programId,
      degreeLevel: dto.degreeLevel,
      intakeTerm: dto.intakeTerm,
      intakeYear: dto.intakeYear,
    });

    return this.applicationsRepository.save(application);
  }

  async findAllForUser(user: AuthenticatedUser): Promise<Application[]> {
    if (user.role === UserRole.ADMIN) {
      return this.applicationsRepository.find({
        relations: APPLICATION_RELATIONS,
        order: { createdAt: "DESC" },
      });
    }

    if (user.role === UserRole.STUDENT) {
      const studentProfile = await this.studentProfilesRepository.findOne({
        where: { userId: user.id },
      });
      if (!studentProfile) return [];

      return this.applicationsRepository.find({
        where: { studentId: studentProfile.id },
        relations: APPLICATION_RELATIONS,
        order: { createdAt: "DESC" },
      });
    }

    // CONSULTANT: only applications explicitly assigned to this consultant.
    const consultantProfile = await this.consultantProfilesRepository.findOne({
      where: { userId: user.id },
    });
    if (!consultantProfile) return [];

    return this.applicationsRepository.find({
      where: { consultantId: consultantProfile.id },
      relations: APPLICATION_RELATIONS,
      order: { createdAt: "DESC" },
    });
  }

  async findOne(id: string, user: AuthenticatedUser): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
      relations: APPLICATION_RELATIONS,
    });

    if (!application) {
      throw new NotFoundException(`Application with id ${id} not found`);
    }

    if (user.role === UserRole.ADMIN) {
      return application;
    }

    if (user.role === UserRole.STUDENT && application.student.userId === user.id) {
      return application;
    }

    if (user.role === UserRole.CONSULTANT) {
      const consultantProfile = await this.consultantProfilesRepository.findOne({
        where: { userId: user.id },
      });
      if (consultantProfile && application.consultantId === consultantProfile.id) {
        return application;
      }
    }

    throw new ForbiddenException("You do not have access to this application");
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateApplicationDto): Promise<Application> {
    const application = await this.findOne(id, user);
    Object.assign(application, dto);
    return this.applicationsRepository.save(application);
  }

  async assignConsultant(
    id: string,
    user: AuthenticatedUser,
    dto: AssignConsultantDto,
  ): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
      relations: ["student"],
    });

    if (!application) {
      throw new NotFoundException(`Application with id ${id} not found`);
    }

    const isOwner = user.role === UserRole.STUDENT && application.student.userId === user.id;
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException("You cannot change the consultant on this application");
    }

    if (dto.consultantId === null) {
      application.consultantId = null;
    } else {
      const consultant = await this.consultantProfilesRepository.findOne({
        where: { id: dto.consultantId },
        relations: ["user"],
      });
      if (!consultant) {
        throw new BadRequestException("Selected consultant does not exist");
      }
      if (isOwner && (!consultant.user.isActive || !consultant.isAvailable)) {
        throw new BadRequestException("Selected consultant is not currently available");
      }
      application.consultantId = consultant.id;
    }

    await this.applicationsRepository.save(application);
    return this.findOne(id, user);
  }
}
