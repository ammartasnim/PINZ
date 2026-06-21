// src/App.jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import PinDetails from './pages/PinDetails';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';

const Favorites = () => <div className="p-8 text-white">user favorites wishlist view placeholder</div>;
const AdminOverview = () => <div className="p-8 text-white">admin like analytics overview dashboard</div>;

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CartProvider>
          <Router>
            <div className="min-h-screen bg-zinc-950 font-sans antialiased">
              <Navbar />

              <main className="container mx-auto max-w-7xl p-4">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/catalog" element={<Catalog />} />
                  <Route path="/pins/:id" element={<PinDetails />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />

                  {/* Protected Client Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['CLIENT', 'ADMIN']} />}>
                    <Route path="/favorites" element={<Favorites />} />
                  </Route>

                  {/* Protected Strict Admin Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                    <Route path="/admin" element={<AdminOverview />} />
                  </Route>
                </Routes>
              </main>
            </div>
          </Router>
        </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;