import React, { useEffect, useRef } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import "xterm/css/xterm.css";

interface TerminalProps {
  onTerminalOutput: (command: string) => void;
}

const TerminalComponent: React.FC<TerminalProps> = ({ onTerminalOutput }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const inputBufferRef = useRef<string>("");

  useEffect(() => {
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      convertEol: true,
      theme: {
        background: "#1e1e1e",
        foreground: "#ffffff",
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current!);

    setTimeout(() => {
      fitAddon.fit();
      term.focus();
    }, 0);

    termRef.current = term;

    const socket = new WebSocket("ws://localhost:3001");
    socketRef.current = socket;

    term.writeln("Connecting to server...");

    socket.onopen = () => {
      term.writeln("✅ Connected to backend Docker shell");
      term.focus();
    };

    socket.onmessage = (event) => {
      term.write(event.data);
    };

    socket.onclose = () => {
      term.writeln("\r\n❌ Connection closed");
    };

    socket.onerror = () => {
      term.writeln("\r\n⚠️ Connection error");
    };

    term.onData((data) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(data);
      }

      const char = data.charCodeAt(0);

      if (char === 13) {
        // ENTER key → submit the command
        const cleaned = inputBufferRef.current.trim();
        if (cleaned.length > 0) {
          onTerminalOutput(cleaned); // Send command to TaskPanel
        }
        inputBufferRef.current = "";
      } else if (char === 127) {
        // BACKSPACE
        inputBufferRef.current = inputBufferRef.current.slice(0, -1);
      } else {
        inputBufferRef.current += data;
      }
    });

    const handleResize = () => {
      fitAddon.fit();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      socket.close();
      term.dispose();
      window.removeEventListener("resize", handleResize);
    };
  }, [onTerminalOutput]);

  return (
    <div
      ref={terminalRef}
      className="w-full h-full bg-black overflow-hidden"
      onClick={() => termRef.current?.focus()}
    />
  );
};

export default TerminalComponent;
