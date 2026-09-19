import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AudioProvider, useAudio } from './context/AudioContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import SidebarIcons from './components/SidebarIcons';
import AdminLayout from './components/admin/AdminLayout';
import Landing from './pages/Landing';
import OAuthCallback from './pages/OAuthCallback';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import CustomPin from './pages/CustomPin';
import PinDetails from './pages/PinDetails';
import Contact from './pages/Contact';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPasswordLink';
import Favorites from './pages/Favorites';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import MyOrders from './pages/MyOrders';
import OrderDetail from './pages/OrderDetail';
import Notifications from './pages/Notifications';
import NotificationPreferences from './pages/NotificationPreferences';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import Dashboard from './pages/admin/Dashboard';
import AdminOrders from './pages/admin/AdminOrders';
import CreateOrder from './pages/admin/CreateOrder';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminPins from './pages/admin/AdminPins';
import CreatePin from './pages/admin/CreatePin';
import AdminPacks from './pages/admin/AdminPacks';
import AdminTags from './pages/admin/AdminTags';
import AdminClients from './pages/admin/AdminClients';
import AdminPayments from './pages/admin/AdminPayments';
import AdminContacts from './pages/admin/AdminContacts';
import AdminComments from './pages/admin/AdminComments';

const MainLayout = () => (
  <div className="min-h-screen font-sans antialiased pb-16">
    <SidebarIcons />
    <main className="relative z-10 container mx-auto max-w-7xl p-4">
      <Outlet />
    </main>
    <Navbar />
  </div>
);

const StartupChime = () => {
  const { play } = useAudio();
  const playedRef = useRef(false);

  useEffect(() => {
    if (playedRef.current) return;
    playedRef.current = true;
    play('startup');
  }, [play]);

  return null;
};

function App() {
  return (
    <AuthProvider>
      <AudioProvider>
      <StartupChime />
      <NotificationProvider>
        <CartProvider>
          <Router>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/oauth/callback" element={<OAuthCallback />} />
              <Route element={<MainLayout />}>
                <Route path="/home" element={<Home />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/custom-pin" element={<CustomPin />} />
                <Route path="/pins/:id" element={<PinDetails />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/order-confirmation" element={<OrderConfirmation />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/reset-password/:token" element={<ResetPassword />} />

                <Route element={<ProtectedRoute allowedRoles={['CLIENT', 'ADMIN']} />}>
                  <Route path="/favorites" element={<Favorites />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/notifications/preferences" element={<NotificationPreferences />} />
                  <Route path="/orders" element={<MyOrders />} />
                  <Route path="/orders/:id" element={<OrderDetail />} />
                  <Route path="/profile" element={<Profile />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<Dashboard />} />
                    <Route path="/admin/orders" element={<AdminOrders />} />
                    <Route path="/admin/orders/create" element={<CreateOrder />} />
                    <Route path="/admin/orders/:id" element={<AdminOrderDetail />} />
                    <Route path="/admin/pins" element={<AdminPins />} />
                    <Route path="/admin/pins/create" element={<CreatePin />} />
                    <Route path="/admin/pins/:id/edit" element={<CreatePin />} />
                    <Route path="/admin/pins/:id/comments" element={<AdminComments />} />
                    <Route path="/admin/comments" element={<AdminComments />} />
                    <Route path="/admin/packs" element={<AdminPacks />} />
                    <Route path="/admin/tags" element={<AdminTags />} />
                    <Route path="/admin/clients" element={<AdminClients />} />
                    <Route path="/admin/payments" element={<AdminPayments />} />
                    <Route path="/admin/contacts" element={<AdminContacts />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Router>
        </CartProvider>
      </NotificationProvider>
      </AudioProvider>
    </AuthProvider>
  );
}

export default App;