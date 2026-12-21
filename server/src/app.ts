import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes";
import pool from "./db/db";
import redis from "./utils/redis";

const app = express();
app.use(cookieParser());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
    res.send("Hello from NotifyHub backend!");
});

app.get("/health", async (req,res) => {
    const status = {redis:"down", db:"down"};

    try{
        await pool.query("SELECT 1");
        status.db = "up";
    }
    catch{
        //
    };
    try {
        await redis.ping();
        status.redis = "up";
    } catch {
        //
    }

    const healthy = status.db === "up" && status.redis === "up";
    res.status(healthy?200:503).json({
        status: healthy?"ok":"degraded",
        ...status,
    });

})

// Routes
app.use("/api/auth", authRoutes);

export default app;
