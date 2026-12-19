import type { Request } from "express";
import { and, asc, eq, inArray } from "drizzle-orm";
import { clerkClient, getAuth } from "@clerk/express";
import {
  db,
  careerTracksTable,
  trackSkillsTable,
  coursesTable,
  courseModulesTable,
  learnersTable,
  learnerCourseStatesTable,
  learnerModuleProgressTable,
} from "@workspace/db";
import { ensureSeeded, getDefaultDemoLearner, hashPassword } from "./seed";

export const LEARNER_COOKIE = "sb_learner_id";

export async function resolveLearner(req: Request) {
  await ensureSeeded();

  try {
    const auth = getAuth(req);
    const clerkUserId = auth?.userId;
    if (clerkUserId) {
      const [byClerk] = await db
        .select()
        .from(learnersTable)
        .where(eq(learnersTable.clerkUserId, clerkUserId))
        .limit(1);
      if (byClerk) {
        return { learner: byClerk, isAuthenticated: true };
      }

      const clerkUser = await clerkClient.users.getUser(clerkUserId);
      const email =
        clerkUser.primaryEmailAddress?.emailAddress?.toLowerCase() ??
        clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase() ??
        `${clerkUserId}@clerk.skillbridge.app`;

      const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.username ||
        email.split("@")[0] ||
        "SkillBridge Learner";

      const [byEmail] = await db
        .select()
        .from(learnersTable)
        .where(eq(learnersTable.email, email))
        .limit(1);

      if (byEmail) {
        const [linked] = await db
          .update(learnersTable)
          .set({ clerkUserId, fullName: byEmail.fullName || fullName })
          .where(eq(learnersTable.id, byEmail.id))
          .returning();
        return { learner: linked, isAuthenticated: true };
      }

      const [defaultTrack] = await db
        .select()
        .from(careerTracksTable)
        .orderBy(asc(careerTracksTable.id))
        .limit(1);

      const [created] = await db
        .insert(learnersTable)
        .values({
          clerkUserId,
          fullName,
          email,
          passwordHash: hashPassword(`clerk:${clerkUserId}:${Date.now()}`),
          country: "Nigeria",
          city: "",
          headline: `Aspiring ${defaultTrack?.name ?? "Data Analyst"}`,
          goalType: "starting_out",
          selectedTrackId: defaultTrack.id,
          weeklyHours: "5–8 hours",
          onboardingCompleted: false,
          notificationsEnabled: true,
          skillsJson: [],
        })
        .returning();

      return { learner: created, isAuthenticated: true };
    }
  } catch {
    // Fall back to cookie resolution if Clerk session isn't present
  }

  const cookieId: string | undefined = req.cookies?.[LEARNER_COOKIE];
  if (cookieId && cookieId !== "logged_out") {
    const parsed = Number(cookieId);
    if (!Number.isNaN(parsed) && parsed > 0) {
      const [found] = await db
        .select()
        .from(learnersTable)
        .where(eq(learnersTable.id, parsed))
        .limit(1);
      if (found) {
        return { learner: found, isAuthenticated: true };
      }
    }
  }

  const demo = await getDefaultDemoLearner();
  return {
    learner: demo,
    isAuthenticated: false,
  };
}

export async function computeLearnerMetrics(learnerId: number, trackId: number) {
  const [track] = await db
    .select()
    .from(careerTracksTable)
    .where(eq(careerTracksTable.id, trackId))
    .limit(1);

  const trackCourses = await db
    .select()
    .from(coursesTable)
    .where(eq(coursesTable.trackId, trackId));

  const courseIds = trackCourses.map((c) => c.id);
  const trackModules =
    courseIds.length > 0
      ? await db
          .select()
          .from(courseModulesTable)
          .where(inArray(courseModulesTable.courseId, courseIds))
      : [];

  const allProgress = await db
    .select()
    .from(learnerModuleProgressTable)
    .where(
      and(
        eq(learnerModuleProgressTable.learnerId, learnerId),
        eq(learnerModuleProgressTable.completed, true),
      ),
    );

  const completedModuleIds = new Set(allProgress.map((p) => p.moduleId));
  const completedInTrack = trackModules.filter((m) =>
    completedModuleIds.has(m.id),
  );

  const states = await db
    .select()
    .from(learnerCourseStatesTable)
    .where(eq(learnerCourseStatesTable.learnerId, learnerId));

  const enrolledCount = states.filter((s) => s.isEnrolled).length;

  const baseScore =
    enrolledCount === 0 && completedInTrack.length === 0
      ? track?.baseMatchPercent ?? 0
      : track?.baseMatchPercent ?? 50;

  const bonus =
    trackModules.length > 0
      ? Math.round(
          (completedInTrack.length / trackModules.length) *
            Math.max(0, 100 - baseScore),
        )
      : 0;

  const jobReadyScore = Math.min(100, baseScore + bonus);

  const hoursLogged = Number(
    (
      allProgress.length * 0.75 +
      enrolledCount * 0.5
    ).toFixed(1),
  );

  return {
    track,
    jobReadyScore,
    completedModulesCount: completedInTrack.length,
    totalModulesCount: trackModules.length,
    hoursLogged,
    completedModuleIds,
    states,
  };
}

export async function formatLearnerProfile(
  learner: typeof learnersTable.$inferSelect,
  isAuthenticated: boolean,
) {
  const { track, jobReadyScore } = await computeLearnerMetrics(
    learner.id,
    learner.selectedTrackId,
  );

  return {
    id: learner.id,
    fullName: learner.fullName,
    email: learner.email,
    country: learner.country,
    city: learner.city,
    headline: learner.headline,
    goalType: (learner.goalType === "starting_out"
      ? "starting_out"
      : "level_up") as "starting_out" | "level_up",
    selectedTrackId: learner.selectedTrackId,
    selectedTrackName: track?.name ?? "Data Analyst",
    weeklyHours: learner.weeklyHours,
    onboardingCompleted: learner.onboardingCompleted,
    notificationsEnabled: learner.notificationsEnabled,
    jobReadyScore,
    isAuthenticated,
    skills: Array.isArray(learner.skillsJson) ? learner.skillsJson : [],
  };
}

export async function buildCareerTracksForLearner(
  learner: typeof learnersTable.$inferSelect,
) {
  const tracks = await db
    .select()
    .from(careerTracksTable)
    .orderBy(asc(careerTracksTable.id));

  const allSkills = await db
    .select()
    .from(trackSkillsTable)
    .orderBy(asc(trackSkillsTable.orderIndex));

  const learnerSkillsLower = new Set(
    (learner.skillsJson ?? []).map((s) => s.toLowerCase()),
  );

  const result = [];
  for (const t of tracks) {
    const { jobReadyScore } = await computeLearnerMetrics(learner.id, t.id);
    const tSkills = allSkills
      .filter((s) => s.trackId === t.id)
      .map((s) => ({
        id: s.id,
        name: s.name,
        priority: (["high", "medium", "foundation"].includes(s.priority)
          ? s.priority
          : "medium") as "high" | "medium" | "foundation",
        completed: learnerSkillsLower.has(s.name.toLowerCase()),
        subtitle: s.subtitle ?? null,
      }));

    const remainingGaps = Math.max(
      0,
      tSkills.filter((s) => !s.completed).length,
    );

    result.push({
      id: t.id,
      slug: t.slug,
      name: t.name,
      description: t.description,
      matchPercent: jobReadyScore,
      isRecommended: t.isRecommended,
      gapsToClose: remainingGaps > 0 ? remainingGaps : t.gapsToClose,
      estimatedMonths: t.estimatedMonths,
      skills: tSkills,
    });
  }

  return result;
}

export async function buildCourseSummaries(
  learnerId: number,
  options?: { filter?: string; trackId?: number; search?: string },
) {
  const tracks = await db.select().from(careerTracksTable);
  const trackMap = new Map(tracks.map((t) => [t.id, t.name]));

  const allCourses = await db
    .select()
    .from(coursesTable)
    .orderBy(asc(coursesTable.id));

  const allModules = await db
    .select()
    .from(courseModulesTable)
    .orderBy(asc(courseModulesTable.orderIndex));

  const states = await db
    .select()
    .from(learnerCourseStatesTable)
    .where(eq(learnerCourseStatesTable.learnerId, learnerId));
  const stateMap = new Map(states.map((s) => [s.courseId, s]));

  const progress = await db
    .select()
    .from(learnerModuleProgressTable)
    .where(
      and(
        eq(learnerModuleProgressTable.learnerId, learnerId),
        eq(learnerModuleProgressTable.completed, true),
      ),
    );
  const completedModuleIds = new Set(progress.map((p) => p.moduleId));

  let summaries = allCourses.map((c) => {
    const cModules = allModules.filter((m) => m.courseId === c.id);
    const completedCount = cModules.filter((m) =>
      completedModuleIds.has(m.id),
    ).length;
    const state = stateMap.get(c.id);
    const progressPercent =
      cModules.length > 0
        ? Math.round((completedCount / cModules.length) * 100)
        : 0;

    return {
      id: c.id,
      trackId: c.trackId,
      trackName: trackMap.get(c.trackId) ?? "Data Analyst",
      title: c.title,
      provider: c.provider,
      durationWeeks: c.durationWeeks,
      durationLabel: c.durationLabel,
      level: c.level as "Beginner" | "Intermediate" | "Advanced",
      costLabel: c.costLabel,
      isFree: c.isFree,
      iconType: c.iconType as
        | "code"
        | "chart"
        | "database"
        | "stats"
        | "design"
        | "product",
      shortSummary: c.shortSummary,
      isEnrolled: state?.isEnrolled ?? false,
      isSaved: state?.isSaved ?? false,
      progressPercent,
      completedModules: completedCount,
      totalModules: cModules.length,
    };
  });

  if (options?.trackId) {
    summaries = summaries.filter((c) => c.trackId === options.trackId);
  }

  if (options?.filter && options.filter !== "all") {
    if (options.filter === "free") {
      summaries = summaries.filter((c) => c.isFree);
    } else if (options.filter === "beginner") {
      summaries = summaries.filter((c) => c.level === "Beginner");
    } else if (options.filter === "under4weeks") {
      summaries = summaries.filter((c) => c.durationWeeks < 4);
    } else if (options.filter === "saved") {
      summaries = summaries.filter((c) => c.isSaved);
    }
  }

  if (options?.search && options.search.trim().length > 0) {
    const q = options.search.trim().toLowerCase();
    summaries = summaries.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.provider.toLowerCase().includes(q) ||
        c.shortSummary.toLowerCase().includes(q) ||
        c.trackName.toLowerCase().includes(q),
    );
  }

  return summaries;
}

export async function buildCourseDetail(learnerId: number, courseId: number) {
  const [course] = await db
    .select()
    .from(coursesTable)
    .where(eq(coursesTable.id, courseId))
    .limit(1);
  if (!course) return null;

  const [track] = await db
    .select()
    .from(careerTracksTable)
    .where(eq(careerTracksTable.id, course.trackId))
    .limit(1);

  const modules = await db
    .select()
    .from(courseModulesTable)
    .where(eq(courseModulesTable.courseId, course.id))
    .orderBy(asc(courseModulesTable.orderIndex));

  const [state] = await db
    .select()
    .from(learnerCourseStatesTable)
    .where(
      and(
        eq(learnerCourseStatesTable.learnerId, learnerId),
        eq(learnerCourseStatesTable.courseId, course.id),
      ),
    )
    .limit(1);

  const progress = await db
    .select()
    .from(learnerModuleProgressTable)
    .where(
      and(
        eq(learnerModuleProgressTable.learnerId, learnerId),
        eq(learnerModuleProgressTable.completed, true),
      ),
    );
  const completedIds = new Set(progress.map((p) => p.moduleId));

  const formattedModules = modules.map((m) => ({
    id: m.id,
    title: m.title,
    durationMinutes: m.durationMinutes,
    orderIndex: m.orderIndex,
    completed: completedIds.has(m.id),
  }));

  const completedCount = formattedModules.filter((m) => m.completed).length;
  const progressPercent =
    formattedModules.length > 0
      ? Math.round((completedCount / formattedModules.length) * 100)
      : 0;

  return {
    id: course.id,
    trackId: course.trackId,
    trackName: track?.name ?? "Data Analyst",
    title: course.title,
    provider: course.provider,
    durationWeeks: course.durationWeeks,
    durationLabel: course.durationLabel,
    level: course.level as "Beginner" | "Intermediate" | "Advanced",
    costLabel: course.costLabel,
    isFree: course.isFree,
    iconType: course.iconType as
      | "code"
      | "chart"
      | "database"
      | "stats"
      | "design"
      | "product",
    shortSummary: course.shortSummary,
    whyThisCourse: course.whyThisCourse,
    learningOutcomes: Array.isArray(course.learningOutcomesJson)
      ? course.learningOutcomesJson
      : [],
    modules: formattedModules,
    isEnrolled: state?.isEnrolled ?? false,
    isSaved: state?.isSaved ?? false,
    progressPercent,
    completedModules: completedCount,
    totalModules: formattedModules.length,
  };
}

export function generateAssistantReply(
  question: string,
  trackName: string,
  courseContext?: string | null,
): string {
  const q = question.toLowerCase();

  if (q.includes("join") || q.includes("sql")) {
    return (
      "Great SQL question! Here is the simplest way to remember SQL JOINs:\n\n" +
      "- INNER JOIN returns only rows that match in both tables (e.g., customers who have placed an order).\n" +
      "- LEFT JOIN returns every row from the left table, plus matching rows from the right table (or NULL if there is no match).\n\n" +
      "Practice query:\n" +
      "SELECT c.name, COUNT(o.order_id) AS total_orders\n" +
      "FROM customers c\n" +
      "LEFT JOIN orders o ON c.customer_id = o.customer_id\n" +
      "GROUP BY c.name;\n\n" +
      "Quick check: If a customer signed up yesterday and has 0 orders, what will COUNT(o.order_id) show in that LEFT JOIN?"
    );
  }

  if (q.includes("pandas") || q.includes("python") || q.includes("dataframe")) {
    return (
      "In Python for Data Analysis, pandas DataFrames work like programmable Excel sheets.\n\n" +
      "Three commands you will use every single day:\n" +
      "1. df.head() and df.info() — inspect column types and missing values.\n" +
      "2. df.dropna() or df.fillna(0) — clean incomplete rows before calculating metrics.\n" +
      "3. df.groupby('region')['revenue'].sum() — summarize totals just like a Pivot Table.\n\n" +
      "Try starting with a small CSV dataset (like monthly sales) and answering 3 business questions with groupby(). Want a sample dataset exercise?"
    );
  }

  if (q.includes("power bi") || q.includes("dashboard") || q.includes("dax")) {
    return (
      "When building a Power BI dashboard, follow a 3-step rhythm:\n\n" +
      "1. Clean first in Power Query (remove blank rows, fix date types).\n" +
      "2. Keep your model clean (one fact table like Sales connected to lookup tables like Customers and Dates).\n" +
      "3. Lead with 3-4 KPI cards at the top (Total Revenue, Active Customers, Conversion Rate) before adding trend charts below.\n\n" +
      "Would you like a simple DAX formula for Month-over-Month growth?"
    );
  }

  if (q.includes("stat") || q.includes("p-value") || q.includes("a/b")) {
    return (
      "Think of a p-value in an A/B test as a surprise meter:\n\n" +
      "- If p < 0.05, the difference between Variant A and Variant B is unlikely to be random luck.\n" +
      "- Always check practical significance too: a 0.1% lift might be statistically significant with huge traffic, yet not worth the engineering effort.\n\n" +
      "Want to walk through a real e-commerce checkout A/B test example?"
    );
  }

  if (q.includes("portfolio") || q.includes("project") || q.includes("hire") || q.includes("job")) {
    return (
      `For ${trackName} roles, recruiters love 2–3 focused, real-world projects more than 10 certificates.\n\n` +
      "A winning project structure:\n" +
      "1. Business question (e.g. 'Why did customer churn spike in Q3?')\n" +
      "2. Clean methodology (data cleaning steps, queries, or research notes)\n" +
      "3. Three clear recommendations a manager can act on Monday morning.\n\n" +
      "Want me to suggest a 1-weekend portfolio project tailored to your current skills?"
    );
  }

  if (q.includes("excel") || q.includes("spreadsheet") || q.includes("vlookup") || q.includes("xlookup")) {
    return (
      "Excel is still the fastest way to explore a dataset in most companies. Focus on these four high-leverage skills:\n\n" +
      "- XLOOKUP / INDEX-MATCH to combine tables\n" +
      "- Pivot Tables to slice revenue or volume by category\n" +
      "- Conditional formatting to spot outliers instantly\n" +
      "- Clean formulas (SUMIFS, COUNTIFS, IFERROR)\n\n" +
      "Which one would you like a step-by-step example for?"
    );
  }

  const contextHint = courseContext
    ? `Since you're studying ${courseContext}, `
    : `For your ${trackName} path, `;

  return (
    `${contextHint}here's how to break "${question.trim()}" down simply:\n\n` +
    "1. Start with the core concept in plain English before memorizing syntax or jargon.\n" +
    "2. Connect it to a real business scenario (like tracking customer orders, retention, or product signups).\n" +
    "3. Practice with one small 5-minute exercise right after reading so it sticks.\n\n" +
    "Tell me which part feels most confusing — I can give you a concrete example or a quick practice question!"
  );
}
