import { useState } from "react";
import { calculate } from "../services/api";

interface Props {
  onCalculationComplete: () => void;
}

export default function Calculator({ onCalculationComplete }: Props) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCalculate(operation: string) {
    setLoading(true);
    setError("");

    try {
      const data = await calculate(
        operation,
        Number(a),
        Number(b)
      );

      if (data.error) {
        setError(data.error);
      } else {
        setResult(data.result);
        onCalculationComplete();
      }
    } catch (err) {
      setError("Backend not reachable.");
    }

    setLoading(false);
  }

  return (
    <div className="card">

      <h2>Dockerized Calculator</h2>

      <input
        type="number"
        placeholder="First Number"
        value={a}
        onChange={(e) => setA(e.target.value)}
      />

      <input
        type="number"
        placeholder="Second Number"
        value={b}
        onChange={(e) => setB(e.target.value)}
      />

      <div className="buttons">

        <button onClick={() => handleCalculate("add")}>+</button>

        <button onClick={() => handleCalculate("subtract")}>−</button>

        <button onClick={() => handleCalculate("multiply")}>×</button>

        <button onClick={() => handleCalculate("divide")}>÷</button>

      </div>

      {loading && (
        <p className="loading">
          Calculating...
        </p>
      )}

      {error && (
        <p className="error">
          {error}
        </p>
      )}

      {!loading && result !== "" && (
        <div className="result">
          <h3>Result</h3>
          <h1>{result}</h1>
        </div>
      )}

    </div>
  );
}
