import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Requests from './pages/Requests.jsx';
import NewRequest from './pages/NewRequest.jsx';
import RequestDetail from './pages/RequestDetail.jsx';
import FindDonors from './pages/FindDonors.jsx';
import Donors from './pages/Donors.jsx';
import { Skeleton } from './components/ui.jsx';
import { Login, Register } from './pages/Auth.jsx';
import { useApp } from './lib/store.jsx';
import { Droplet } from 'lucide-react';

const MapPage = lazy(() => import('./pages/MapPage.jsx'));

function Page({ children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.3, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <motion.div animate={{ scale: [1, 1.2, 1, 1.12, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="grid h-14 w-14 place-items-center rounded-2xl bg-blood"><Droplet fill="white" className="text-white" /></motion.div>
    </div>
  );
}

export default function App() {
  const loc = useLocation();
  const { user, authLoading } = useApp();
  if (authLoading) return <Splash />;
  if (!user) {
    return (
      <AnimatePresence mode="wait">
        <Routes location={loc} key={loc.pathname}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AnimatePresence>
    );
  }
  return (
    <Layout>
      <AnimatePresence mode="wait">
        <Routes location={loc} key={loc.pathname}>
          <Route path="/" element={<Page><Dashboard /></Page>} />
          <Route path="/requests" element={<Page><Requests /></Page>} />
          <Route path="/requests/new" element={<Page><NewRequest /></Page>} />
          <Route path="/requests/:id" element={<Page><RequestDetail /></Page>} />
          <Route path="/search" element={<Page><FindDonors /></Page>} />
          <Route path="/donors" element={<Page><Donors /></Page>} />
          <Route path="/map" element={<Page><Suspense fallback={<Skeleton className="h-[520px]" />}><MapPage /></Suspense></Page>} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Page><div className="py-20 text-center text-mute">Page not found</div></Page>} />
        </Routes>
      </AnimatePresence>
    </Layout>
  );
}
