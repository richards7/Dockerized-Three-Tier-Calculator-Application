import { useState } from "react";

import Calculator from "./components/Calculator";
import History from "./components/History";
import Status from "./components/Status";

function App() {

  const [refresh, setRefresh] = useState(0);

  return (

    <div className="container">

      <header>

        <h1>Dockerized Three-Tier Calculator</h1>

        <p>
          React • Node.js • Express • MongoDB • Docker
        </p>

      </header>

      <Calculator
        onCalculationComplete={() =>
          setRefresh((value) => value + 1)
        }
      />

      <History refresh={refresh} />

      <Status />

      <footer>

        Version 3.0

      </footer>

    </div>

  );

}

export default App;