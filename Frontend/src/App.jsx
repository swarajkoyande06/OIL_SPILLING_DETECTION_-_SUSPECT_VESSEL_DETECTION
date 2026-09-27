import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home/Home";
import OilSpillDetection from "./pages/OilSpillDetection/OilSpillDetection";
import AISAnalysis from "./pages/AISAnalysis/AISAnalysis";
import SuspectVessel from "./pages/SuspectVessel/SuspectVessel";
import Forecast from "./pages/Forecast/Forecast";
import Dashboard from "./pages/Dashboard/Dashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/oil-spill" element={<OilSpillDetection />} />
        <Route path="/ais" element={<AISAnalysis />} />
        <Route path="/suspect-vessel" element={<SuspectVessel />} />
        <Route path="/forecast" element={<Forecast />} />
        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;