import { useEffect, useState } from "react";
import { getHistory, Calculation } from "../services/api";

interface Props {
  refresh: number;
}

export default function History({ refresh }: Props) {

  const [history, setHistory] = useState<Calculation[]>([]);

  useEffect(() => {
    loadHistory();
  }, [refresh]);

  async function loadHistory() {
    try {
      const data = await getHistory();
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  }

  const symbols: Record<string, string> = {
    add: "+",
    subtract: "−",
    multiply: "×",
    divide: "÷"
  };

  return (
    <div className="history-card">

      <h2>Calculation History</h2>

      {history.length === 0 ? (
        <p>No calculations yet.</p>
      ) : (
        <ul>

          {history.map((item) => (

            <li key={item._id}>

              {item.a} {symbols[item.operation]} {item.b} =

              <strong> {item.result}</strong>

            </li>

          ))}

        </ul>
      )}

    </div>
  );

}
