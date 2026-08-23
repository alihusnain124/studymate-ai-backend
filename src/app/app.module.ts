import { ClassSerializerInterceptor, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { AllExceptionsFilter } from "../common/filters/all-exceptions.filter";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { ResponseInterceptor } from "../common/interceptors/response.interceptor";
import appConfig from "../config/app.config";
import databaseConfig from "../config/database.config";
import jwtConfig from "../config/jwt.config";
import aiConfig from "../config/ai.config";
import mailConfig from "../config/mail.config";
import redisConfig from "../config/redis.config";
import throttlerConfig from "../config/throttler.config";
import { validationSchema } from "../config/validation.schema";
import { DatabaseModule } from "../database/database.module";
import { RedisModule } from "../redis/redis.module";
import { AuthModule } from "../modules/auth/auth.module";
import { UsersModule } from "../modules/users/users.module";
import { MailModule } from "../modules/mail/mail.module";
import { CountriesModule } from "../modules/countries/countries.module";
import { UniversitiesModule } from "../modules/universities/universities.module";
import { ProgramsModule } from "../modules/programs/programs.module";
import { ApplicationsModule } from "../modules/applications/applications.module";
import { DocumentsModule } from "../modules/documents/documents.module";
import { AiModule } from "../modules/ai/ai.module";
import { ChatModule } from "../modules/chat/chat.module";
import { MessagesModule } from "../modules/messages/messages.module";
import { ConsultantsModule } from "../modules/consultants/consultants.module";
import { InvitationsModule } from "../modules/invitations/invitations.module";
import { HealthModule } from "../modules/health/health.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env"],
      load: [appConfig, databaseConfig, jwtConfig, throttlerConfig, mailConfig, redisConfig, aiConfig],
      validationSchema,
      validationOptions: { abortEarly: false },
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.get<number>("throttler.ttl") ?? 60000,
          limit: configService.get<number>("throttler.limit") ?? 100,
        },
      ],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>("redis.host"),
          port: configService.get<number>("redis.port"),
        },
      }),
    }),
    DatabaseModule,
    RedisModule,
    AuthModule,
    UsersModule,
    MailModule,
    CountriesModule,
    UniversitiesModule,
    ProgramsModule,
    ApplicationsModule,
    DocumentsModule,
    AiModule,
    ChatModule,
    MessagesModule,
    ConsultantsModule,
    InvitationsModule,
    HealthModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
  ],
})
export class AppModule {}
