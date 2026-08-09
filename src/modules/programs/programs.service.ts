import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Program } from "./entities/program.entity";
import { CreateProgramDto } from "./dto/create-program.dto";
import { UpdateProgramDto } from "./dto/update-program.dto";

@Injectable()
export class ProgramsService {
  constructor(
    @InjectRepository(Program)
    private readonly programsRepository: Repository<Program>,
  ) {}

  create(dto: CreateProgramDto): Promise<Program> {
    const program = this.programsRepository.create(dto);
    return this.programsRepository.save(program);
  }

  findAll(universityId?: string, activeOnly = true): Promise<Program[]> {
    return this.programsRepository.find({
      where: {
        ...(universityId ? { universityId } : {}),
        ...(activeOnly ? { active: true } : {}),
      },
      order: { name: "ASC" },
    });
  }

  async findOne(id: string): Promise<Program> {
    const program = await this.programsRepository.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException(`Program with id ${id} not found`);
    }
    return program;
  }

  async update(id: string, dto: UpdateProgramDto): Promise<Program> {
    const program = await this.findOne(id);
    Object.assign(program, dto);
    return this.programsRepository.save(program);
  }

  async disable(id: string): Promise<Program> {
    const program = await this.findOne(id);
    program.active = false;
    return this.programsRepository.save(program);
  }
}
