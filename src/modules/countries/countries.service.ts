import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Country } from "./entities/country.entity";
import { CreateCountryDto } from "./dto/create-country.dto";
import { UpdateCountryDto } from "./dto/update-country.dto";

@Injectable()
export class CountriesService {
  constructor(
    @InjectRepository(Country)
    private readonly countriesRepository: Repository<Country>,
  ) {}

  async create(dto: CreateCountryDto): Promise<Country> {
    const existing = await this.countriesRepository.findOne({
      where: [{ name: dto.name }, { code: dto.code.toUpperCase() }],
    });
    if (existing) {
      throw new ConflictException("A country with this name or code already exists");
    }
    const country = this.countriesRepository.create({ ...dto, code: dto.code.toUpperCase() });
    return this.countriesRepository.save(country);
  }

  findAll(activeOnly = true): Promise<Country[]> {
    return this.countriesRepository.find({
      where: activeOnly ? { active: true } : {},
      order: { name: "ASC" },
    });
  }

  async findOne(id: string): Promise<Country> {
    const country = await this.countriesRepository.findOne({ where: { id } });
    if (!country) {
      throw new NotFoundException(`Country with id ${id} not found`);
    }
    return country;
  }

  async update(id: string, dto: UpdateCountryDto): Promise<Country> {
    const country = await this.findOne(id);
    Object.assign(country, dto, dto.code ? { code: dto.code.toUpperCase() } : {});
    return this.countriesRepository.save(country);
  }

  async disable(id: string): Promise<Country> {
    const country = await this.findOne(id);
    country.active = false;
    return this.countriesRepository.save(country);
  }
}
