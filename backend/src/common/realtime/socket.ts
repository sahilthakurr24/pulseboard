import { Server } from "socket.io";

let socketServer: Server | undefined;

export function setSocketServer(server: Server) {
  socketServer = server;
}

export function getSocketServer() {
  return socketServer;
}
