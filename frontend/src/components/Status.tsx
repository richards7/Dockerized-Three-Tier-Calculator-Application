import { useEffect, useState } from "react";
import { getHealth } from "../services/api";

export default function Status() {

  const [status, setStatus] = useState("Checking...");

  useEffect(() => {

    checkHealth();

    const timer = setInterval(checkHealth, 10000);

    return () => clearInterval(timer);

  }, []);

  async function checkHealth() {

    try {

      await getHealth();

      setStatus("🟢 Backend Online");

    } catch {

      setStatus("🔴 Backend Offline");

    }

  }

  return (

    <div className="status-card">

      <h3>System Status</h3>

      <p>{status}</p>

    </div>

  );

}
