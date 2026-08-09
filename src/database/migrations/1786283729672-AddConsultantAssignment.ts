import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConsultantAssignment1786283729672 implements MigrationInterface {
    name = 'AddConsultantAssignment1786283729672'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."invitations_status_enum" AS ENUM('pending', 'accepted', 'expired')`);
        await queryRunner.query(`CREATE TABLE "invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "email" character varying(255) NOT NULL, "consultantId" uuid NOT NULL, "tokenHash" character varying NOT NULL, "status" "public"."invitations_status_enum" NOT NULL DEFAULT 'pending', "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "acceptedByUserId" uuid, CONSTRAINT "PK_5dec98cfdfd562e4ad3648bbb07" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_97ab59cb592c7cec109741b592" ON "invitations" ("email") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_a6eb6f2543de8a5a4c148b32a1" ON "invitations" ("tokenHash") `);
        await queryRunner.query(`CREATE TABLE "consultant_profile_countries" ("consultantProfileId" uuid NOT NULL, "countryId" uuid NOT NULL, CONSTRAINT "PK_808a1ac7a7cc51538c6e8820476" PRIMARY KEY ("consultantProfileId", "countryId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4f8ad772d805bce1ac7edd039c" ON "consultant_profile_countries" ("consultantProfileId") `);
        await queryRunner.query(`CREATE INDEX "IDX_87c1e70060fc496fc7fcce89b5" ON "consultant_profile_countries" ("countryId") `);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "title" character varying`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "bio" text`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "rating" numeric(3,2)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "isAvailable" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "applications" ADD "consultantId" uuid`);
        await queryRunner.query(`ALTER TABLE "applications" ADD CONSTRAINT "FK_6a60a99aeeafecfc58e11b560ac" FOREIGN KEY ("consultantId") REFERENCES "consultant_profiles"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invitations" ADD CONSTRAINT "FK_028940821e5c510228bb02d42cc" FOREIGN KEY ("consultantId") REFERENCES "consultant_profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invitations" ADD CONSTRAINT "FK_3722ea7511a7ce9235525c1daa3" FOREIGN KEY ("acceptedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultant_profile_countries" ADD CONSTRAINT "FK_4f8ad772d805bce1ac7edd039c5" FOREIGN KEY ("consultantProfileId") REFERENCES "consultant_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "consultant_profile_countries" ADD CONSTRAINT "FK_87c1e70060fc496fc7fcce89b54" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultant_profile_countries" DROP CONSTRAINT "FK_87c1e70060fc496fc7fcce89b54"`);
        await queryRunner.query(`ALTER TABLE "consultant_profile_countries" DROP CONSTRAINT "FK_4f8ad772d805bce1ac7edd039c5"`);
        await queryRunner.query(`ALTER TABLE "invitations" DROP CONSTRAINT "FK_3722ea7511a7ce9235525c1daa3"`);
        await queryRunner.query(`ALTER TABLE "invitations" DROP CONSTRAINT "FK_028940821e5c510228bb02d42cc"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "FK_6a60a99aeeafecfc58e11b560ac"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "consultantId"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "isAvailable"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "rating"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "bio"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "title"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_87c1e70060fc496fc7fcce89b5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4f8ad772d805bce1ac7edd039c"`);
        await queryRunner.query(`DROP TABLE "consultant_profile_countries"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a6eb6f2543de8a5a4c148b32a1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_97ab59cb592c7cec109741b592"`);
        await queryRunner.query(`DROP TABLE "invitations"`);
        await queryRunner.query(`DROP TYPE "public"."invitations_status_enum"`);
    }

}
