import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { University } from "./entities/university.entity";
import { CreateUniversityDto } from "./dto/create-university.dto";
import { UpdateUniversityDto } from "./dto/update-university.dto";

@Injectable()
export class UniversitiesService {
  constructor(
    @InjectRepository(University)
    private readonly universitiesRepository: Repository<University>,
  ) {}

  create(dto: CreateUniversityDto): Promise<University> {
    const university = this.universitiesRepository.create(dto);
    return this.universitiesRepository.save(university);
  }

  findAll(countryId?: string, activeOnly = true): Promise<University[]> {
    return this.universitiesRepository.find({
      where: {
        ...(countryId ? { countryId } : {}),
        ...(activeOnly ? { active: true } : {}),
      },
      order: { name: "ASC" },
    });
  }

  async findOne(id: string): Promise<University> {
    const university = await this.universitiesRepository.findOne({ where: { id } });
    if (!university) {
      throw new NotFoundException(`University with id ${id} not found`);
    }
    return university;
  }

  async update(id: string, dto: UpdateUniversityDto): Promise<University> {
    const university = await this.findOne(id);
    Object.assign(university, dto);
    return this.universitiesRepository.save(university);
  }

  async disable(id: string): Promise<University> {
    const university = await this.findOne(id);
    university.active = false;
    return this.universitiesRepository.save(university);
  }
}
