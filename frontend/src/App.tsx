import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ConsoleLayout } from './components/console/ConsoleLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider } from './contexts/AuthContext'
import { Login } from './pages/Login'
import { BookingsPage } from './pages/console/BookingsPage'
import { CalendarPage } from './pages/console/CalendarPage'
import { ConsoleHome } from './pages/console/ConsoleHome'
import { DriversPage } from './pages/console/DriversPage'
import { ServicesPage } from './pages/console/ServicesPage'
import { VehiclesPage } from './pages/console/VehiclesPage'
import { DriverHome } from './pages/driver/DriverHome'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Console (admin) */}
          <Route
            element={
              <ProtectedRoute allow={['admin']}>
                <ConsoleLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<ConsoleHome />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/drivers" element={<DriversPage />} />
            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/services" element={<ServicesPage />} />
          </Route>

          {/* Driver app */}
          <Route
            path="/driver"
            element={
              <ProtectedRoute allow={['driver', 'admin']}>
                <DriverHome />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
