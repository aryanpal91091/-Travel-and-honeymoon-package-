import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CompareBar from '../components/CompareBar';
import AIAssistantWidget from '../components/AIAssistantWidget';
import MobileBottomNav from '../components/MobileBottomNav';
import SplashScreen from '../components/SplashScreen';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] pb-16 lg:pb-0">
      <SplashScreen />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <CompareBar />
      <Footer />
      <AIAssistantWidget />
      <MobileBottomNav />
    </div>
  );
}
