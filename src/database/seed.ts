import "reflect-metadata";
import * as bcrypt from "bcrypt";
import { dataSourceOptions } from "./data-source";
import { DataSource } from "typeorm";
import { Country } from "../modules/countries/entities/country.entity";
import { University } from "../modules/universities/entities/university.entity";
import { Program } from "../modules/programs/entities/program.entity";
import {
  Application,
  ApplicationStatus,
  DegreeLevel,
  IntakeTerm,
} from "../modules/applications/entities/application.entity";
import { User, UserRole } from "../modules/users/entities/user.entity";
import { StudentProfile } from "../modules/users/entities/student-profile.entity";
import { ConsultantProfile } from "../modules/users/entities/consultant-profile.entity";

const SALT_ROUNDS = 10;
const SEED_PASSWORD = "Passw0rd!";

interface SeedProgram {
  name: string;
  degreeLevel: DegreeLevel;
  durationMonths: number;
}

interface SeedUniversity {
  name: string;
  city: string;
  website: string;
  programs: SeedProgram[];
}

interface SeedCountry {
  name: string;
  code: string;
  flagEmoji: string;
  visaAuthority: string;
  universities: SeedUniversity[];
}

const SEED_DATA: SeedCountry[] = [
  {
    name: "United Kingdom",
    code: "UK",
    flagEmoji: "🇬🇧",
    visaAuthority: "UK Home Office / UKVI",
    universities: [
      {
        name: "University of Manchester",
        city: "Manchester",
        website: "https://manchester.ac.uk",
        programs: [
          { name: "MSc Data Science", degreeLevel: DegreeLevel.MASTERS, durationMonths: 12 },
          { name: "BSc Computer Science", degreeLevel: DegreeLevel.BACHELORS, durationMonths: 36 },
        ],
      },
      {
        name: "University of Edinburgh",
        city: "Edinburgh",
        website: "https://ed.ac.uk",
        programs: [
          { name: "MSc Artificial Intelligence", degreeLevel: DegreeLevel.MASTERS, durationMonths: 12 },
        ],
      },
    ],
  },
  {
    name: "Canada",
    code: "CA",
    flagEmoji: "🇨🇦",
    visaAuthority: "Immigration, Refugees and Citizenship Canada (IRCC)",
    universities: [
      {
        name: "Toronto Metropolitan University",
        city: "Toronto",
        website: "https://torontomu.ca",
        programs: [{ name: "MBA", degreeLevel: DegreeLevel.MASTERS, durationMonths: 20 }],
      },
      {
        name: "University of British Columbia",
        city: "Vancouver",
        website: "https://ubc.ca",
        programs: [
          { name: "MSc Computer Science", degreeLevel: DegreeLevel.MASTERS, durationMonths: 24 },
        ],
      },
    ],
  },
  {
    name: "Australia",
    code: "AU",
    flagEmoji: "🇦🇺",
    visaAuthority: "Department of Home Affairs",
    universities: [
      {
        name: "Monash University",
        city: "Melbourne",
        website: "https://monash.edu",
        programs: [{ name: "BSc Nursing", degreeLevel: DegreeLevel.BACHELORS, durationMonths: 36 }],
      },
    ],
  },
  {
    name: "United States",
    code: "US",
    flagEmoji: "🇺🇸",
    visaAuthority: "U.S. Department of State",
    universities: [
      {
        name: "Arizona State University",
        city: "Tempe",
        website: "https://asu.edu",
        programs: [
          { name: "MS Computer Science", degreeLevel: DegreeLevel.MASTERS, durationMonths: 18 },
        ],
      },
    ],
  },
  {
    name: "Germany",
    code: "DE",
    flagEmoji: "🇩🇪",
    visaAuthority: "German Federal Foreign Office",
    universities: [
      {
        name: "RWTH Aachen University",
        city: "Aachen",
        website: "https://rwth-aachen.de",
        programs: [
          { name: "MSc Mechanical Engineering", degreeLevel: DegreeLevel.MASTERS, durationMonths: 24 },
        ],
      },
      {
        name: "Technical University of Munich",
        city: "Munich",
        website: "https://tum.de",
        programs: [
          { name: "MSc Computer Science", degreeLevel: DegreeLevel.MASTERS, durationMonths: 24 },
        ],
      },
    ],
  },
];

async function seed() {
  const dataSource = new DataSource(dataSourceOptions);
  await dataSource.initialize();

  const countryRepo = dataSource.getRepository(Country);
  const universityRepo = dataSource.getRepository(University);
  const programRepo = dataSource.getRepository(Program);

  for (const countrySeed of SEED_DATA) {
    let country = await countryRepo.findOne({ where: { code: countrySeed.code } });
    if (!country) {
      country = await countryRepo.save(
        countryRepo.create({
          name: countrySeed.name,
          code: countrySeed.code,
          flagEmoji: countrySeed.flagEmoji,
          visaAuthority: countrySeed.visaAuthority,
        }),
      );
      console.log(`Created country: ${country.name}`);
    }

    for (const universitySeed of countrySeed.universities) {
      let university = await universityRepo.findOne({
        where: { name: universitySeed.name, countryId: country.id },
      });
      if (!university) {
        university = await universityRepo.save(
          universityRepo.create({
            name: universitySeed.name,
            city: universitySeed.city,
            website: universitySeed.website,
            countryId: country.id,
          }),
        );
        console.log(`  Created university: ${university.name}`);
      }

      for (const programSeed of universitySeed.programs) {
        const existingProgram = await programRepo.findOne({
          where: { name: programSeed.name, universityId: university.id },
        });
        if (!existingProgram) {
          await programRepo.save(
            programRepo.create({
              name: programSeed.name,
              degreeLevel: programSeed.degreeLevel,
              durationMonths: programSeed.durationMonths,
              universityId: university.id,
            }),
          );
          console.log(`    Created program: ${programSeed.name}`);
        }
      }
    }
  }

  const userRepo = dataSource.getRepository(User);
  const studentProfileRepo = dataSource.getRepository(StudentProfile);
  const consultantProfileRepo = dataSource.getRepository(ConsultantProfile);
  const applicationRepo = dataSource.getRepository(Application);

  const hashedPassword = await bcrypt.hash(SEED_PASSWORD, SALT_ROUNDS);

  async function ensureUser(
    email: string,
    fullName: string,
    role: UserRole,
    isOnboarded = true,
  ): Promise<User> {
    let user = await userRepo.findOne({ where: { email } });
    if (!user) {
      user = await userRepo.save(
        userRepo.create({
          email,
          fullName,
          password: hashedPassword,
          role,
          isActive: true,
          isEmailVerified: true,
          isOnboarded,
        }),
      );
      console.log(`Created ${role} user: ${email}`);
    }
    return user;
  }

  await ensureUser("admin@studymate.ai", "Amina Malik", UserRole.ADMIN);

  const uk = await countryRepo.findOneOrFail({ where: { code: "UK" } });
  const ca = await countryRepo.findOneOrFail({ where: { code: "CA" } });
  const au = await countryRepo.findOneOrFail({ where: { code: "AU" } });
  const de = await countryRepo.findOneOrFail({ where: { code: "DE" } });

  const CONSULTANT_SEEDS = [
    {
      email: "sarah.chen@studymate.ai",
      fullName: "Sarah Chen",
      fatherName: "Wei Chen",
      cnic: "35202-1234567-1",
      phone: "+92 300 1112233",
      agencyName: "Horizon Education Consultants",
      licenseNumber: "REG-2016-1041",
      yearsOfExperience: 8,
      city: "Lahore",
      title: "Study Abroad Consultant",
      bio: "Helping students navigate UK and Canadian admissions for over 8 years.",
      rating: "4.80",
      isAvailable: true,
      countries: [uk, ca],
    },
    {
      email: "james.okafor@studymate.ai",
      fullName: "James Okafor",
      fatherName: "Emeka Okafor",
      cnic: "42101-7654321-3",
      phone: "+92 301 4455667",
      agencyName: "Northbridge Study Advisors",
      licenseNumber: "REG-2018-2277",
      yearsOfExperience: 6,
      city: "Karachi",
      title: "Study Abroad Consultant",
      bio: "Specializes in German and Canadian engineering programs.",
      rating: "4.50",
      isAvailable: true,
      countries: [de, ca],
    },
    {
      email: "priya.nair@studymate.ai",
      fullName: "Priya Nair",
      fatherName: "Rajan Nair",
      cnic: "61101-2233445-7",
      phone: "+92 302 7788990",
      agencyName: "Southern Cross Placements",
      licenseNumber: "REG-2020-3390",
      yearsOfExperience: 4,
      city: "Islamabad",
      title: "Study Abroad Consultant",
      bio: "Focused on Australian and US university placements.",
      rating: "4.20",
      isAvailable: false,
      countries: [au],
    },
  ];

  const consultantProfilesByEmail = new Map<string, ConsultantProfile>();
  for (const consultantSeed of CONSULTANT_SEEDS) {
    const user = await ensureUser(consultantSeed.email, consultantSeed.fullName, UserRole.CONSULTANT);
    let profile = await consultantProfileRepo.findOne({
      where: { userId: user.id },
      relations: ["countries"],
    });
    if (!profile) {
      profile = consultantProfileRepo.create({ userId: user.id });
    }
    profile.title = consultantSeed.title;
    profile.bio = consultantSeed.bio;
    profile.fatherName = consultantSeed.fatherName;
    profile.cnic = consultantSeed.cnic;
    profile.phone = consultantSeed.phone;
    profile.agencyName = consultantSeed.agencyName;
    profile.licenseNumber = consultantSeed.licenseNumber;
    profile.yearsOfExperience = consultantSeed.yearsOfExperience;
    profile.city = consultantSeed.city;
    profile.nationality = "Pakistani";
    profile.rating = consultantSeed.rating;
    profile.isAvailable = consultantSeed.isAvailable;
    profile.countries = consultantSeed.countries;
    profile = await consultantProfileRepo.save(profile);
    consultantProfilesByEmail.set(consultantSeed.email, profile);
    console.log(`  Configured consultant profile: ${consultantSeed.fullName}`);
  }

  async function ensureStudentProfile(
    email: string,
    fullName: string,
    personal?: Partial<StudentProfile>,
  ): Promise<StudentProfile> {
    const user = await ensureUser(email, fullName, UserRole.STUDENT, personal !== undefined);
    let profile = await studentProfileRepo.findOne({ where: { userId: user.id } });
    if (!profile) {
      profile = studentProfileRepo.create({ userId: user.id });
    }
    Object.assign(profile, personal ?? {});
    return studentProfileRepo.save(profile);
  }

  // No personal details and no application — exercises the full onboarding flow.
  await ensureStudentProfile("demo.student1@studymate.ai", "Ahmed Khan");

  // Application with an assigned consultant — exercises "Consultant: <Name>".
  const student2 = await ensureStudentProfile("demo.student2@studymate.ai", "Layla Haq", {
    fatherName: "Imran Haq",
    cnic: "35202-9988776-5",
    phone: "+92 333 1234567",
    dateOfBirth: "2003-06-14",
    nationality: "Pakistani",
    city: "Lahore",
    passportNumber: "AB1234567",
  });
  const sarahProfile = consultantProfilesByEmail.get("sarah.chen@studymate.ai")!;
  const tum = await universityRepo.findOneOrFail({
    where: { name: "Technical University of Munich", countryId: de.id },
  });
  const tumProgram = await programRepo.findOneOrFail({
    where: { name: "MSc Computer Science", universityId: tum.id },
  });
  const existingApp2 = await applicationRepo.findOne({
    where: { studentId: student2.id, universityId: tum.id, programId: tumProgram.id },
  });
  if (!existingApp2) {
    await applicationRepo.save(
      applicationRepo.create({
        studentId: student2.id,
        consultantId: sarahProfile.id,
        countryId: de.id,
        universityId: tum.id,
        programId: tumProgram.id,
        degreeLevel: DegreeLevel.MASTERS,
        intakeTerm: IntakeTerm.WINTER,
        intakeYear: new Date().getFullYear() + 1,
        status: ApplicationStatus.IN_PROGRESS,
        readinessPercentage: 45,
      }),
    );
    console.log("  Created application for Layla Haq (consultant: Sarah Chen)");
  }

  // Application with no consultant — exercises "Self-managed".
  const student3 = await ensureStudentProfile("demo.student3@studymate.ai", "Omar Siddiqui", {
    fatherName: "Tariq Siddiqui",
    cnic: "42201-1122334-9",
    phone: "+92 321 7654321",
    dateOfBirth: "2001-11-02",
    nationality: "Pakistani",
    city: "Karachi",
  });
  const ubc = await universityRepo.findOneOrFail({
    where: { name: "University of British Columbia", countryId: ca.id },
  });
  const ubcProgram = await programRepo.findOneOrFail({
    where: { name: "MSc Computer Science", universityId: ubc.id },
  });
  const existingApp3 = await applicationRepo.findOne({
    where: { studentId: student3.id, universityId: ubc.id, programId: ubcProgram.id },
  });
  if (!existingApp3) {
    await applicationRepo.save(
      applicationRepo.create({
        studentId: student3.id,
        consultantId: null,
        countryId: ca.id,
        universityId: ubc.id,
        programId: ubcProgram.id,
        degreeLevel: DegreeLevel.MASTERS,
        intakeTerm: IntakeTerm.FALL,
        intakeYear: new Date().getFullYear() + 1,
        status: ApplicationStatus.DRAFT,
        readinessPercentage: 10,
      }),
    );
    console.log("  Created application for Omar Siddiqui (self-managed)");
  }

  await dataSource.destroy();
  console.log(`Seed complete. All seeded accounts use the password: ${SEED_PASSWORD}`);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
