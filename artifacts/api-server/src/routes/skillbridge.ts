import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, desc, eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  db,
  careerTracksTable,
  coursesTable,
  courseModulesTable,
  learnersTable,
  learnerCourseStatesTable,
  learnerModuleProgressTable,
  assistantMessagesTable,
} from "@workspace/db";
import {
  UpdateProfileBody,
  SignUpLearnerBody,
  LoginLearnerBody,
  ListCoursesQueryParams,
  GetCourseParams,
  EnrollCourseParams,
  ToggleSaveCourseParams,
  ToggleModuleCompletionParams,
  ToggleModuleCompletionBody,
  SendAssistantMessageBody,
} from "@workspace/api-zod";
import {
  ensureSeeded,
  getDefaultDemoLearner,
  hashPassword,
  verifyPassword,
} from "../lib/seed";
import {
  LEARNER_COOKIE,
  resolveLearner,
  computeLearnerMetrics,
  formatLearnerProfile,
  buildCareerTracksForLearner,
  buildCourseSummaries,
  buildCourseDetail,
} from "../lib/skillbridge-service";

const router: IRouter = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 1000 * 60 * 60 * 24 * 30,
};

function getCookieLearnerId(req: Request): string | undefined {
  return req.cookies?.[LEARNER_COOKIE];
}

// GET /api/profile
router.get("/profile", async (req: Request, res: Response) => {
  try {
    const { learner, isAuthenticated } = await resolveLearner(
      getCookieLearnerId(req),
    );
    const formatted = await formatLearnerProfile(learner, isAuthenticated);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to get profile");
    res.status(500).json({ error: "Failed to load learner profile" });
  }
});

// PATCH /api/profile
router.patch("/profile", async (req: Request, res: Response) => {
  try {
    const parsed = UpdateProfileBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile update data" });
      return;
    }

    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const data = parsed.data;

    const updates: Partial<typeof learnersTable.$inferInsert> = {};
    if (data.fullName !== undefined) updates.fullName = data.fullName.trim();
    if (data.city !== undefined) updates.city = data.city.trim();
    if (data.country !== undefined) updates.country = data.country.trim();
    if (data.headline !== undefined) updates.headline = data.headline.trim();
    if (data.goalType !== undefined) updates.goalType = data.goalType;
    if (data.selectedTrackId !== undefined) {
      updates.selectedTrackId = data.selectedTrackId;
    }
    if (data.weeklyHours !== undefined) updates.weeklyHours = data.weeklyHours;
    if (data.onboardingCompleted !== undefined) {
      updates.onboardingCompleted = data.onboardingCompleted;
    }
    if (data.notificationsEnabled !== undefined) {
      updates.notificationsEnabled = data.notificationsEnabled;
    }
    if (data.skills !== undefined) {
      updates.skillsJson = data.skills;
    }

    const [updated] =
      Object.keys(updates).length > 0
        ? await db
            .update(learnersTable)
            .set(updates)
            .where(eq(learnersTable.id, learner.id))
            .returning()
        : [learner];

    res.cookie(LEARNER_COOKIE, String(updated.id), COOKIE_OPTIONS);
    const formatted = await formatLearnerProfile(updated, true);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to update profile");
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// POST /api/auth/signup
router.post("/auth/signup", async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const parsed = SignUpLearnerBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please fill in all fields (password must be at least 8 characters).",
      });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const [existing] = await db
      .select()
      .from(learnersTable)
      .where(eq(learnersTable.email, normalizedEmail))
      .limit(1);

    if (existing) {
      res.status(400).json({
        error: "An account with this email already exists. Try logging in instead.",
      });
      return;
    }

    const [defaultTrack] = await db
      .select()
      .from(careerTracksTable)
      .orderBy(asc(careerTracksTable.id))
      .limit(1);

    const [created] = await db
      .insert(learnersTable)
      .values({
        fullName: parsed.data.fullName.trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(parsed.data.password),
        country: parsed.data.country.trim(),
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

    res.cookie(LEARNER_COOKIE, String(created.id), COOKIE_OPTIONS);
    const formatted = await formatLearnerProfile(created, true);
    res.status(201).json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to sign up learner");
    res.status(500).json({ error: "Could not create account" });
  }
});

// POST /api/auth/login
router.post("/auth/login", async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const parsed = LoginLearnerBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(401).json({ error: "Incorrect password. Try again or reset it." });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const [found] = await db
      .select()
      .from(learnersTable)
      .where(eq(learnersTable.email, normalizedEmail))
      .limit(1);

    if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
      res.status(401).json({
        error: "Incorrect password. Try again or reset it.",
      });
      return;
    }

    res.cookie(LEARNER_COOKIE, String(found.id), COOKIE_OPTIONS);
    const formatted = await formatLearnerProfile(found, true);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to log in learner");
    res.status(500).json({ error: "Login failed" });
  }
});

// POST /api/auth/logout
router.post("/auth/logout", async (_req: Request, res: Response) => {
  res.cookie(LEARNER_COOKIE, "logged_out", COOKIE_OPTIONS);
  res.json({ ok: true });
});

// POST /api/auth/demo
router.post("/auth/demo", async (req: Request, res: Response) => {
  try {
    const demo = await getDefaultDemoLearner();
    res.cookie(LEARNER_COOKIE, String(demo.id), COOKIE_OPTIONS);
    const formatted = await formatLearnerProfile(demo, true);
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to load demo learner");
    res.status(500).json({ error: "Failed to load demo account" });
  }
});

// GET /api/dashboard
router.get("/dashboard", async (req: Request, res: Response) => {
  try {
    const { learner, isAuthenticated } = await resolveLearner(
      getCookieLearnerId(req),
    );
    const profile = await formatLearnerProfile(learner, isAuthenticated);
    const tracks = await buildCareerTracksForLearner(learner);
    const activeTrack =
      tracks.find((t) => t.id === learner.selectedTrackId) ?? tracks[0];

    const courses = await buildCourseSummaries(learner.id, {
      trackId: activeTrack.id,
    });

    const continueCourse =
      courses.find((c) => c.isEnrolled && c.progressPercent < 100) ??
      courses.find((c) => c.isEnrolled) ??
      null;

    const metrics = await computeLearnerMetrics(learner.id, activeTrack.id);

    res.json({
      profile,
      activeTrack,
      continueCourse,
      recommendedCourses: courses,
      completedModulesCount: metrics.completedModulesCount,
      totalModulesCount: metrics.totalModulesCount,
      hoursLogged: metrics.hoursLogged,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load dashboard");
    res.status(500).json({ error: "Failed to load dashboard" });
  }
});

// GET /api/career-tracks
router.get("/career-tracks", async (req: Request, res: Response) => {
  try {
    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const tracks = await buildCareerTracksForLearner(learner);
    res.json(tracks);
  } catch (err) {
    req.log.error({ err }, "Failed to list career tracks");
    res.status(500).json({ error: "Failed to list career tracks" });
  }
});

// GET /api/courses
router.get("/courses", async (req: Request, res: Response) => {
  try {
    const parsed = ListCoursesQueryParams.safeParse(req.query);
    const params = parsed.success ? parsed.data : {};
    const { learner } = await resolveLearner(getCookieLearnerId(req));

    const courses = await buildCourseSummaries(learner.id, {
      filter: params.filter,
      trackId: params.trackId,
      search: params.search,
    });

    res.json(courses);
  } catch (err) {
    req.log.error({ err }, "Failed to list courses");
    res.status(500).json({ error: "Failed to list courses" });
  }
});

// GET /api/courses/:courseId
router.get("/courses/:courseId", async (req: Request, res: Response) => {
  try {
    const parsed = GetCourseParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const detail = await buildCourseDetail(learner.id, parsed.data.courseId);
    if (!detail) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    res.json(detail);
  } catch (err) {
    req.log.error({ err }, "Failed to get course");
    res.status(500).json({ error: "Failed to load course details" });
  }
});

// POST /api/courses/:courseId/enroll
router.post("/courses/:courseId/enroll", async (req: Request, res: Response) => {
  try {
    const parsed = EnrollCourseParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const [course] = await db
      .select()
      .from(coursesTable)
      .where(eq(coursesTable.id, parsed.data.courseId))
      .limit(1);

    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    await db
      .insert(learnerCourseStatesTable)
      .values({
        learnerId: learner.id,
        courseId: course.id,
        isEnrolled: true,
        isSaved: false,
        enrolledAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          learnerCourseStatesTable.learnerId,
          learnerCourseStatesTable.courseId,
        ],
        set: { isEnrolled: true, enrolledAt: new Date() },
      });

    const detail = await buildCourseDetail(learner.id, course.id);
    res.json(detail);
  } catch (err) {
    req.log.error({ err }, "Failed to enroll in course");
    res.status(500).json({ error: "Failed to enroll in course" });
  }
});

// POST /api/courses/:courseId/save
router.post("/courses/:courseId/save", async (req: Request, res: Response) => {
  try {
    const parsed = ToggleSaveCourseParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const [course] = await db
      .select()
      .from(coursesTable)
      .where(eq(coursesTable.id, parsed.data.courseId))
      .limit(1);

    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const [existing] = await db
      .select()
      .from(learnerCourseStatesTable)
      .where(
        and(
          eq(learnerCourseStatesTable.learnerId, learner.id),
          eq(learnerCourseStatesTable.courseId, course.id),
        ),
      )
      .limit(1);

    const nextSaved = !(existing?.isSaved ?? false);

    await db
      .insert(learnerCourseStatesTable)
      .values({
        learnerId: learner.id,
        courseId: course.id,
        isEnrolled: existing?.isEnrolled ?? false,
        isSaved: nextSaved,
      })
      .onConflictDoUpdate({
        target: [
          learnerCourseStatesTable.learnerId,
          learnerCourseStatesTable.courseId,
        ],
        set: { isSaved: nextSaved },
      });

    const detail = await buildCourseDetail(learner.id, course.id);
    res.json(detail);
  } catch (err) {
    req.log.error({ err }, "Failed to toggle save course");
    res.status(500).json({ error: "Failed to update saved course" });
  }
});

// PATCH /api/courses/:courseId/modules/:moduleId
router.patch(
  "/courses/:courseId/modules/:moduleId",
  async (req: Request, res: Response) => {
    try {
      const paramsParsed = ToggleModuleCompletionParams.safeParse(req.params);
      const bodyParsed = ToggleModuleCompletionBody.safeParse(req.body);
      if (!paramsParsed.success || !bodyParsed.success) {
        res.status(400).json({ error: "Invalid module progress update" });
        return;
      }

      const { learner } = await resolveLearner(getCookieLearnerId(req));
      const { courseId, moduleId } = paramsParsed.data;
      const { completed } = bodyParsed.data;

      const [mod] = await db
        .select()
        .from(courseModulesTable)
        .where(
          and(
            eq(courseModulesTable.id, moduleId),
            eq(courseModulesTable.courseId, courseId),
          ),
        )
        .limit(1);

      if (!mod) {
        res.status(404).json({ error: "Module not found" });
        return;
      }

      // Ensure learner is enrolled if checking off a module
      if (completed) {
        await db
          .insert(learnerCourseStatesTable)
          .values({
            learnerId: learner.id,
            courseId,
            isEnrolled: true,
            isSaved: false,
            enrolledAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [
              learnerCourseStatesTable.learnerId,
              learnerCourseStatesTable.courseId,
            ],
            set: { isEnrolled: true },
          });
      }

      await db
        .insert(learnerModuleProgressTable)
        .values({
          learnerId: learner.id,
          moduleId,
          completed,
          completedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            learnerModuleProgressTable.learnerId,
            learnerModuleProgressTable.moduleId,
          ],
          set: { completed, completedAt: new Date() },
        });

      const detail = await buildCourseDetail(learner.id, courseId);
      res.json(detail);
    } catch (err) {
      req.log.error({ err }, "Failed to update module progress");
      res.status(500).json({ error: "Failed to update module progress" });
    }
  },
);

// GET /api/progress
router.get("/progress", async (req: Request, res: Response) => {
  try {
    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const tracks = await buildCareerTracksForLearner(learner);
    const activeTrack =
      tracks.find((t) => t.id === learner.selectedTrackId) ?? tracks[0];

    const allCourses = await buildCourseSummaries(learner.id);
    const enrolledCourses = allCourses.filter((c) => c.isEnrolled);
    const savedCourses = allCourses.filter((c) => c.isSaved);
    const metrics = await computeLearnerMetrics(learner.id, activeTrack.id);

    const completedSkillsCount = activeTrack.skills.filter(
      (s) => s.completed,
    ).length;

    res.json({
      jobReadyScore: enrolledCourses.length === 0 ? 0 : metrics.jobReadyScore,
      trackName: activeTrack.name,
      estimatedMonths: activeTrack.estimatedMonths,
      weeklyHours: learner.weeklyHours,
      hoursLogged: metrics.hoursLogged,
      completedSkillsCount,
      totalSkillsCount: activeTrack.skills.length,
      enrolledCourses,
      savedCourses,
      skills: activeTrack.skills,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load progress");
    res.status(500).json({ error: "Failed to load progress summary" });
  }
});

// GET /api/assistant/messages
router.get("/assistant/messages", async (req: Request, res: Response) => {
  try {
    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const messages = await db
      .select()
      .from(assistantMessagesTable)
      .where(eq(assistantMessagesTable.learnerId, learner.id))
      .orderBy(asc(assistantMessagesTable.id));

    res.json({
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
      suggestedPrompts: [
        "Explain SQL JOINs with a simple example",
        "How do I clean missing data in pandas?",
        "What portfolio project helps me get hired?",
      ],
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load assistant messages");
    res.status(500).json({ error: "Failed to load assistant chat" });
  }
});

// POST /api/assistant/messages
router.post("/assistant/messages", async (req: Request, res: Response) => {
  try {
    const parsed = SendAssistantMessageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please enter a question." });
      return;
    }

    const { learner } = await resolveLearner(getCookieLearnerId(req));
    const [track] = await db
      .select()
      .from(careerTracksTable)
      .where(eq(careerTracksTable.id, learner.selectedTrackId))
      .limit(1);

    const recentRows = await db
      .select()
      .from(assistantMessagesTable)
      .where(eq(assistantMessagesTable.learnerId, learner.id))
      .orderBy(desc(assistantMessagesTable.id))
      .limit(12);

    const priorHistory = recentRows.reverse().map((m) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as
        | "user"
        | "assistant",
      content: m.content,
    }));

    const userContent = parsed.data.content.trim();
    const [userMsg] = await db
      .insert(assistantMessagesTable)
      .values({
        learnerId: learner.id,
        role: "user",
        content: userContent,
      })
      .returning();

    const metrics = await computeLearnerMetrics(
      learner.id,
      learner.selectedTrackId,
    );
    const enrolled = (await buildCourseSummaries(learner.id))
      .filter((c) => c.isEnrolled)
      .map((c) => `${c.title} (${c.progressPercent}%)`);

    const systemPrompt = [
      "You are the SkillBridge AI Learning Assistant — a warm, clear, practical career and study tutor.",
      `Learner: ${learner.fullName} (${learner.headline || "Aspiring professional"}, ${learner.city ? `${learner.city}, ` : ""}${learner.country}).`,
      `Active career track: ${track?.name ?? "Data Analyst"} (${metrics.jobReadyScore}% job-ready, study goal ${learner.weeklyHours}/week).`,
      enrolled.length > 0
        ? `Currently enrolled courses: ${enrolled.join(", ")}.`
        : "No courses enrolled yet.",
      parsed.data.courseContext
        ? `Current course context: ${parsed.data.courseContext}.`
        : "",
      "Guidelines:",
      "- Explain technical concepts (SQL, Python, pandas, Power BI, Excel, Statistics, Product Management, UI/UX Design, resumes, interviews) in plain, encouraging English.",
      "- Use short paragraphs, concrete real-world examples (like Customers/Orders tables or retail/fintech metrics), and brief code snippets when helpful.",
      "- End with a short, optional next step or 1-minute practice question when appropriate.",
      "- Do not use emojis.",
    ]
      .filter(Boolean)
      .join("\n");

    const completion = await openai.chat.completions.create({
      model: "gpt-6.1-sol",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        ...priorHistory,
        { role: "user", content: userContent },
      ],
    });

    const replyText =
      completion.choices[0]?.message?.content?.trim() ||
      "I couldn't generate a response right now. Please try asking again.";

    const [assistantMsg] = await db
      .insert(assistantMessagesTable)
      .values({
        learnerId: learner.id,
        role: "assistant",
        content: replyText,
      })
      .returning();

    res.status(201).json({
      userMessage: {
        id: userMsg.id,
        role: "user",
        content: userMsg.content,
        createdAt: userMsg.createdAt.toISOString(),
      },
      assistantMessage: {
        id: assistantMsg.id,
        role: "assistant",
        content: assistantMsg.content,
        createdAt: assistantMsg.createdAt.toISOString(),
      },
    });
  } catch (err) {
    req.log.error({ err }, "Failed to send assistant message");
    res.status(502).json({
      error: "The AI Learning Assistant could not respond right now. Please try again.",
    });
  }
});

// DELETE /api/assistant/messages
router.delete("/assistant/messages", async (req: Request, res: Response) => {
  try {
    const { learner } = await resolveLearner(getCookieLearnerId(req));
    await db
      .delete(assistantMessagesTable)
      .where(eq(assistantMessagesTable.learnerId, learner.id));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to clear assistant messages");
    res.status(500).json({ error: "Failed to clear messages" });
  }
});

export default router;
