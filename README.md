# Smart Water Level — a Lovable Prototyping Experiment

> **Note:** This is a **learning / sandbox repository**. It was created to explore how [Lovable](https://lovable.dev) works and to evaluate how well it handles rapid prototyping of web apps from a plain-language description. It is not a production-ready project.

---

## Why this repository exists

Lovable is an AI-powered app builder: you describe what you want in natural language, and it generates a full-stack web application (UI, routing, auth, database and API), which can be previewed live, edited through chat, and synced to GitHub.

The goal here was to answer a few practical questions:

- How far can a **single, detailed prompt** take you toward a working prototype?
- How closely does the generated code follow **architectural instructions** (folder structure, modules, enums, security rules)?
- What does the **GitHub sync** look like, and how easy is it to continue development locally?
- Where does the tool make its own decisions, and when do you need to step in?

## The test case: an ultrasonic water level monitor

To make the experiment realistic, the prompt described an IoT dashboard for an **ESP32 + ultrasonic sensor** that measures water accumulation at a given location and sends readings over Wi-Fi using an API key.

The original prompt (written in Portuguese) asked for:

- A simple **login page** and **user sign-up** (email + password)
- A **CRUD for sensors** (create, list, edit, delete), each with its own API key
- A **dashboard with charts**, including time of day (X) vs. rainfall in mm (Y)
- A **status enum** to classify readings: *Dry*, *Slightly wet*, *Wet*, *Flooded*
- A **feature-based folder structure** (one module per feature with controller, schemas and service)
- **Secure API responses** (never returning API keys or tokens)
- A `SENSOR_API_KEY`-style setup for a primary sensor
- **Light/dark mode** toggle and a **collapsible sidebar** (hamburger button)

## What Lovable generated

| Area | Result |
| --- | --- |
| Framework | [TanStack Start](https://tanstack.com/start) (React 19 + Vite) with file-based routing |
| UI | Tailwind CSS + [shadcn/ui](https://ui.shadcn.com) (Radix) components, light/dark theme, collapsible sidebar |
| Charts | [Recharts](https://recharts.org) |
| Backend / Auth / DB | [Supabase](https://supabase.com) (auth, Postgres, SQL migrations in `supabase/migrations`) |
| Validation | Zod schemas per module |
| Sensor ingestion | Public endpoint at `POST /api/public/readings` for devices to send readings |
| Domain logic | `WaterStatus` and `SensorHealth` enums in `src/enums` |

### Project structure

```
src/
├── components/        # App shell, sidebar, theme toggle, shadcn/ui components
├── enums/             # WaterStatus, SensorHealth and their labels/messages
├── infra/supabase/    # Supabase clients (browser/server) and auth middleware
├── modules/
│   ├── auth/          # auth.controller / auth.schemas / auth.service
│   └── sensors/       # sensors.controller / sensors.schemas / sensors.service
└── routes/
    ├── auth.tsx                  # Login / sign-up
    ├── _authenticated/
    │   ├── dashboard.tsx         # Charts and water status
    │   └── sensores.tsx          # Sensor CRUD
    └── api/public/readings.ts    # Device ingestion endpoint
supabase/
└── migrations/        # Database schema
```

## Takeaways

**What worked well**

- Going from a single prompt to a navigable app with auth, CRUD and charts takes minutes, not days.
- Architectural requests were largely respected: feature modules (`controller` / `schemas` / `service`), a dedicated enums file and protected routes.
- UI requirements such as dark mode and the collapsible sidebar came out polished by default, thanks to shadcn/ui.
- GitHub sync makes it easy to clone the project and keep working in your own editor.

**What to watch out for**

- **Lovable picks its own stack.** The prompt suggested Python for data analysis, but Lovable generated a TypeScript + Supabase app, because that is the stack it is built around. If a specific language or backend matters, plan to build that part yourself.
- Some instructions get *reinterpreted* rather than followed literally (for example, custom JWT hashing was replaced by Supabase's managed auth). That is often a sensible choice, but you should review it.
- The generated code still needs a **human review**, especially for security (row-level security policies, secret handling, API validation) before anything goes to production.
- It is best treated as a **prototyping and validation tool**: great for testing ideas, demos and UI flows, less so as the final architecture.

## How to use Lovable for prototyping

A workflow that worked well in this experiment:

1. **Write a detailed first prompt.** Describe the pages, the main entities, the business rules and any constraints (structure, security, UI). The more specific, the better the first version.
2. **Iterate in small steps.** Ask for one change at a time through the chat (for example, "add a mock sensor to the registration form") and check the live preview after each one.
3. **Connect GitHub early.** Every change is committed to the repo, which gives you history and lets you continue locally.
4. **Review the generated code.** Read the folder structure, database migrations and API routes to make sure they match what you asked for.
5. **Decide what to keep.** Use the prototype to validate the idea with users or stakeholders, then either keep evolving it or use it as a reference for a production build.

## Running locally

Requirements: Node.js (LTS) and npm, or [Bun](https://bun.sh).

```sh
git clone https://github.com/Artthurito/smart-water-level.git
cd smart-water-level
npm install
cp .env.example .env   # fill in your Supabase project values
npm run dev
```

Available scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format the code with Prettier |

You will need a Supabase project and must apply the migrations in `supabase/migrations` to reproduce the database.

## License

This repository is shared for educational purposes only.
