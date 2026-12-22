import "dotenv/config";
import { app } from "./app.js";
import {
  connectDatabase,
  disconnectDatabase
} from "./config/database.js";

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";

async function startServer() {
  try {
    await connectDatabase();

    const server = app.listen(port, host, () => {
      console.log("CampusCore API Started");
      console.log(`Server: http://${host}:${port}`);
      console.log(`Health: http://${host}:${port}/api/health`);
    });

    const shutdown = () => {
      console.log("Shutting down server...");

      server.close(async () => {
        await disconnectDatabase();
        console.log("Database Disconnected");
      });
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);

  } catch (error) {
    console.error("Server startup failed:", error);
    await disconnectDatabase();
    process.exitCode = 1;
  }
}

startServer();
