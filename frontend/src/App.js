import { useSelector } from "react-redux";
import AllRoute from "./routes/AllRoute";
import Navbar from "./components/UserComponents/UserNavbar";
import { Box, Text } from "@chakra-ui/react";


function App() {
  return (
    <div className="App">
      <AllRoute />
    </div>
  );
}

export default App;
