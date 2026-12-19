import crypto from "crypto";
import { eq } from "drizzle-orm";
import {
  db,
  careerTracksTable,
  trackSkillsTable,
  coursesTable,
  courseModulesTable,
  learnersTable,
  learnerCourseStatesTable,
  learnerModuleProgressTable,
  assistantMessagesTable,
} from "@workspace/db";
import { logger } from "./logger";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingTracks = await db.select().from(careerTracksTable).limit(1);
  if (existingTracks.length > 0) {
    return;
  }

  logger.info("Seeding SkillBridge initial data...");

  const [dataTrack, pmTrack, uxTrack] = await db
    .insert(careerTracksTable)
    .values([
      {
        slug: "data-analyst",
        name: "Data Analyst",
        description:
          "Turn raw spreadsheets and databases into clear business insights using Excel, SQL, Python, and Power BI.",
        baseMatchPercent: 62,
        isRecommended: true,
        gapsToClose: 3,
        estimatedMonths: 5,
      },
      {
        slug: "product-manager",
        name: "Product Manager",
        description:
          "Lead cross-functional teams from user discovery to product launch with sharp prioritization and metrics.",
        baseMatchPercent: 50,
        isRecommended: false,
        gapsToClose: 4,
        estimatedMonths: 6,
      },
      {
        slug: "ui-ux-design",
        name: "UI/UX Design",
        description:
          "Research user needs, architect intuitive flows, and craft accessible interfaces in Figma.",
        baseMatchPercent: 35,
        isRecommended: false,
        gapsToClose: 5,
        estimatedMonths: 7,
      },
    ])
    .returning();

  await db.insert(trackSkillsTable).values([
    {
      trackId: dataTrack.id,
      name: "Excel & spreadsheets",
      priority: "foundation",
      subtitle: "Pivot tables, lookups, and KPI dashboards",
      orderIndex: 1,
    },
    {
      trackId: dataTrack.id,
      name: "SQL basics",
      priority: "high",
      subtitle: "Filtering, aggregations, and multi-table JOINs",
      orderIndex: 2,
    },
    {
      trackId: dataTrack.id,
      name: "Python for data",
      priority: "high",
      subtitle: "Data cleaning and analysis with pandas",
      orderIndex: 3,
    },
    {
      trackId: dataTrack.id,
      name: "Data visualisation",
      priority: "medium",
      subtitle: "Executive dashboards in Power BI",
      orderIndex: 4,
    },
    {
      trackId: dataTrack.id,
      name: "Statistics basics",
      priority: "medium",
      subtitle: "Distributions, hypothesis tests, and A/B analysis",
      orderIndex: 5,
    },
    {
      trackId: pmTrack.id,
      name: "User research & discovery",
      priority: "foundation",
      subtitle: "Customer interviews and problem framing",
      orderIndex: 1,
    },
    {
      trackId: pmTrack.id,
      name: "Roadmapping & prioritization",
      priority: "high",
      subtitle: "RICE scoring, PRDs, and release planning",
      orderIndex: 2,
    },
    {
      trackId: pmTrack.id,
      name: "Product analytics",
      priority: "high",
      subtitle: "Funnels, retention cohorts, and North Star metrics",
      orderIndex: 3,
    },
    {
      trackId: pmTrack.id,
      name: "Stakeholder communication",
      priority: "medium",
      subtitle: "Aligning engineering, design, and leadership",
      orderIndex: 4,
    },
    {
      trackId: pmTrack.id,
      name: "Go-to-market strategy",
      priority: "medium",
      subtitle: "Launch checklists, positioning, and feedback loops",
      orderIndex: 5,
    },
    {
      trackId: uxTrack.id,
      name: "Design thinking & UX research",
      priority: "foundation",
      subtitle: "Personas, journey maps, and synthesis",
      orderIndex: 1,
    },
    {
      trackId: uxTrack.id,
      name: "Wireframing & user flows",
      priority: "high",
      subtitle: "Information architecture and low-fi sketches",
      orderIndex: 2,
    },
    {
      trackId: uxTrack.id,
      name: "Figma components & systems",
      priority: "high",
      subtitle: "Auto-layout, tokens, and reusable UI kits",
      orderIndex: 3,
    },
    {
      trackId: uxTrack.id,
      name: "Interactive prototyping",
      priority: "medium",
      subtitle: "Clickable flows and micro-interactions",
      orderIndex: 4,
    },
    {
      trackId: uxTrack.id,
      name: "Usability testing",
      priority: "medium",
      subtitle: "Moderated sessions and iteration reports",
      orderIndex: 5,
    },
  ]);

  const insertedCourses = await db
    .insert(coursesTable)
    .values([
      {
        trackId: dataTrack.id,
        title: "Python for Data Analysis",
        provider: "Coursera",
        durationWeeks: 6,
        durationLabel: "6 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        isFree: true,
        iconType: "code",
        shortSummary:
          "Learn Python fundamentals, pandas DataFrames, and real-world dataset cleaning from scratch.",
        whyThisCourse:
          "Python is your #1 skill gap for Data Analyst roles. This course takes you from zero to cleaning and analysing real datasets.",
        learningOutcomesJson: [
          "Python basics: variables, loops, functions",
          "Working with data using pandas",
          "Cleaning and exploring real datasets",
          "A mini project for your portfolio",
        ],
      },
      {
        trackId: dataTrack.id,
        title: "Power BI Essentials",
        provider: "Microsoft Learn",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        isFree: true,
        iconType: "chart",
        shortSummary:
          "Build interactive executive dashboards, DAX measures, and visual business stories in Power BI.",
        whyThisCourse:
          "Hiring managers in fintech and retail look for candidates who can turn tables into clear visual dashboards fast.",
        learningOutcomesJson: [
          "Connecting and shaping datasets with Power Query",
          "Building star-schema data models",
          "Writing essential DAX calculations",
          "Publishing interactive business dashboards",
        ],
      },
      {
        trackId: dataTrack.id,
        title: "Statistics for Beginners",
        provider: "Khan Academy",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Beginner",
        costLabel: "Free",
        isFree: true,
        iconType: "stats",
        shortSummary:
          "Master averages, distributions, probability, and confidence intervals with practical business examples.",
        whyThisCourse:
          "Solid statistics separates chart-makers from trusted analysts who can validate whether a metric change is real.",
        learningOutcomesJson: [
          "Descriptive statistics and data distributions",
          "Probability fundamentals and sampling",
          "Confidence intervals and p-values explained simply",
          "Designing and reading A/B experiments",
        ],
      },
      {
        trackId: dataTrack.id,
        title: "SQL Practice Projects",
        provider: "Mode Analytics",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Intermediate",
        costLabel: "Free",
        isFree: true,
        iconType: "database",
        shortSummary:
          "Solve realistic business queries using JOINs, CTEs, and window functions on e-commerce datasets.",
        whyThisCourse:
          "SQL appears in over 80% of Data Analyst technical interviews. Hands-on projects build speed and accuracy.",
        learningOutcomesJson: [
          "Mastering INNER, LEFT, and multi-table JOINs",
          "Grouping, filtering, and cohort aggregations",
          "Writing clean CTEs and window functions",
          "Answering real revenue and retention questions",
        ],
      },
      {
        trackId: pmTrack.id,
        title: "Product Discovery & PRDs",
        provider: "Coursera",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        isFree: true,
        iconType: "product",
        shortSummary:
          "Interview users, validate opportunities, and write crisp Product Requirements Documents.",
        whyThisCourse:
          "Clear problem framing and structured PRDs are the core foundation of every entry-level PM portfolio.",
        learningOutcomesJson: [
          "Running unbiased customer discovery interviews",
          "Prioritizing features with RICE and impact mapping",
          "Writing concise user stories and acceptance criteria",
          "Presenting a product spec to stakeholders",
        ],
      },
      {
        trackId: pmTrack.id,
        title: "Product Analytics & Metrics",
        provider: "Mixpanel Academy",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Intermediate",
        costLabel: "Free",
        isFree: true,
        iconType: "chart",
        shortSummary:
          "Define North Star metrics, analyze conversion funnels, and diagnose retention drop-offs.",
        whyThisCourse:
          "Data-informed product managers stand out immediately in case interviews and day-to-day roadmap trade-offs.",
        learningOutcomesJson: [
          "Choosing North Star and guardrail metrics",
          "Building activation and retention funnels",
          "Running cohort analyses to spot churn",
          "Turning product data into roadmap experiments",
        ],
      },
      {
        trackId: uxTrack.id,
        title: "Figma UI Foundations",
        provider: "Figma Learn",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        isFree: true,
        iconType: "design",
        shortSummary:
          "Learn Auto Layout, reusable components, responsive grids, and interactive prototyping in Figma.",
        whyThisCourse:
          "Figma is the industry-standard tool for product design teams — mastering components speeds up every project.",
        learningOutcomesJson: [
          "Structuring frames, grids, and Auto Layout",
          "Creating reusable component variants and styles",
          "Prototyping realistic multi-screen user flows",
          "Preparing clean developer handoff specs",
        ],
      },
      {
        trackId: uxTrack.id,
        title: "UX Research & Usability Testing",
        provider: "Google Career",
        durationWeeks: 5,
        durationLabel: "5 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        isFree: true,
        iconType: "design",
        shortSummary:
          "Plan research studies, run usability tests, and synthesize findings into actionable case studies.",
        whyThisCourse:
          "Strong UX portfolios show why you made design decisions, backed by real user testing evidence.",
        learningOutcomesJson: [
          "Writing research plans and interview scripts",
          "Moderating remote and in-person usability tests",
          "Affinity mapping insights and pain points",
          "Documenting before-and-after design iterations",
        ],
      },
    ])
    .returning();

  const modulesToInsert: Array<{
    courseId: number;
    title: string;
    durationMinutes: number;
    orderIndex: number;
  }> = [];

  for (const course of insertedCourses) {
    const outcomes = course.learningOutcomesJson;
    outcomes.forEach((outcome, idx) => {
      modulesToInsert.push({
        courseId: course.id,
        title: outcome,
        durationMinutes: 35 + idx * 15,
        orderIndex: idx + 1,
      });
    });
  }

  const insertedModules = await db
    .insert(courseModulesTable)
    .values(modulesToInsert)
    .returning();

  const [amina] = await db
    .insert(learnersTable)
    .values({
      fullName: "Amina Bello",
      email: "amina@skillbridge.app",
      passwordHash: hashPassword("password123"),
      country: "Nigeria",
      city: "Lagos",
      headline: "Aspiring Data Analyst",
      goalType: "level_up",
      selectedTrackId: dataTrack.id,
      weeklyHours: "5–8 hours",
      onboardingCompleted: true,
      notificationsEnabled: true,
      skillsJson: ["Excel & spreadsheets", "SQL basics", "Data cleaning"],
    })
    .returning();

  const pythonCourse = insertedCourses[0];
  const powerBiCourse = insertedCourses[1];

  await db.insert(learnerCourseStatesTable).values([
    {
      learnerId: amina.id,
      courseId: pythonCourse.id,
      isEnrolled: true,
      isSaved: false,
      enrolledAt: new Date(),
    },
    {
      learnerId: amina.id,
      courseId: powerBiCourse.id,
      isEnrolled: false,
      isSaved: true,
    },
  ]);

  const firstPythonModule = insertedModules.find(
    (m) => m.courseId === pythonCourse.id && m.orderIndex === 1,
  );
  if (firstPythonModule) {
    await db.insert(learnerModuleProgressTable).values({
      learnerId: amina.id,
      moduleId: firstPythonModule.id,
      completed: true,
    });
  }

  await db.insert(assistantMessagesTable).values([
    {
      learnerId: amina.id,
      role: "user",
      content: "I don't understand what a SQL JOIN is",
    },
    {
      learnerId: amina.id,
      role: "assistant",
      content:
        "Think of a SQL JOIN like matching two spreadsheets that share a common ID column.\n\nImagine you have a Customers table (customer_id, name, city) and an Orders table (order_id, customer_id, amount).\n\n- INNER JOIN keeps only customers who have placed at least one order.\n- LEFT JOIN keeps all customers, showing NULL for amount if someone hasn't ordered yet.\n\nExample:\nSELECT c.name, o.amount\nFROM customers c\nLEFT JOIN orders o ON c.customer_id = o.customer_id;\n\nWant a quick 1-minute practice question to test LEFT JOIN vs INNER JOIN?",
    },
  ]);

  logger.info("SkillBridge seed complete.");
}

export async function getDefaultDemoLearner() {
  await ensureSeeded();
  const [amina] = await db
    .select()
    .from(learnersTable)
    .where(eq(learnersTable.email, "amina@skillbridge.app"))
    .limit(1);
  if (amina) return amina;
  const [first] = await db.select().from(learnersTable).limit(1);
  return first;
}
