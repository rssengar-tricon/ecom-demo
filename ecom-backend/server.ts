import "dotenv/config";
import { validateConfig } from "./src/config/validator";
import { createApp, startServer } from "./src/boot";
import { appDeps } from "./src/di/container";

validateConfig();

const app = createApp(appDeps);
const PORT = parseInt(process.env.PORT || "3002", 10);
startServer(app, PORT);
