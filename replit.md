# EduPulse — School Management System

A full-stack school management platform built as a pnpm monorepo.

## Stack
- **Frontend**: React + Vite + TypeScript + Tailwind + shadcn/ui + recharts (artifact: `school`)
- **Backend**: Express + Drizzle ORM + Postgres (artifact: `api-server`)
- **API**: OpenAPI spec → generated React Query hooks (`@workspace/api-client-react`) and zod schemas (`@workspace/api-zod`)

## Roles
- **admin** — full access (students/teachers/classes/subjects, attendance, exams, grades, timetable, fees, announcements)
- **teacher** — class-scoped (students read, attendance, exams, grades, timetable, announcements)
- **student** — own data only (attendance, grades, timetable, fees, announcements)

## Auth
- Session-based, cookie name `sms_session`, 30-day TTL
- bcryptjs for password hashing
- `requireAuth` / `requireRole` middlewares

## Demo accounts
- `admin` / `admin123`
- `teacher1` / `teacher123`
- `student1` / `student123`

## Theme
- Purple primary (`262 60% 45%`), light blue accent, white surface, black accents
- Dark mode supported

## Key files
- `lib/api-spec/openapi.yaml` — single source of truth for all endpoints
- `lib/db/src/schema/*.ts` — Drizzle schemas
- `artifacts/api-server/src/routes/*.ts` — Express route handlers
- `artifacts/api-server/scripts/seed.ts` — demo data seed (run: `pnpm --filter @workspace/api-server seed`)
- `artifacts/school/src/pages/*` — React pages
- `artifacts/school/src/components/layout.tsx` — sidebar + role-aware nav
- `artifacts/school/src/components/bulk-import-students-dialog.tsx` — admin CSV bulk import (paste or upload, template download, per-row error reporting)
- `artifacts/school/src/pages/students/index.tsx` — Export CSV button downloads currently-filtered students list (client-side CSV generation, RFC 4180 escaping)
