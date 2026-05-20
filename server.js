require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const { connectDatabase } = require("./config/db");

const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.set("io", io);

io.on("connection", (socket) => {
  socket.on("joinBoard", (sprintId) => {
    if (sprintId) socket.join(`board:${sprintId}`);
  });
});

connectDatabase()
  .then(() => {
    server.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error("Failed to connect to database", err);
    process.exit(1);
  });
