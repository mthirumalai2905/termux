const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const Docker = require("dockerode");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const docker = new Docker();

// Function to create and start a new container per connection
async function createAndStartNewContainer() {
  try {
    const container = await docker.createContainer({
      Image: "ubuntu", // You can change this to another image (e.g., "node", "alpine")
      Tty: true,
      Cmd: ["/bin/bash"],
      HostConfig: {
        AutoRemove: true,
      },
    });

    await container.start();
    console.log(`🆕 New container started: ${container.id.substring(0, 12)}`);
    return container;
  } catch (err) {
    console.error("Error creating new container:", err);
    throw err;
  }
}

wss.on("connection", async (ws) => {
  console.log("New WebSocket connection");

  try {
    // Create a new isolated container for the user
    const container = await createAndStartNewContainer();

    // Try different shell commands in order of preference
    const shellCommands = ["/bin/bash", "/bin/sh", "/bin/zsh"];
    let exec;
    let shellUsed = null;

    for (const shell of shellCommands) {
      try {
        exec = await container.exec({
          Cmd: [shell],
          AttachStdin: true,
          AttachStdout: true,
          AttachStderr: true,
          Tty: true,
        });
        shellUsed = shell;
        break;
      } catch (err) {
        console.log(`Shell ${shell} not available, trying next...`);
      }
    }

    if (!exec) {
      throw new Error("No compatible shell found in container");
    }

    console.log(`Using shell: ${shellUsed}`);

    const stream = await exec.start({
      hijack: true,
      stdin: true,
      Tty: true,
    });

    stream.on("data", (data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data.toString());
      }
    });

    ws.on("message", (msg) => {
      try {
        stream.write(msg);
      } catch (err) {
        console.error("Write error:", err);
      }
    });

    ws.on("close", async () => {
      console.log("WebSocket connection closed");
      try {
        stream.end();
        await container.stop(); // optional: can be skipped since AutoRemove is true
      } catch (err) {
        console.error("Cleanup error:", err);
      }
    });

    stream.on("error", (err) => {
      console.error("Stream error:", err);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send("❌ Stream error occurred\n");
      }
    });

  } catch (err) {
    console.error("Container connection error:", err);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(`❌ ${err.message}\n`);
      ws.close();
    }
  }
});

wss.on("error", (err) => {
  console.error("WebSocket server error:", err);
});

server.listen(3001, () => {
  console.log("✅ WebSocket server listening at ws://localhost:3001");
});
