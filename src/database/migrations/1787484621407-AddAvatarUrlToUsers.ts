import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAvatarUrlToUsers1787484621407 implements MigrationInterface {
    name = 'AddAvatarUrlToUsers1787484621407'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatarUrl" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatarUrl"`);
    }

}
