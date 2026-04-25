# InfraSketch Supabase Setup

This project's system design points to a small Supabase MVP:

- `auth.users`: managed by Supabase Auth
- `public.profiles`: optional public mirror of user info
- `public.diagrams`: saved diagrams, last generated code, and output format

## 1. Create the database objects

Open the Supabase project dashboard:

- `SQL Editor`
- paste [infrasketch_schema.sql](/c:/Users/shuda/InfraSketch/supabase/infrasketch_schema.sql)
- run it once

## 2. What each table is for

`auth.users`
- Supabase manages signup, login, password reset, and sessions here.

`public.profiles`
- Keeps app-safe user data you may want to read from the frontend.
- Auto-created from `auth.users` by trigger.

`public.diagrams`
- One row per saved diagram.
- `diagram_json` stores the React Flow structure.
- `generated_code` stores the latest YAML or compose output.
- `output_format` is either `docker` or `kubernetes`.

## 3. JSON shape for `diagram_json`

Use this shape when saving from frontend or FastAPI:

```json
{
  "nodes": [],
  "edges": [],
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  }
}
```

The current frontend can also save just:

```json
{
  "nodes": [],
  "edges": []
}
```

## 4. Recommended API mapping

`GET /diagrams`
- select: `id, name, diagram_json, output_format, created_at, updated_at, last_generated_at`

`GET /diagrams/:id`
- select: `id, name, description, diagram_json, generated_code, output_format, created_at, updated_at, last_generated_at`

`POST /diagrams`
- insert:

```json
{
  "user_id": "auth.uid() user id",
  "name": "Untitled Diagram",
  "diagram_json": {
    "nodes": [],
    "edges": []
  },
  "output_format": "docker"
}
```

`PUT /diagrams/:id`
- update any of:
  `name`, `description`, `diagram_json`, `generated_code`, `output_format`, `last_generated_at`

## 5. Suggested Supabase client env vars

Frontend:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Backend:

```env
SUPABASE_URL=your-project-url
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Use the `anon` key in the frontend and keep the `service_role` key only on the backend.

## 6. Nice next step

When you wire the current frontend to Supabase, the local diagram object maps cleanly like this:

- `diagram.id` -> `diagrams.id`
- `diagram.name` -> `diagrams.name`
- `diagram.format` -> `diagrams.output_format`
- `diagram.generatedCode` -> `diagrams.generated_code`
- `diagram.nodes` + `diagram.edges` -> `diagrams.diagram_json`
- `diagram.updatedAt` -> managed by database trigger
