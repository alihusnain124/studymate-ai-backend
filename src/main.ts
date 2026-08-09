import "reflect-metadata";
import { Logger, ValidationPipe, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import compression from "compression";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app/app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger("Bootstrap");

  const configService = app.get(ConfigService);

  const apiPrefix = configService.get<string>("app.apiPrefix") ?? "api";
  const corsOrigin = configService.get<string>("app.corsOrigin") ?? "http://localhost:3000";
  const port = configService.get<number>("app.port") ?? 4000;

  app.setGlobalPrefix(apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get<string>("app.apiVersion") ?? "1",
  });

  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());
  app.enableCors({
    origin: corsOrigin === "*" ? true : corsOrigin.split(","),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle("StudyMate AI API")
    .setDescription(
      "AI-powered study-abroad visa & university application assistant — API documentation",
    )
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${apiPrefix}/docs`, app, swaggerDocument);

  app.enableShutdownHooks();

  await app.listen(port);

  const baseUrl = `http://localhost:${port}`;
  logger.log(`Application is running on: ${baseUrl}/${apiPrefix}`);
  logger.log(`Swagger docs available at: ${baseUrl}/${apiPrefix}/docs`);
}

void bootstrap();
