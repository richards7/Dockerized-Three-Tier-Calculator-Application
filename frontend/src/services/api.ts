const API_BASE = "/api";

export interface Calculation {
  _id?: string;
  operation: string;
  a: number;
  b: number;
  result: number;
  createdAt?: string;
}

export async function calculate(
  operation: string,
  a: number,
  b: number
) {
  const response = await fetch(`${API_BASE}/calculate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      operation,
      a,
      b,
    }),
  });

  return response.json();
}

export async function getHistory(): Promise<Calculation[]> {
  const response = await fetch(`${API_BASE}/history`);
  return response.json();
}

export async function getHealth() {
  const response = await fetch(`${API_BASE}/health`);
  return response.json();
}
