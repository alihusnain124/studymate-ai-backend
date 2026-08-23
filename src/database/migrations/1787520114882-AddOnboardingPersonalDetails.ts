import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOnboardingPersonalDetails1787520114882 implements MigrationInterface {
    name = 'AddOnboardingPersonalDetails1787520114882'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "isOnboarded" boolean NOT NULL DEFAULT false`);

        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "fatherName" character varying(150)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "motherName" character varying(150)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "gender" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "maritalStatus" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "nationality" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "cnic" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "passportNumber" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "passportExpiry" date`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "address" text`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "city" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "highestQualification" character varying(150)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "emergencyContactName" character varying(150)`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD "emergencyContactPhone" character varying(30)`);

        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "fatherName" character varying(150)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "gender" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "dateOfBirth" date`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "nationality" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "cnic" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "passportNumber" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "officeAddress" text`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "city" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "licenseNumber" character varying(60)`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "yearsOfExperience" integer`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" ADD "websiteUrl" character varying`);

        // Admins never pass through the onboarding flow, so they start complete.
        // Existing students and consultants are left false on purpose — they get
        // the new personal-details step the next time they sign in.
        await queryRunner.query(`UPDATE "users" SET "isOnboarded" = true WHERE "role" = 'admin'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "websiteUrl"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "yearsOfExperience"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "licenseNumber"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "city"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "officeAddress"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "passportNumber"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "cnic"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "nationality"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "dateOfBirth"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "gender"`);
        await queryRunner.query(`ALTER TABLE "consultant_profiles" DROP COLUMN "fatherName"`);

        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "emergencyContactPhone"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "emergencyContactName"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "highestQualification"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "city"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "address"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "passportExpiry"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "passportNumber"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "cnic"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "nationality"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "maritalStatus"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "gender"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "motherName"`);
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP COLUMN "fatherName"`);

        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "isOnboarded"`);
    }

}
