import { Router, type Request, type Response, type NextFunction } from "express";
import { TaskAgent } from "../agents/TaskAgent";

export const taskRouter = Router();
const taskAgent = new TaskAgent();

taskRouter.get("/session/:sessionId", (req: Request, res: Response, next: NextFunction) => {
  try {
    const tasks = taskAgent.getSessionTasks(req.params.sessionId);
    res.json({ tasks });
  } catch (err) { next(err); }
});

taskRouter.patch("/:taskId/status", (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, result } = req.body;
    taskAgent.updateTaskStatus(req.params.taskId, status, result);
    res.json({ success: true });
  } catch (err) { next(err); }
});
