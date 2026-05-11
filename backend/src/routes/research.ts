// ── Research Route ────────────────────────────────────────────────────────────
import { Router, type Request, type Response, type NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";
import multer from "multer";
import path from "path";
import { ResearchAgent } from "../agents/ResearchAgent";
import { CodeAgent } from "../agents/CodeAgent";
import { TaskAgent } from "../agents/TaskAgent";

export const researchRouter = Router();
const researchAgent = new ResearchAgent();

researchRouter.post("/search", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { query, maxResults = 8 } = req.body;
    if (!query) { res.status(400).json({ error: "query required" }); return; }
    const results = await researchAgent.webSearch(query, maxResults);
    res.json({ query, results });
  } catch (err) { next(err); }
});

researchRouter.post("/scrape", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url } = req.body;
    if (!url) { res.status(400).json({ error: "url required" }); return; }
    const content = await researchAgent.fetchPage(url);
    res.json({ url, content: content.slice(0, 20000), length: content.length });
  } catch (err) { next(err); }
});
