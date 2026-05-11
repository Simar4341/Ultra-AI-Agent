import { Router, type Request, type Response, type NextFunction } from "express";
import { CodeAgent } from "../agents/CodeAgent";

export const codeRouter = Router();
const codeAgent = new CodeAgent();

// Execute code
codeRouter.post("/execute", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, language } = req.body;
    if (!code || !language) { res.status(400).json({ error: "code and language required" }); return; }
    const result = await codeAgent.executeCode(code, language);
    res.json(result);
  } catch (err) { next(err); }
});

// Extract code blocks from markdown
codeRouter.post("/extract", (req: Request, res: Response) => {
  const { content } = req.body;
  const artifacts = codeAgent.extractCodeBlocks(content || "");
  res.json({ artifacts });
});
