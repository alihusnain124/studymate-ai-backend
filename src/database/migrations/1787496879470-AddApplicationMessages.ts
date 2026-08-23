import { MigrationInterface, QueryRunner } from "typeorm";

export class AddApplicationMessages1787496879470 implements MigrationInterface {
    name = 'AddApplicationMessages1787496879470'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "application_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "applicationId" uuid NOT NULL, "senderId" uuid NOT NULL, "content" text NOT NULL, "readAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_ef4ec0c30a4af3ac30b8fde86d3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9007db060434238c696d4bf0b0" ON "application_messages" ("applicationId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "application_messages" ADD CONSTRAINT "FK_1a3f419689e664b533fb4ad82ba" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "application_messages" ADD CONSTRAINT "FK_aa1badd72a6b95c89a83914fda1" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "application_messages" DROP CONSTRAINT "FK_aa1badd72a6b95c89a83914fda1"`);
        await queryRunner.query(`ALTER TABLE "application_messages" DROP CONSTRAINT "FK_1a3f419689e664b533fb4ad82ba"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9007db060434238c696d4bf0b0"`);
        await queryRunner.query(`DROP TABLE "application_messages"`);
    }

}
