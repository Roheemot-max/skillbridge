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
    await ensureAdditionalCareerTracks();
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
  await ensureAdditionalCareerTracks();
}

const ADDITIONAL_TRACKS: Array<{
  slug: string;
  name: string;
  description: string;
  baseMatchPercent: number;
  gapsToClose: number;
  estimatedMonths: number;
  skills: Array<{
    name: string;
    priority: "foundation" | "high" | "medium";
    subtitle: string;
  }>;
  courses: Array<{
    title: string;
    provider: string;
    durationWeeks: number;
    durationLabel: string;
    level: "Beginner" | "Intermediate";
    costLabel: string;
    iconType: "code" | "chart" | "database" | "stats" | "design" | "product";
    shortSummary: string;
    whyThisCourse: string;
    learningOutcomesJson: string[];
  }>;
}> = [
  {
    slug: "software-developer",
    name: "Software Developer",
    description:
      "Build full-stack web applications with modern JavaScript, TypeScript, REST APIs, and Git.",
    baseMatchPercent: 45,
    gapsToClose: 4,
    estimatedMonths: 6,
    skills: [
      { name: "HTML, CSS & responsive UI", priority: "foundation", subtitle: "Accessible layouts and modern styling" },
      { name: "JavaScript & TypeScript", priority: "high", subtitle: "Core language fundamentals and async patterns" },
      { name: "React & frontend state", priority: "high", subtitle: "Component architecture and data fetching" },
      { name: "REST APIs & databases", priority: "medium", subtitle: "Node.js, Express, and PostgreSQL" },
      { name: "Git & automated testing", priority: "medium", subtitle: "Pull requests, unit tests, and debugging" },
    ],
    courses: [
      {
        title: "Full-Stack Web Foundations",
        provider: "freeCodeCamp",
        durationWeeks: 6,
        durationLabel: "6 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "code",
        shortSummary: "Build responsive websites and interactive apps with HTML, CSS, JavaScript, and React.",
        whyThisCourse: "Hands-on web projects are the fastest way to prove you can build real software.",
        learningOutcomesJson: [
          "Semantic HTML and responsive Flexbox/Grid layouts",
          "Modern JavaScript functions, arrays, and async fetch",
          "Building reusable React components",
          "Deploying a live portfolio web app",
        ],
      },
      {
        title: "Backend APIs & Databases",
        provider: "The Odin Project",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Intermediate",
        costLabel: "Free",
        iconType: "database",
        shortSummary: "Design REST APIs, model relational tables in PostgreSQL, and handle authentication.",
        whyThisCourse: "Full-stack employers expect developers to connect frontend interfaces to real APIs.",
        learningOutcomesJson: [
          "Designing clean REST endpoints in Node.js",
          "Modeling relational schemas with SQL",
          "Validating input and handling errors cleanly",
          "Shipping an end-to-end API project",
        ],
      },
    ],
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    description:
      "Grow audiences and revenue through SEO, paid acquisition, content strategy, and campaign analytics.",
    baseMatchPercent: 42,
    gapsToClose: 4,
    estimatedMonths: 4,
    skills: [
      { name: "Marketing funnels & positioning", priority: "foundation", subtitle: "Audience personas and value messaging" },
      { name: "SEO & content strategy", priority: "high", subtitle: "Keyword research and organic growth" },
      { name: "Paid social & search ads", priority: "high", subtitle: "Meta & Google Ads targeting and budgets" },
      { name: "Email & lifecycle campaigns", priority: "medium", subtitle: "Segmentation, automation, and conversion" },
      { name: "Google Analytics & attribution", priority: "medium", subtitle: "Measuring ROAS, CAC, and funnel drop-off" },
    ],
    courses: [
      {
        title: "Digital Marketing & E-commerce",
        provider: "Google Career",
        durationWeeks: 5,
        durationLabel: "5 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        iconType: "chart",
        shortSummary: "Master SEO, SEM, email marketing, and analytics to attract and convert customers online.",
        whyThisCourse: "Gives you the complete marketing toolkit recruiters test for in junior growth roles.",
        learningOutcomesJson: [
          "Mapping customer acquisition funnels",
          "Running keyword research and on-page SEO",
          "Planning and optimizing paid ad campaigns",
          "Reporting conversion metrics in GA4",
        ],
      },
      {
        title: "Content & Social Growth Strategy",
        provider: "HubSpot Academy",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "product",
        shortSummary: "Create repeatable content calendars, landing pages, and retention email flows.",
        whyThisCourse: "Practical campaign samples help your portfolio stand out immediately.",
        learningOutcomesJson: [
          "Crafting high-converting landing page copy",
          "Building a 30-day organic content calendar",
          "Designing automated welcome email sequences",
          "Measuring engagement and lead conversion",
        ],
      },
    ],
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    description:
      "Protect networks, cloud systems, and user data with threat detection, incident response, and security fundamentals.",
    baseMatchPercent: 38,
    gapsToClose: 4,
    estimatedMonths: 6,
    skills: [
      { name: "Networking & Linux basics", priority: "foundation", subtitle: "TCP/IP, DNS, firewalls, and shell commands" },
      { name: "Threat detection & SIEM", priority: "high", subtitle: "Log analysis, alerts, and triage workflows" },
      { name: "Vulnerability assessment", priority: "high", subtitle: "OWASP Top 10 and remediation steps" },
      { name: "Incident response", priority: "medium", subtitle: "Containment, root-cause analysis, and reporting" },
      { name: "Cloud & IAM security", priority: "medium", subtitle: "Least privilege, encryption, and compliance" },
    ],
    courses: [
      {
        title: "Cybersecurity Foundations",
        provider: "Google Career",
        durationWeeks: 5,
        durationLabel: "5 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        iconType: "database",
        shortSummary: "Learn security frameworks, network defense, Linux CLI, and SOC analyst workflows.",
        whyThisCourse: "Covers the exact security concepts assessed in entry-level SOC and IT security interviews.",
        learningOutcomesJson: [
          "Understanding CIA triad, threats, and risk frameworks",
          "Navigating Linux and inspecting network traffic",
          "Reading SIEM alerts and identifying anomalies",
          "Writing a clear incident response report",
        ],
      },
      {
        title: "Web Application Security Basics",
        provider: "PortSwigger Academy",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Intermediate",
        costLabel: "Free",
        iconType: "code",
        shortSummary: "Explore common web vulnerabilities like SQL injection, XSS, and broken auth in safe labs.",
        whyThisCourse: "Interactive labs build real defensive intuition employers value.",
        learningOutcomesJson: [
          "Preventing SQL injection and XSS vulnerabilities",
          "Securing authentication and session tokens",
          "Testing APIs for access control flaws",
          "Documenting reproducible security findings",
        ],
      },
    ],
  },
  {
    slug: "cloud-devops",
    name: "Cloud & DevOps",
    description:
      "Deploy, automate, and scale reliable cloud infrastructure using Linux, Docker, CI/CD, and AWS.",
    baseMatchPercent: 40,
    gapsToClose: 4,
    estimatedMonths: 6,
    skills: [
      { name: "Linux & shell scripting", priority: "foundation", subtitle: "Processes, permissions, and automation scripts" },
      { name: "Docker & containers", priority: "high", subtitle: "Dockerfiles, images, and multi-service setups" },
      { name: "Cloud architecture (AWS)", priority: "high", subtitle: "Compute, storage, networking, and IAM" },
      { name: "CI/CD pipelines", priority: "medium", subtitle: "Automated builds, tests, and deployments" },
      { name: "Monitoring & observability", priority: "medium", subtitle: "Logs, metrics, alerts, and uptime SLOs" },
    ],
    courses: [
      {
        title: "Cloud Practitioner Essentials",
        provider: "AWS Skill Builder",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "database",
        shortSummary: "Understand cloud compute, storage, VPC networking, IAM security, and cost optimization.",
        whyThisCourse: "Cloud fluency is the foundation for every modern DevOps and infrastructure role.",
        learningOutcomesJson: [
          "Core AWS compute, storage, and database services",
          "Designing secure IAM roles and VPC subnets",
          "Estimating cloud costs and scaling policies",
          "Deploying a resilient web architecture",
        ],
      },
      {
        title: "Docker & CI/CD Workflows",
        provider: "Microsoft Learn",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Intermediate",
        costLabel: "Free",
        iconType: "code",
        shortSummary: "Containerize applications and build automated GitHub Actions release pipelines.",
        whyThisCourse: "Employers expect DevOps candidates to automate builds and zero-downtime releases.",
        learningOutcomesJson: [
          "Writing clean, lightweight Dockerfiles",
          "Running multi-container apps locally",
          "Configuring automated CI test and build jobs",
          "Shipping repeatable staging-to-prod deploys",
        ],
      },
    ],
  },
  {
    slug: "ai-machine-learning",
    name: "AI / Machine Learning",
    description:
      "Train, evaluate, and ship practical machine learning models and LLM-powered applications in Python.",
    baseMatchPercent: 44,
    gapsToClose: 4,
    estimatedMonths: 6,
    skills: [
      { name: "Python & NumPy / pandas", priority: "foundation", subtitle: "Numerical computing and dataset prep" },
      { name: "Supervised ML (scikit-learn)", priority: "high", subtitle: "Regression, classification, and feature engineering" },
      { name: "LLM apps & prompt engineering", priority: "high", subtitle: "Structured outputs, RAG, and evaluation" },
      { name: "Model evaluation & metrics", priority: "medium", subtitle: "Precision, recall, cross-validation, and bias" },
      { name: "Deep learning fundamentals", priority: "medium", subtitle: "Neural networks and PyTorch basics" },
    ],
    courses: [
      {
        title: "Machine Learning Crash Course",
        provider: "Google AI",
        durationWeeks: 5,
        durationLabel: "5 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "stats",
        shortSummary: "Learn gradient descent, classification, generalization, and neural networks with interactive exercises.",
        whyThisCourse: "Builds clear intuition for how models learn and how to avoid overfitting.",
        learningOutcomesJson: [
          "Preparing features and splitting train/test datasets",
          "Training regression and classification models",
          "Diagnosing overfitting and class imbalance",
          "Evaluating model accuracy on real benchmarks",
        ],
      },
      {
        title: "Building Practical LLM Apps",
        provider: "DeepLearning.AI",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "code",
        shortSummary: "Build reliable AI assistants using structured prompting, retrieval, and automated evals.",
        whyThisCourse: "Applied AI engineering is one of the fastest-growing skillsets across tech teams.",
        learningOutcomesJson: [
          "Designing reliable system prompts and JSON schemas",
          "Building retrieval-augmented generation (RAG) flows",
          "Evaluating hallucination and response quality",
          "Shipping a portfolio AI assistant demo",
        ],
      },
    ],
  },
  {
    slug: "qa-testing",
    name: "QA Testing",
    description:
      "Ensure software quality with structured test plans, API verification, and automated end-to-end browser testing.",
    baseMatchPercent: 46,
    gapsToClose: 3,
    estimatedMonths: 4,
    skills: [
      { name: "Test planning & bug reports", priority: "foundation", subtitle: "Acceptance criteria, edge cases, and repro steps" },
      { name: "Automated UI testing", priority: "high", subtitle: "Playwright / Cypress end-to-end test suites" },
      { name: "API testing & Postman", priority: "high", subtitle: "Status codes, payloads, and contract checks" },
      { name: "Regression & release QA", priority: "medium", subtitle: "Smoke tests, cross-browser checks, and sign-off" },
      { name: "CI test integration", priority: "medium", subtitle: "Running automated checks on every pull request" },
    ],
    courses: [
      {
        title: "Software Testing Fundamentals",
        provider: "Test Automation U",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "product",
        shortSummary: "Write crisp test cases, uncover edge-case bugs, and partner smoothly with developers.",
        whyThisCourse: "Strong exploratory testing and clear bug reports make junior QA engineers indispensable.",
        learningOutcomesJson: [
          "Translating user stories into structured test cases",
          "Writing high-signal bug reports with reproduction steps",
          "Executing exploratory and boundary-value tests",
          "Managing release sign-off checklists",
        ],
      },
      {
        title: "Automated Testing with Playwright",
        provider: "Test Automation U",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Intermediate",
        costLabel: "Free",
        iconType: "code",
        shortSummary: "Automate user journeys and API assertions so teams ship with confidence.",
        whyThisCourse: "Automation skills double your job opportunities and salary ceiling in QA.",
        learningOutcomesJson: [
          "Writing resilient locators and assertions",
          "Testing login, forms, and checkout flows",
          "Validating REST API responses automatically",
          "Running Playwright tests in CI pipelines",
        ],
      },
    ],
  },
  {
    slug: "business-analyst",
    name: "Business Analyst",
    description:
      "Bridge business goals and technical delivery through requirements analysis, process mapping, and KPI reporting.",
    baseMatchPercent: 52,
    gapsToClose: 3,
    estimatedMonths: 4,
    skills: [
      { name: "Requirements & user stories", priority: "foundation", subtitle: "BRD/FRD specs and acceptance criteria" },
      { name: "Process mapping (BPMN)", priority: "high", subtitle: "Current-state vs future-state workflow diagrams" },
      { name: "SQL & Excel KPI analysis", priority: "high", subtitle: "Sizing business impact with real data" },
      { name: "Stakeholder facilitation", priority: "medium", subtitle: "Running discovery workshops and sign-offs" },
      { name: "Business case modeling", priority: "medium", subtitle: "ROI estimates, trade-offs, and executive decks" },
    ],
    courses: [
      {
        title: "Business Analysis Essentials",
        provider: "Coursera",
        durationWeeks: 4,
        durationLabel: "4 weeks",
        level: "Beginner",
        costLabel: "Free to audit",
        iconType: "product",
        shortSummary: "Gather stakeholder requirements, map business workflows, and define clear project scope.",
        whyThisCourse: "Covers the exact deliverables Business Analysts produce on day one.",
        learningOutcomesJson: [
          "Eliciting requirements from business stakeholders",
          "Diagramming end-to-end processes and bottlenecks",
          "Writing clear functional specifications and stories",
          "Validating solutions against business KPIs",
        ],
      },
      {
        title: "Excel & SQL for Business Decisions",
        provider: "Microsoft Learn",
        durationWeeks: 3,
        durationLabel: "3 weeks",
        level: "Beginner",
        costLabel: "Free",
        iconType: "chart",
        shortSummary: "Combine spreadsheet modeling with SQL queries to quantify opportunities and present recommendations.",
        whyThisCourse: "Data-backed business cases get approved faster and stand out in BA interviews.",
        learningOutcomesJson: [
          "Building financial and operational KPI models",
          "Querying company databases with SQL",
          "Visualizing trends for non-technical executives",
          "Presenting a crisp business case deck",
        ],
      },
    ],
  },
];

async function ensureAdditionalCareerTracks(): Promise<void> {
  const existing = await db.select().from(careerTracksTable);
  const existingSlugs = new Set(existing.map((t) => t.slug));

  for (const spec of ADDITIONAL_TRACKS) {
    if (existingSlugs.has(spec.slug)) continue;

    const [insertedTrack] = await db
      .insert(careerTracksTable)
      .values({
        slug: spec.slug,
        name: spec.name,
        description: spec.description,
        baseMatchPercent: spec.baseMatchPercent,
        isRecommended: false,
        gapsToClose: spec.gapsToClose,
        estimatedMonths: spec.estimatedMonths,
      })
      .returning();

    await db.insert(trackSkillsTable).values(
      spec.skills.map((s, idx) => ({
        trackId: insertedTrack.id,
        name: s.name,
        priority: s.priority,
        subtitle: s.subtitle,
        orderIndex: idx + 1,
      })),
    );

    const insertedCourses = await db
      .insert(coursesTable)
      .values(
        spec.courses.map((c) => ({
          trackId: insertedTrack.id,
          title: c.title,
          provider: c.provider,
          durationWeeks: c.durationWeeks,
          durationLabel: c.durationLabel,
          level: c.level,
          costLabel: c.costLabel,
          isFree: true,
          iconType: c.iconType,
          shortSummary: c.shortSummary,
          whyThisCourse: c.whyThisCourse,
          learningOutcomesJson: c.learningOutcomesJson,
        })),
      )
      .returning();

    const mods: Array<{
      courseId: number;
      title: string;
      durationMinutes: number;
      orderIndex: number;
    }> = [];
    for (const course of insertedCourses) {
      course.learningOutcomesJson.forEach((outcome, idx) => {
        mods.push({
          courseId: course.id,
          title: outcome,
          durationMinutes: 35 + idx * 15,
          orderIndex: idx + 1,
        });
      });
    }
    if (mods.length > 0) {
      await db.insert(courseModulesTable).values(mods);
    }
  }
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
