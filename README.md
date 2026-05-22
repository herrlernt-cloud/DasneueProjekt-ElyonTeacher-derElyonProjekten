# Elyon-Teacher

Standalone **teacher portal** extracted from [Elyon-G](../Elyon-G). Same Supabase backend and RPCs; runs on its own dev server (port **8081**).

## Routes

| Path | Screen |
|------|--------|
| `/` | Redirects to `/login` |
| `/login` | Teacher sign-in + course code gate |
| `/dashboard` | Sections, grades, recommendations |
| `/help` | Support / contact |

Legacy URLs from the main app still work: `/teacher/login`, `/teacher/dashboard`, `/teacher/help`.

## Setup

```bash
cd Elyon-Teacher
npm install
cp .env.example .env   # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Open http://localhost:8081/login

## Environment

| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL (same as Elyon-G) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (same as Elyon-G) |

## Supabase (database)

Apply migrations in `supabase/migrations/` to the **same** Supabase project as Elyon-G:

- `20260520120000_teachers_recommendations.sql` — teachers table, recommendations, core RPCs
- `20260522130000_teacher_first_login_portal_audit.sql` — first-login flow, course code, onboarding, audit

### RPCs used by this app

- `teacher_login`
- `teacher_verify_course_code` / `teacher_confirm_course_code`
- `complete_teacher_onboarding`
- `teacher_get_recommendations` / `teacher_save_recommendation`
- `admin_list_students` (teacher reads student roster)
- Grade RPCs from `academic-api` (`fetchStudentGrades`, `saveStudentGrade`)

Teachers are **created and managed** in Elyon-G’s superadmin portal (`TeachersManagementPanel`), not in this app.

---

## File inventory (copied from Elyon-G)

### Pages (`src/pages/`)

- `TeacherGate.tsx` — login, course code, session storage
- `Teacher.tsx` — dashboard (sections, grades, recommendations)
- `TeacherHelp.tsx` — help page wrapper
- `NotFound.tsx`

### Teacher UI (`src/components/teacher/`)

- `TeacherGateBrandIntro.tsx`
- `TeacherManualGradePanel.tsx`
- `TeacherPortalCard.tsx`
- `TeacherSupportPanel.tsx`
- `TeacherWelcomeDialog.tsx`

### Shared components

- `src/components/GradeNotAvailable.tsx`
- `src/components/PageTitleSync.tsx`
- `src/components/ui/*` — shadcn UI kit

### Libraries (`src/lib/`)

| File | Role |
|------|------|
| `teacher-api.ts` | Login, recommendations, password verify |
| `teacher-onboarding.ts` | Course code confirm, onboarding complete |
| `teacher-support.ts` | Support phone constants |
| `academic-api.ts` | Students list, grades read/write |
| `course-themes.ts` | Subject theme colors/icons |
| `course-catalog.ts` | Course metadata (used by academic-api) |
| `grades.ts` | Grade calculations and labels |
| `mock-data.ts` | Shared types (`CourseTheme`, `AssessmentRow`, …) |
| `stream-courses.ts` | Stream parsing for grade UI |
| `subject-faculty.ts` | Instructor names |
| `auth.ts` | Student record types (academic-api dependency) |
| `supabase.ts` | Supabase client + RPC helper |
| `query-client.ts` | React Query client |
| `utils.ts` | `cn()` and utilities |
| `routes.ts` | Teacher-only routes |
| `page-titles.ts` | Document titles |

### Assets

- `src/assets/elyongraded-logo.png`

### Hooks

- `src/hooks/use-toast.ts`
- `src/hooks/use-mobile.tsx`

### Config (project root)

- `package.json`, `vite.config.ts`, `tsconfig*.json`
- `tailwind.config.ts`, `postcss.config.js`, `components.json`, `eslint.config.js`
- `index.html`, `src/index.css`, `src/main.tsx`

### Left in Elyon-G (not duplicated here)

- Student, admin, and superadmin portals
- `TeachersManagementPanel.tsx` (superadmin creates teachers)
- Superadmin teacher registry RPCs (`superadmin_list_teachers`, etc.)

To run **only** the teacher experience in the monolith app, use this folder instead of Elyon-G teacher routes.
