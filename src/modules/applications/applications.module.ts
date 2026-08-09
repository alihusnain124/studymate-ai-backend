import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Application } from "./entities/application.entity";
import { StudentProfile } from "../users/entities/student-profile.entity";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { Country } from "../countries/entities/country.entity";
import { University } from "../universities/entities/university.entity";
import { Program } from "../programs/entities/program.entity";
import { ApplicationsController } from "./applications.controller";
import { ApplicationsService } from "./applications.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Application,
      StudentProfile,
      ConsultantProfile,
      Country,
      University,
      Program,
    ]),
  ],
  controllers: [ApplicationsController],
  providers: [ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
