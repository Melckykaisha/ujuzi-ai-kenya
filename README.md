<div align="center">
# Ujuzi-AI
 
**An AI career companion for Kenyan university graduates**
 
Personalised career matching, skill-gap analysis and explainable guidance, grounded in Kenya's job market.
 
[**Live demo**](https://ujuzi-ai-kenya.lovable.app/landing) · [Features](#features) · [Getting started](#getting-started) · [Architecture](#architecture)
 
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-backend-3ECF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4?logo=googlegemini&logoColor=white)
 
</div>
---
 
## About
 
*Ujuzi* is Swahili for "skills". Kenya's universities produce thousands of graduates every year, but formal-sector jobs are scarce, and graduates from non-vocational degrees (Arts, Sociology, Communications, Economics and similar) often have no clear route from their degree to a career. University career offices are usually under-resourced and give generic advice.
 
Ujuzi-AI is a web app that gives each graduate personalised, always-available career guidance. A graduate builds a profile (degree, skills with proficiency, interests, goals, work experience). The app then:
 
- matches them to careers in a Kenyan-context career database,
- shows the skill gaps between their profile and market expectations,
- lets them chat with an AI assistant that already knows their profile, and
- **explains** every recommendation in plain language, so they understand *why* a career or skill is suggested instead of trusting a black box.
The system is a **decision-support tool**. It uses cautious language ("estimated", "based on observed patterns") and never guarantees outcomes.
 
> Built as a final-year research project for the BSc in Data Science at Meru University of Science and Technology.
 
## Features
 
| Area | What it does |
|---|---|
| **Profile builder** | Captures university, degree, graduation year, GPA, skills with proficiency levels (beginner / intermediate / advanced), interests, career goal, target industry and work experience. |
| **Career matching** | Ranks the top 5 careers from the database with a 0–100 match score and short reasoning. Aims for domain diversity and avoids pushing non-technical users into purely technical roles. Results are cached per user and only regenerated when the profile changes. |
| **Career paths** | A recommendations dashboard with a detail view per career (required skills, salary range, growth outlook, Kenyan employers) and an AI-generated market explanation. |
| **Skill-gap learning page** | Compares the user's skills with market thresholds, quantifies each gap, estimates learning time, and offers an AI explanation of why a skill matters for the user's matched careers. |
| **Profile-aware chat** | A streaming chat assistant that loads the user's profile, work experience, matched careers and skill gaps, so it never asks for information it already has. Conversations are saved and can be revisited. |
| **Explainable AI** | Dedicated explanation endpoints for careers and skills with structured, number-backed responses. |
| **Admin dashboard** | Role-based area with user statistics, charts, a user table and activity logs. |
| **Auth and settings** | Account sign-up and login, protected routes, light and dark theme. |
 
## Architecture
 
```mermaid
flowchart TD
    A["React SPA<br/>(Vite, Tailwind, shadcn-ui)"] -->|supabase-js| B[("Supabase<br/>Auth + Postgres + RLS")]
    A -->|invoke| C["Edge Functions (Deno)<br/>chat · recommend-careers<br/>career-explain · skill-explain"]
    C -->|read / write| B
    C -->|chat completions| D["Lovable AI Gateway<br/>google/gemini-2.5-flash"]
```
 
**Recommendation flow**
 
1. The user saves their profile. The app computes a hash of the fields that affect matching.
2. `recommend-careers` returns cached results if the hash is unchanged. Otherwise it loads the full `careers` table and the user's profile and work experience.
3. Gemini scores the careers using skill overlap weighted by proficiency (beginner 40%, intermediate 65%, advanced 85%), education alignment and market demand, and returns a structured top 5 through a tool call.
4. Results are saved to `user_recommendations`. The chat and explanation functions reuse them as context.
### Edge functions
 
| Function | Purpose |
|---|---|
| `recommend-careers` | Matches and ranks careers for a user, with profile-hash caching. |
| `chat` | Streaming career assistant, with profile, work history, matches and skill gaps injected as context. |
| `career-explain` | Explains the market demand, skills, salary and employers for one career, personalised when a profile is given. |
| `skill-explain` | Explains a quantified skill gap and why closing it matters. |
 
### Database
 
All tables use Row Level Security.
 
| Table | Purpose |
|---|---|
| `profiles` | Academic and career profile, skills with proficiency, interests |
| `work_experiences` | Per-user work history |
| `careers` | Career catalogue: title, required skills, typical degrees, salary range, growth outlook, Kenyan companies, category |
| `user_recommendations` | Cached recommendations and profile hash per user |
| `conversations`, `conversation_messages` | Saved chat history |
| `user_roles` | `admin` / `user` roles (enum `app_role`) |
| `activity_logs` | User activity for the admin dashboard |
 
Schema changes are versioned in [`supabase/migrations`](supabase/migrations).
 
## Tech stack
 
- **Frontend:** React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, shadcn-ui (Radix), Recharts, react-hook-form + Zod, react-markdown
- **Backend:** Supabase (Postgres, Auth, Row Level Security, Edge Functions on Deno)
- **AI:** Google Gemini 2.5 Flash, called through the Lovable AI Gateway
- **Tooling:** ESLint, Bun or npm
## Getting started
 
### Prerequisites
 
- Node.js 18+ and npm (or Bun)
- A [Supabase](https://supabase.com) project
- [Supabase CLI](https://supabase.com/docs/guides/cli) (only needed to deploy the database and edge functions)
### 1. Clone and install
 
```bash
git clone https://github.com/Melckykaisha/ujuzi-ai-kenya.git
cd ujuzi-ai-kenya
npm install
```
 
### 2. Configure environment variables
 
```bash
cp .env.example .env
```
 
Fill in the values from your Supabase project (Settings → API):
 
| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Anon / publishable key (safe for the browser when RLS is enabled) |
| `VITE_SUPABASE_PROJECT_ID` | Project reference ID |
 
### 3. Set up the database and functions
 
```bash
supabase link --project-ref <your-project-ref>
supabase db push                       # applies supabase/migrations
supabase functions deploy              # deploys the four edge functions
supabase secrets set LOVABLE_API_KEY=<your-key>
```
 
The `careers` table must contain career records for matching to work. Seed it with your own data (see [Data](#data)).
 
> **Running outside Lovable:** the edge functions call `https://ai.gateway.lovable.dev` with `LOVABLE_API_KEY`. To use the Gemini API directly, change the request URL, auth header and model name in each function under `supabase/functions/`.
 
### 4. Run the app
 
```bash
npm run dev
```
 
Open the URL Vite prints (usually http://localhost:5173).
 
### Scripts
 
| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run build:dev` | Development-mode build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
 
## Routes
 
| Path | Page |
|---|---|
| `/landing` | Public landing page |
| `/` | Chat assistant |
| `/profile-builder` | Create or edit your profile |
| `/profile` | View your profile |
| `/career-paths` | Matched careers and explanations |
| `/learning` | Skill gaps and learning priorities |
| `/settings` | Account and app settings |
| `/admin` | Admin dashboard (admin role only) |
 
## Project structure
 
```
ujuzi-ai-kenya/
├── public/                     # Static assets
├── src/
│   ├── components/             # Chat, dashboards, modals, admin widgets, shadcn-ui primitives
│   ├── contexts/               # ChatContext
│   ├── hooks/                  # useConversations, useAdminRole, ...
│   ├── integrations/supabase/  # Supabase client and generated types
│   ├── lib/                    # Utilities
│   └── pages/                  # Landing, Index, CareerPaths, Learning, Profile, Admin, ...
├── supabase/
│   ├── config.toml
│   ├── functions/              # chat, recommend-careers, career-explain, skill-explain
│   └── migrations/             # Versioned SQL schema
├── .env.example
└── package.json
```
 
## Data
 
The career catalogue and market-demand reference data are curated for the Kenyan context, drawing on public sources such as BrighterMonday, Ajira Digital and LinkedIn Kenya, plus course outlines and skill taxonomies. Records are structured by title, required skills, typical degrees, category, salary range, growth outlook and Kenyan employers.
 
Skill-gap thresholds and demand levels in the Learning page come from a curated reference table in the codebase, not from a live job-posting feed. Treat all figures as estimates for guidance.
 
## Evaluation
 
The prototype is assessed with a Design Science Research approach:
 
- **Functional testing** of chat, recommendations and dashboards
- **Accuracy assessment** of recommended careers against known suitable matches and user feedback
- **User testing** with Kenyan graduates, using questionnaires on ease of use, satisfaction and perceived usefulness
- **Qualitative feedback** on trust, clarity and educational value
## Security and privacy
 
- Row Level Security is enabled on every table. Users can only read and write their own data, and admin access is granted through the `user_roles` table.
- Only the Supabase **publishable** key belongs in the frontend. Service-role keys and the `LOVABLE_API_KEY` must stay in Supabase secrets and never be committed.
- Evaluation uses informed consent, and only aggregated, non-identifying results are reported.
## Limitations
 
- The career catalogue is small and curated, and Kenyan labour-market data is scarce and unevenly structured.
- Informal-sector and emerging careers are under-represented.
- Recommendations depend on a third-party LLM, so quality, cost and availability can change.
- The assistant can misread a query or miss cultural nuance, and it is not a substitute for human counsellors or mental-health support.
- Long-term employment outcomes are not tracked.
## Roadmap
 
- [ ] Collaborative filtering layer over anonymised user outcomes, to complement the LLM-based matching
- [ ] Live job-market data ingestion
- [ ] Swahili language support
- [ ] Low-bandwidth and offline-friendly mode
- [ ] Handoff to human career counsellors
- [ ] Automated tests and CI
## Author
 
**Melckzedek Kirya Kaisha**
BSc Data Science, Meru University of Science and Technology
GitHub: [@Melckykaisha](https://github.com/Melckykaisha)
 
Built with [Lovable](https://lovable.dev), [Supabase](https://supabase.com) and [Google Gemini](https://ai.google.dev).
 
## License
 
Add a license (for example MIT) or state "All rights reserved."
 
