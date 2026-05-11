import { Router } from "express";
export const webdevRouter = Router();
webdevRouter.get("/templates", (_req, res) => {
  res.json({
    templates: [
      { id: "react-ts", name: "React + TypeScript + Tailwind", category: "frontend" },
      { id: "next-app", name: "Next.js App Router", category: "fullstack" },
      { id: "express-api", name: "Express REST API", category: "backend" },
      { id: "fastapi", name: "FastAPI + SQLAlchemy", category: "backend" },
      { id: "hono-api", name: "Hono + TypeScript", category: "backend" },
      { id: "t3-stack", name: "T3 Stack (Next+tRPC+Prisma)", category: "fullstack" },
    ],
  });
});
