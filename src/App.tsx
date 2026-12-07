import { useState } from 'react'

import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Board from './components/Board'
import GoalsCalendar from './components/GoalsCalendar'
import FocusTimer from './components/FocusTimer'
import Analytics from './components/Analytics'
import { userRepository } from './services/repositories'
import { useAuth } from './context/AuthContext'

import CustomCursor from './components/CustomCursor';

const App = () => {
  const { user } = useAuth();
  const [localUsername] = useState(() => userRepository.getUsername());
  const username = user?.username ?? localUsername;
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("Board");

  return (
    // Fixed: h-screen and overflow-hidden prevent the whole page from scrolling
    <div className="flex w-screen h-screen bg-[#0a0a0a] font-sans overflow-hidden">
      <CustomCursor />

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0">
        <Header username={username} onMenuClick={() => setIsSidebarOpen(true)} />

        {/* Board Container: flex-1 makes it take up all remaining height */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          {activeTab === "Board" && <Board />}
          {activeTab === "Analytics" && <Analytics />}
          {activeTab === "Goals" && <GoalsCalendar />}
          {activeTab === "Timer" && <FocusTimer />}
        </main>
      </div>

    </div>
  );
};

export default App