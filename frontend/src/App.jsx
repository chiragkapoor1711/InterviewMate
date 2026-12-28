import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SystemStatusProvider } from "./context/SystemStatusContext";
import { AppRoutes } from "./routes/AppRoutes";

export function App() {
  return (
    <BrowserRouter>
      <SystemStatusProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </SystemStatusProvider>
    </BrowserRouter>
  );
}

export default App;
