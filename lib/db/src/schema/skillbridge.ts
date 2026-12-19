import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const careerTracksTable = pgTable("career_tracks", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  baseMatchPercent: integer("base_match_percent").notNull().default(50),
  isRecommended: boolean("is_recommended").notNull().default(false),
  gapsToClose: integer("gaps_to_close").notNull().default(3),
  estimatedMonths: integer("estimated_months").notNull().default(5),
});

export const trackSkillsTable = pgTable("track_skills", {
  id: serial("id").primaryKey(),
  trackId: integer("track_id")
    .notNull()
    .references(() => careerTracksTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  priority: text("priority").notNull().default("medium"),
  subtitle: text("subtitle"),
  orderIndex: integer("order_index").notNull().default(0),
});

export const learnersTable = pgTable("learners", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").unique(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  country: text("country").notNull().default("Nigeria"),
  city: text("city").notNull().default("Lagos"),
  headline: text("headline").notNull().default("Aspiring Data Analyst"),
  goalType: text("goal_type").notNull().default("level_up"),
  selectedTrackId: integer("selected_track_id")
    .notNull()
    .references(() => careerTracksTable.id),
  weeklyHours: text("weekly_hours").notNull().default("5–8 hours"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  skillsJson: jsonb("skills_json").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  trackId: integer("track_id")
    .notNull()
    .references(() => careerTracksTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  provider: text("provider").notNull(),
  durationWeeks: integer("duration_weeks").notNull(),
  durationLabel: text("duration_label").notNull(),
  level: text("level").notNull().default("Beginner"),
  costLabel: text("cost_label").notNull().default("Free to audit"),
  isFree: boolean("is_free").notNull().default(true),
  iconType: text("icon_type").notNull().default("code"),
  shortSummary: text("short_summary").notNull(),
  whyThisCourse: text("why_this_course").notNull(),
  learningOutcomesJson: jsonb("learning_outcomes_json")
    .$type<string[]>()
    .notNull()
    .default([]),
});

export const courseModulesTable = pgTable("course_modules", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id")
    .notNull()
    .references(() => coursesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(45),
  orderIndex: integer("order_index").notNull().default(0),
});

export const learnerCourseStatesTable = pgTable(
  "learner_course_states",
  {
    id: serial("id").primaryKey(),
    learnerId: integer("learner_id")
      .notNull()
      .references(() => learnersTable.id, { onDelete: "cascade" }),
    courseId: integer("course_id")
      .notNull()
      .references(() => coursesTable.id, { onDelete: "cascade" }),
    isEnrolled: boolean("is_enrolled").notNull().default(false),
    isSaved: boolean("is_saved").notNull().default(false),
    enrolledAt: timestamp("enrolled_at"),
  },
  (table) => [
    uniqueIndex("learner_course_unique_idx").on(table.learnerId, table.courseId),
  ],
);

export const learnerModuleProgressTable = pgTable(
  "learner_module_progress",
  {
    id: serial("id").primaryKey(),
    learnerId: integer("learner_id")
      .notNull()
      .references(() => learnersTable.id, { onDelete: "cascade" }),
    moduleId: integer("module_id")
      .notNull()
      .references(() => courseModulesTable.id, { onDelete: "cascade" }),
    completed: boolean("completed").notNull().default(true),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("learner_module_unique_idx").on(table.learnerId, table.moduleId),
  ],
);

export const assistantMessagesTable = pgTable("assistant_messages", {
  id: serial("id").primaryKey(),
  learnerId: integer("learner_id")
    .notNull()
    .references(() => learnersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
