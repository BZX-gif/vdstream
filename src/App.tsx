import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import Watch from "./pages/Watch";
import NotFound from "./pages/NotFound";
import { useVideos } from "./hooks/useVideos";

export default function App() {
  const catalog = useVideos();

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home {...catalog} />} />
          <Route path="/browse" element={<Browse {...catalog} />} />
          <Route path="/watch/:id" element={<Watch {...catalog} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
