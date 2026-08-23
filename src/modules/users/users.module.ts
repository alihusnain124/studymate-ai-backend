import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Country } from "../countries/entities/country.entity";
import { User } from "./entities/user.entity";
import { StudentProfile } from "./entities/student-profile.entity";
import { ConsultantProfile } from "./entities/consultant-profile.entity";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
  imports: [TypeOrmModule.forFeature([User, StudentProfile, ConsultantProfile, Country])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
