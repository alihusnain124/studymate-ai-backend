import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { Application } from "../applications/entities/application.entity";
import { Country } from "../countries/entities/country.entity";
import { ConsultantsController } from "./consultants.controller";
import { ConsultantsService } from "./consultants.service";

@Module({
  imports: [TypeOrmModule.forFeature([ConsultantProfile, Application, Country])],
  controllers: [ConsultantsController],
  providers: [ConsultantsService],
  exports: [ConsultantsService],
})
export class ConsultantsModule {}
