import http from "node:http";
import { AddressInfo } from "node:net";
import { app } from "./app.js";
import { Server } from "socket.io";
import { env } from "./common/config/env.js";
import { getSocketServer, setSocketServer } from "./common/realtime/socket.js";

async function main() {
  try {
    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: "*",
        credentials: true,
      },
    });

    setSocketServer(io);

    server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        console.error(`Port ${env.port} is already in use`);
        process.exit(1);
      }

      console.error("Server failed:", error.message);
      process.exit(1);
    });

    //starting the server
    server.listen(env.port, () => {
      const address = server.address() as AddressInfo;
      console.log(`Server is running in http://localhost:${address.port}`);
    });
  } catch (error: any) {
    console.log("Something went wrong:", error.message);
  }
}

main().catch((err) => {
  console.error("Server startup failed:", err);
  process.exit(1);
});
