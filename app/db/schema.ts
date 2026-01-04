import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  decimal,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================
// USERS TABLE
// ============================================
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkId: varchar('clerk_id', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull(),
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  preferredWeightUnit: varchar('preferred_weight_unit', { length: 10 }).default('kg'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('users_clerk_id_idx').on(table.clerkId),
]);

// ============================================
// EXERCISES TABLE
// ============================================
export const exercises = pgTable('exercises', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  muscleGroup: varchar('muscle_group', { length: 50 }),
  equipment: varchar('equipment', { length: 50 }),
  exerciseType: varchar('exercise_type', { length: 50 }).default('strength'),
  isCustom: boolean('is_custom').default(false),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('exercises_name_idx').on(table.name),
  index('exercises_muscle_group_idx').on(table.muscleGroup),
  index('exercises_created_by_idx').on(table.createdBy),
  uniqueIndex('exercises_name_created_by_idx').on(table.name, table.createdBy),
]);

// ============================================
// WORKOUTS TABLE
// ============================================
export const workouts = pgTable('workouts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }),
  notes: text('notes'),
  startedAt: timestamp('started_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
  durationMinutes: integer('duration_minutes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('workouts_user_id_idx').on(table.userId),
  index('workouts_started_at_idx').on(table.startedAt),
  index('workouts_user_started_idx').on(table.userId, table.startedAt),
]);

// ============================================
// WORKOUT EXERCISES TABLE (Junction)
// ============================================
export const workoutExercises = pgTable('workout_exercises', {
  id: uuid('id').primaryKey().defaultRandom(),
  workoutId: uuid('workout_id').notNull().references(() => workouts.id, { onDelete: 'cascade' }),
  exerciseId: uuid('exercise_id').notNull().references(() => exercises.id, { onDelete: 'restrict' }),
  orderIndex: integer('order_index').notNull().default(0),
  notes: text('notes'),
  restSeconds: integer('rest_seconds'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('workout_exercises_workout_id_idx').on(table.workoutId),
  index('workout_exercises_exercise_id_idx').on(table.exerciseId),
  uniqueIndex('workout_exercises_workout_order_idx').on(table.workoutId, table.orderIndex),
]);

// ============================================
// SETS TABLE
// ============================================
export const sets = pgTable('sets', {
  id: uuid('id').primaryKey().defaultRandom(),
  workoutExerciseId: uuid('workout_exercise_id').notNull().references(() => workoutExercises.id, { onDelete: 'cascade' }),
  setNumber: integer('set_number').notNull(),
  weight: decimal('weight', { precision: 10, scale: 2 }),
  weightUnit: varchar('weight_unit', { length: 10 }).default('kg'),
  reps: integer('reps'),
  durationSeconds: integer('duration_seconds'),
  distance: decimal('distance', { precision: 10, scale: 2 }),
  distanceUnit: varchar('distance_unit', { length: 10 }),
  rpe: decimal('rpe', { precision: 3, scale: 1 }),
  isWarmup: boolean('is_warmup').default(false),
  isDropset: boolean('is_dropset').default(false),
  isFailure: boolean('is_failure').default(false),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('sets_workout_exercise_id_idx').on(table.workoutExerciseId),
  uniqueIndex('sets_workout_exercise_set_number_idx').on(table.workoutExerciseId, table.setNumber),
]);

// ============================================
// RELATIONS
// ============================================
export const usersRelations = relations(users, ({ many }) => ({
  workouts: many(workouts),
  customExercises: many(exercises),
}));

export const exercisesRelations = relations(exercises, ({ one, many }) => ({
  createdByUser: one(users, {
    fields: [exercises.createdBy],
    references: [users.id],
  }),
  workoutExercises: many(workoutExercises),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  user: one(users, {
    fields: [workouts.userId],
    references: [users.id],
  }),
  workoutExercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(workoutExercises, ({ one, many }) => ({
  workout: one(workouts, {
    fields: [workoutExercises.workoutId],
    references: [workouts.id],
  }),
  exercise: one(exercises, {
    fields: [workoutExercises.exerciseId],
    references: [exercises.id],
  }),
  sets: many(sets),
}));

export const setsRelations = relations(sets, ({ one }) => ({
  workoutExercise: one(workoutExercises, {
    fields: [sets.workoutExerciseId],
    references: [workoutExercises.id],
  }),
}));

// ============================================
// TYPE EXPORTS
// ============================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;

export type Workout = typeof workouts.$inferSelect;
export type NewWorkout = typeof workouts.$inferInsert;

export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type NewWorkoutExercise = typeof workoutExercises.$inferInsert;

export type Set = typeof sets.$inferSelect;
export type NewSet = typeof sets.$inferInsert;
