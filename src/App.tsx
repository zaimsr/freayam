/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AppLog } from './types';
import LoginForm from './components/LoginForm';
import Dashboard from './components/Dashboard';
import { auth, onAuthStateChanged, signOut } from './firebase';
import { Cpu, HelpCircle, BookOpen } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true); // Default to a clean high-contrast dark theme
  const [logs, setLogs] = useState<AppLog[]>([]);

  // Log generator helper
  const addLog = (message: string, type: 'info' | 'success' | 'warn' | 'error') => {
    const timestamp = new Date().toLocaleTimeString('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
    setLogs(prev => [
      {
        id: Math.random().toString(36).substr(2, 9),
        timestamp,
        message,
        type
      },
      ...prev.slice(0, 49) // Hold up to 50 logs
    ]);
  };

  const clearLogs = () => {
    setLogs([]);
    addLog("Konsol log dibersihkan.", "info");
  };

  // Synchronize Dark Mode Class with html element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Auth Status Watcher
  useEffect(() => {
    if (!auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        setIsDemo(false);
        addLog(`Sessi aktif terdeteksi untuk: ${firebaseUser.email}`, 'info');
      } else {
        // If not logged in and not in demo mode, clear user
        if (!isDemo) {
          setUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isDemo]);

  const handleLoginSuccess = (loggedInUser: any, demoMode: boolean) => {
    setIsDemo(demoMode);
    setUser(loggedInUser);
    addLog(`Selamat datang, ${loggedInUser.displayName || loggedInUser.email}!`, 'success');
  };

  const handleLogout = async () => {
    try {
      if (auth && !isDemo) {
        await signOut(auth);
      }
      setUser(null);
      setIsDemo(false);
      addLog("Berhasil logout dari sistem.", "info");
    } catch (e: any) {
      addLog(`Kesalahan saat logout: ${e.message}`, "error");
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center font-sans p-4 transition-all duration-300 ${
        darkMode ? 'bg-slate-900 text-white' : 'bg-zinc-50 text-zinc-800'
      }`}>
        <div className="relative flex items-center justify-center">
          <Cpu className="h-10 w-10 text-blue-500 animate-pulse" />
          <span className="absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-20 animate-ping"></span>
        </div>
        <p className={`mt-4 font-mono text-xs tracking-widest uppercase animate-pulse ${
          darkMode ? 'text-slate-400' : 'text-zinc-600'
        }`}>
          Menginisialisasi Node Kendali IoT...
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans transition-all duration-300 ${
      darkMode ? 'bg-slate-900 text-slate-100' : 'bg-zinc-50 text-zinc-900'
    }`}>
      
      {/* GLOBAL NAVBAR HUD */}
      <header className={`border-b sticky top-0 z-50 backdrop-blur-md transition-all duration-300 ${
        darkMode ? 'border-slate-800 bg-slate-900/80' : 'border-zinc-200 bg-white/95 shadow-sm'
      }`}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg">
              <span className="font-bold text-sm text-white">19</span>
            </div>
            <div>
              <h1 className={`font-bold text-sm leading-none ${darkMode ? 'text-white' : 'text-zinc-900'}`}>AYAM19ZYM</h1>
              <span className="text-[9px] font-mono tracking-widest text-blue-500 uppercase font-bold">Smart IoT Hub</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-ping"></span>
              <span className={darkMode ? 'text-slate-300' : 'text-zinc-700'}>Sistem Aktif</span>
            </div>
          </div>
        </div>
      </header>

      {/* COMPONENT BODY COORDINATION */}
      <main className="pb-16">
        {user ? (
          <Dashboard 
            user={user}
            isDemo={isDemo}
            onLogout={handleLogout}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            addLog={addLog}
            logs={logs}
            clearLogs={clearLogs}
          />
        ) : (
          <LoginForm 
            onLoginSuccess={handleLoginSuccess}
            addLog={addLog}
          />
        )}
      </main>

      {/* FOOTER METRICS INFO */}
      <footer className={`border-t py-6 text-center text-[10px] font-mono transition-colors duration-300 ${
        darkMode ? 'border-slate-850 text-slate-500' : 'border-zinc-200 text-zinc-500 bg-white'
      }`}>
        <p>© 2026 AYAM19ZYM IoT Controller — Universitas Komputer Indonesia</p>
        <p className={darkMode ? 'mt-1 text-slate-600' : 'mt-1 text-zinc-400'}>Kompatibel penuh dengan firmware ESP32/ESP8266 & RTDB Web Client SDK</p>
      </footer>

    </div>
  );
}
