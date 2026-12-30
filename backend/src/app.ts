import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import morgan from "morgan";
import { getFrontendUrl } from "./config/envConfig.js";
import { morganStream } from "./config/logger.js";
import { setupSwagger } from "./config/swagger.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/errorMiddleware.js";
import adminAdRoutes from "./routes/adminAdRoutes.js";
import adminFloorRoutes from "./routes/adminFloorRoutes.js";
import adminKioskRoutes from "./routes/adminKioskRoutes.js";
import adminPatientRoutes from "./routes/adminPatientRoutes.js";
import adminTvRoutes from "./routes/adminTvRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import displayRoutes from "./routes/displayRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import receptionRoutes from "./routes/receptionRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import tokenRoutes from "./routes/tokenRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import vitalsRoutes from "./routes/vitalsRoutes.js";

const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: getFrontendUrl(),
    credentials: true,
  }),
);
app.use(cookieParser());
const jsonParser = express.json();
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === "/api/admin/ads/upload") {
    next();
    return;
  }
  jsonParser(req, res, next);
});
app.use(morgan("dev", { stream: morganStream }));

setupSwagger(app);

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server is running
 */
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/users", userRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/tokens", tokenRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reception", receptionRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/vitals", vitalsRoutes);
app.use("/api/admin/kiosk", adminKioskRoutes);
app.use("/api/admin/tv", adminTvRoutes);
app.use("/api/admin/ads", adminAdRoutes);
app.use("/api/admin/floors", adminFloorRoutes);
app.use("/api/admin/patients", adminPatientRoutes);
app.use("/api/display", displayRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
