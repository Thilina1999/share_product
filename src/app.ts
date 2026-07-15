import express, { Request, Response } from "express";
import bodyParser from "body-parser";
import cors, { CorsOptions } from "cors";
import dotenv from "dotenv";

import helmet from "helmet";

import cookieParser from "cookie-parser";

import usersRoutes from "./routes/users.routes";
import patientsRoutes from "./routes/patients.routes";
import authenticationRoutes from "./routes/authentication.routes";
import smsSendingRoutes from "./routes/smsSending.routes";
import dashboardRoutes from "./routes/dashbaord.routes";
import appointmentRoutes from "./routes/appointment.routes";

import database from "./database";

import { UserMap } from "./models/user";
import { PatientMap } from "./models/patient";
import { AppointmentMap } from "./models/appointment";
import { AppointmentChargeMap } from "./models/appointmentCharge";
import { SmsTemplateMap } from "./models/smsTemplate";
import { ScheduleMap } from "./models/schedules";

import { applyRelations } from "./models/relations";

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests from Postman, curl, mobile apps, server-to-server, etc.
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error("CORS blocked origin:", origin);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"]
};

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(cors(corsOptions));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cookieParser());

UserMap(database);
PatientMap(database);
AppointmentMap(database);
AppointmentChargeMap(database);
SmsTemplateMap(database);
ScheduleMap(database);

applyRelations();

app.get("/", (_req: Request, res: Response) => {
  res.send("Welcome to Dinusha Miracle Hand API");
});

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    message: "Welcome to Dinusha Miracle Hand API"
  });
});

app.use("/users", usersRoutes);
app.use("/patients", patientsRoutes);
app.use("/auth", authenticationRoutes);
app.use("/sms", smsSendingRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/appointments", appointmentRoutes);

export async function connectDB(): Promise<void> {
  try {
    await database.authenticate();
    await database.sync();
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection failed:", error);
  }
}

connectDB();

export default app;