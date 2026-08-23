import { MigrationInterface, QueryRunner } from "typeorm";

export class AddApplicationDocuments1787494154094 implements MigrationInterface {
  name = "AddApplicationDocuments1787494154094";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."application_documents_type_enum" AS ENUM('passport', 'academic_transcript', 'degree_certificate', 'english_test', 'statement_of_purpose', 'recommendation_letter', 'cv', 'financial_proof', 'passport_photo', 'other')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."application_documents_status_enum" AS ENUM('uploaded', 'under_review', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."application_documents_aireviewstatus_enum" AS ENUM('pending', 'processing', 'completed', 'failed', 'skipped')`,
    );
    await queryRunner.query(
      `CREATE TABLE "application_documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "applicationId" uuid NOT NULL, "uploadedById" uuid, "type" "public"."application_documents_type_enum" NOT NULL, "originalName" character varying(255) NOT NULL, "storedName" character varying(255) NOT NULL, "url" character varying NOT NULL, "mimeType" character varying(100) NOT NULL, "sizeBytes" integer NOT NULL, "status" "public"."application_documents_status_enum" NOT NULL DEFAULT 'uploaded', "reviewNotes" text, "aiReviewStatus" "public"."application_documents_aireviewstatus_enum" NOT NULL DEFAULT 'pending', "aiSummary" text, "aiIssues" jsonb, "aiReviewedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_592142aa992e003beadf1409e9e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa1747f54494a479d3582aa963" ON "application_documents" ("applicationId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "application_documents" ADD CONSTRAINT "FK_fa1747f54494a479d3582aa9631" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_documents" ADD CONSTRAINT "FK_440c8ccd1f98f8219e2f9d6260f" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application_documents" DROP CONSTRAINT "FK_440c8ccd1f98f8219e2f9d6260f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "application_documents" DROP CONSTRAINT "FK_fa1747f54494a479d3582aa9631"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa1747f54494a479d3582aa963"`,
    );
    await queryRunner.query(`DROP TABLE "application_documents"`);
    await queryRunner.query(
      `DROP TYPE "public"."application_documents_aireviewstatus_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."application_documents_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."application_documents_type_enum"`,
    );
  }
}
