import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import errorHandler from "./middleware/errorHandler.js";
import verifyTokenMiddleware from "./middleware/verifyTokenMiddleware.js";
import demoProtectionMiddleware from "./middleware/demoProtectionMiddleware.js";
import authRouter from "./routes/authRouter.js";
import equipmentRouter from "./routes/equipmentRouter.js";
import imageRouter from "./routes/imageRouter.js";
import journalRouter from "./routes/journalRouter.js";
import runRouter from "./routes/runRouter.js";
import workoutRouter from "./routes/workoutRouter.js";

const app = express();

// Behind the nginx proxy: use the forwarded client IP
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Limit requests by IP to 1000 per 15min
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 }));

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-PINGOTHER"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
  })
);

app.use(express.json({ limit: "5mb" }));

app.get("/health", (req, res) => {
  res.status(200).send("OK");
});
app.use("/auth", authRouter);

// Everything below needs a logged in user. Demo users can only read.
const userOnly = [verifyTokenMiddleware, demoProtectionMiddleware];
app.use("/journals", userOnly, journalRouter);
app.use("/runs", userOnly, runRouter);
app.use("/workouts", userOnly, workoutRouter);
app.use("/equipment", userOnly, equipmentRouter);
app.use("/images", userOnly, imageRouter);

app.use("*", (req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use(errorHandler);

export default app;
