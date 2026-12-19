import "dotenv/config";
import app from "./src/app";
import { connectRedis } from "./src/utils/redis";

const required = ["DATABASE_URL", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
    console.error(`Missing required env vars: ${missing.join(", ")}`);
    process.exit(1);
}

const PORT = process.env.PORT || 3000;

async function start() {
  await connectRedis();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

start();