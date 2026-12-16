/* eslint-disable */
import AllRoute from "./routes/AllRoute";
import { LanguageProvider } from "./context/LanguageContext";
import { SessionTimeout } from "./components/SessionTimeout";

function App() {
  return (
    <LanguageProvider>
      <div className="App">
        <SessionTimeout>
          <AllRoute />
        </SessionTimeout>
      </div>
    </LanguageProvider>
  );
}

export default App;
