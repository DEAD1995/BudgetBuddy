import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Supprimer les messages Vite de la console
if (import.meta.env.DEV) {
  const originalLog = console.log;
  console.log = (...args) => {
    const message = args.join(' ');
    // Filtrer les messages Vite HMR
    if (message.includes('[vite]') || 
        message.includes('connecting') || 
        message.includes('connected') || 
        message.includes('server connection lost') ||
        message.includes('Polling for restart')) {
      return;
    }
    originalLog.apply(console, args);
  };
}

createRoot(document.getElementById("root")!).render(<App />);
