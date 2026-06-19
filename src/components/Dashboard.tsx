/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Thermometer, 
  Droplets,
  Power, 
  Clock, 
  Edit3, 
  Cpu, 
  Wifi, 
  WifiOff, 
  Terminal, 
  LogOut, 
  Sun, 
  Moon, 
  RefreshCw,
  TrendingUp,
  Volume2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RelayStates, SensorReadings, AppLog } from '../types';
import VoiceController from './VoiceController';
import { database, ref, onValue, set } from '../firebase';

interface DashboardProps {
  user: any;
  isDemo: boolean;
  onLogout: () => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  addLog: (message: string, type: 'info' | 'success' | 'warn' | 'error') => void;
  logs: AppLog[];
  clearLogs: () => void;
}

export default function Dashboard({
  user,
  isDemo,
  onLogout,
  darkMode,
  setDarkMode,
  addLog,
  logs,
  clearLogs
}: DashboardProps) {
  // Hardcoded or fetched sensor states
  const [sensorReadings, setSensorReadings] = useState<SensorReadings>({ suhu: 28.5, kelembaban: 65 });
  const [relayStates, setRelayStates] = useState<RelayStates>({
    relay1: false,
    relay2: false,
    relay3: false,
    relay4: false
  });

  // ESP32 Connection and Telemetry Stats
  const [isEspConnected, setIsEspConnected] = useState(false);
  const [lastPayloadTime, setLastPayloadTime] = useState<Date | null>(null);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);
  const [suhuHistory, setSuhuHistory] = useState<number[]>([28.1, 28.3, 28.2, 28.5, 28.4, 28.5]);
  const [kelebamanHistory, setKelebamanHistory] = useState<number[]>([62, 63, 63, 64, 65, 65]);

  // Relay config labels
  const [relayNames, setRelayNames] = useState<Record<string, string>>({
    relay1: "Lampu Utama",
    relay2: "Kipas Angin",
    relay3: "Pompa Air",
    relay4: "Lampu Taman"
  });
  const [editingRelayId, setEditingRelayId] = useState<string | null>(null);
  const [tempRelayName, setTempRelayName] = useState("");

  // Auto Off Timers
  const [relayTimers, setRelayTimers] = useState<Record<string, number>>({
    relay1: 0,
    relay2: 0,
    relay3: 0,
    relay4: 0
  });
  const [timerInputs, setTimerInputs] = useState<Record<string, string>>({
    relay1: "",
    relay2: "",
    relay3: "",
    relay4: ""
  });

  // Relay sequencer patterns & speed controls
  const [seqMode, setSeqMode] = useState<'off' | 'chaser' | 'alternate' | 'wave' | 'random'>('off');
  const [seqSpeed, setSeqSpeed] = useState<number>(850); // ms interval
  const seqTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentStepRef = useRef<number>(0);

  // Load custom names from LocalStorage
  useEffect(() => {
    const savedNames = localStorage.getItem('iot_relay_names');
    if (savedNames) {
      try {
        setRelayNames(JSON.parse(savedNames));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Sync with Firebase Database
  useEffect(() => {
    if (isDemo || !database) {
      setIsFirebaseConnected(true);
      setIsEspConnected(true);
      setLastPayloadTime(new Date());
      addLog("Berjalan dalam Mode Demo. Data disimulasikan.", "info");
      
      // Simulation Loop
      const interval = setInterval(() => {
        setSensorReadings(prev => {
          const deltaSuhu = (Math.random() - 0.5) * 0.4;
          const deltaKelembaban = (Math.random() - 0.5) * 2;
          const newSuhu = Math.max(16, Math.min(45, prev.suhu + deltaSuhu));
          const newKelembaban = Math.max(30, Math.min(99, prev.kelembaban + deltaKelembaban));
          
          setSuhuHistory(s => [...s.slice(-15), newSuhu]);
          setKelebamanHistory(k => [...k.slice(-15), newKelembaban]);
          return { suhu: newSuhu, kelembaban: newKelembaban };
        });
        setLastPayloadTime(new Date());
      }, 5000);

      return () => clearInterval(interval);
    }

    addLog("Menghubungkan ke Firebase Realtime Database...", "info");
    setIsFirebaseConnected(true);

    const suhuRef = ref(database, "/IoT/Suhu");
    const kelembabanRef = ref(database, "/IoT/Kelembapan");
    const r1Ref = ref(database, "/IoT/Relay1");
    const r2Ref = ref(database, "/IoT/Relay2");
    const r3Ref = ref(database, "/IoT/Relay3");
    const r4Ref = ref(database, "/IoT/Relay4");

    // Listen to values
    const unsubscribeSuhu = onValue(suhuRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== null) {
        const temperature = parseFloat(val);
        setSensorReadings(prev => ({ ...prev, suhu: temperature }));
        setSuhuHistory(s => [...s.slice(-15), temperature]);
        setLastPayloadTime(new Date());
        setIsEspConnected(true);
      }
    }, (error) => {
      addLog(`Error database suhu: ${error.message}`, "error");
    });

    const unsubscribeKeleb = onValue(kelembabanRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== null) {
        const humidity = parseFloat(val);
        setSensorReadings(prev => ({ ...prev, kelembaban: humidity }));
        setKelebamanHistory(k => [...k.slice(-15), humidity]);
        setLastPayloadTime(new Date());
        setIsEspConnected(true);
      }
    }, (error) => {
      addLog(`Error database kelembapan: ${error.message}`, "error");
    });

    // Listen to Relays
    const unsubR1 = onValue(r1Ref, (snap) => {
      if (snap.val() !== null) setRelayStates(prev => ({ ...prev, relay1: !!snap.val() }));
    });
    const unsubR2 = onValue(r2Ref, (snap) => {
      if (snap.val() !== null) setRelayStates(prev => ({ ...prev, relay2: !!snap.val() }));
    });
    const unsubR3 = onValue(r3Ref, (snap) => {
      if (snap.val() !== null) setRelayStates(prev => ({ ...prev, relay3: !!snap.val() }));
    });
    const unsubR4 = onValue(r4Ref, (snap) => {
      if (snap.val() !== null) setRelayStates(prev => ({ ...prev, relay4: !!snap.val() }));
    });

    // Active status checker (if no payload in 15 seconds, ESP32 might be offline/inactive)
    const activeCheckInterval = setInterval(() => {
      if (lastPayloadTime) {
        const now = new Date();
        const diffSeconds = (now.getTime() - lastPayloadTime.getTime()) / 1000;
        if (diffSeconds > 15) {
          setIsEspConnected(false);
        } else {
          setIsEspConnected(true);
        }
      }
    }, 5000);

    return () => {
      unsubscribeSuhu();
      unsubscribeKeleb();
      unsubR1();
      unsubR2();
      unsubR3();
      unsubR4();
      clearInterval(activeCheckInterval);
    };

  }, [isDemo, lastPayloadTime]);

  // Handle Relay Toggle
  const toggleRelay = (relayId: keyof RelayStates, value: boolean) => {
    // Write State change
    setRelayStates(prev => {
      const nextState = { ...prev, [relayId]: value };
      addLog(`${relayNames[relayId]} diubah menjadi ${value ? 'ON 🟢' : 'OFF 🔴'}`, 'success');
      return nextState;
    });

    // Write to Firebase if live
    if (!isDemo && database) {
      const firebasePath = `/IoT/${relayId.charAt(0).toUpperCase()}${relayId.slice(1)}`; // /IoT/Relay1
      set(ref(database, firebasePath), value)
        .catch(err => {
          addLog(`Gagal sinkronisasi relay: ${err.message}`, 'error');
        });
    }

    // Cancel dynamic auto timer if manually turned OFF
    if (!value) {
      setRelayTimers(prev => ({ ...prev, [relayId]: 0 }));
    }
  };

  // Auto-off Countdown effect
  useEffect(() => {
    const timer = setInterval(() => {
      setRelayTimers(prev => {
        const newTimers = { ...prev };
        let changed = false;

        Object.keys(newTimers).forEach((key) => {
          const relayKey = key as keyof RelayStates;
          if (newTimers[relayKey] > 0) {
            newTimers[relayKey] -= 1;
            changed = true;
            if (newTimers[relayKey] === 0 && relayStates[relayKey]) {
              toggleRelay(relayKey, false);
              addLog(`Timer habis! ${relayNames[relayKey]} otomatis dimatikan.`, 'warn');
            }
          }
        });

        return changed ? newTimers : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [relayStates, relayNames]);

  // Sequencer / Pattern Player Loop
  useEffect(() => {
    if (seqMode === 'off') {
      if (seqTimerRef.current) {
        clearInterval(seqTimerRef.current);
        seqTimerRef.current = null;
      }
      return;
    }

    addLog(`Sekuenser diaktifkan: ${seqMode.toUpperCase()} kecepatan: ${seqSpeed}ms`, 'info');
    currentStepRef.current = 0;

    const runStep = () => {
      const step = currentStepRef.current;
      
      if (seqMode === 'chaser') {
        const activeIdx = step % 4;
        toggleRelay('relay1', activeIdx === 0);
        toggleRelay('relay2', activeIdx === 1);
        toggleRelay('relay3', activeIdx === 2);
        toggleRelay('relay4', activeIdx === 3);
      } 
      else if (seqMode === 'alternate') {
        const isOdd = step % 2 === 0;
        toggleRelay('relay1', isOdd);
        toggleRelay('relay3', isOdd);
        toggleRelay('relay2', !isOdd);
        toggleRelay('relay4', !isOdd);
      } 
      else if (seqMode === 'wave') {
        const waveStep = step % 5;
        toggleRelay('relay1', waveStep >= 1);
        toggleRelay('relay2', waveStep >= 2);
        toggleRelay('relay3', waveStep >= 3);
        toggleRelay('relay4', waveStep >= 4);
      } 
      else if (seqMode === 'random') {
        toggleRelay('relay1', Math.random() > 0.5);
        toggleRelay('relay2', Math.random() > 0.5);
        toggleRelay('relay3', Math.random() > 0.5);
        toggleRelay('relay4', Math.random() > 0.5);
      }

      currentStepRef.current = step + 1;
    };

    // Run first step instantly
    runStep();

    seqTimerRef.current = setInterval(runStep, seqSpeed);

    return () => {
      if (seqTimerRef.current) {
        clearInterval(seqTimerRef.current);
        seqTimerRef.current = null;
      }
    };
  }, [seqMode, seqSpeed, isDemo]);

  // Set Auto-off timer
  const handleSetTimer = (relayId: keyof RelayStates) => {
    const minInput = parseInt(timerInputs[relayId]);
    if (isNaN(minInput) || minInput <= 0) {
      addLog("Durasi timer tidak valid. Harus angka positif.", "warn");
      return;
    }
    const totalSeconds = minInput * 60;
    setRelayTimers(prev => ({ ...prev, [relayId]: totalSeconds }));
    setTimerInputs(prev => ({ ...prev, [relayId]: "" }));
    addLog(`Timer dikonfigurasi: ${relayNames[relayId]} akan dimatikan dalam ${minInput} menit.`, "info");
    
    // Ensure the relay is already ON when setting a timer
    if (!relayStates[relayId]) {
      toggleRelay(relayId, true);
    }
  };

  // Convert seconds to readable text
  const formatTimerValue = (seconds: number) => {
    if (seconds <= 0) return "";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Rename relay trigger
  const handleStartRename = (relayKey: string) => {
    setEditingRelayId(relayKey);
    setTempRelayName(relayNames[relayKey]);
  };

  const handleSaveRename = (relayKey: string) => {
    if (tempRelayName.trim()) {
      const updatedNames = { ...relayNames, [relayKey]: tempRelayName.trim() };
      setRelayNames(updatedNames);
      localStorage.setItem('iot_relay_names', JSON.stringify(updatedNames));
      addLog(`Relay diganti nama menjadi: "${tempRelayName.trim()}"`, 'info');
    }
    setEditingRelayId(null);
  };

  // Color scales for DHT values
  const getSuhuColorClass = (t: number) => {
    if (t < 20) return 'text-sky-500';
    if (t < 29) return 'text-emerald-500';
    if (t < 35) return 'text-orange-500';
    return 'text-rose-500';
  };

  const getSuhuBgClass = (t: number) => {
    if (t < 20) return 'bg-sky-500/10 border-sky-500/20';
    if (t < 29) return 'bg-emerald-500/10 border-emerald-500/20';
    if (t < 35) return 'bg-orange-500/10 border-orange-500/20';
    return 'bg-rose-500/10 border-rose-500/20';
  };

  const getHumidityBgClass = (h: number) => {
    if (h < 40) return 'bg-amber-500/10 border-amber-500/20';
    if (h < 75) return 'bg-teal-500/10 border-teal-500/20';
    return 'bg-blue-500/10 border-blue-500/20';
  };

  // Mini Sparkline Generator
  const generateSparkline = (data: number[]) => {
    if (data.length < 2) return "";
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const width = 140;
    const height = 40;
    const points = data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 8) - 4;
      return `${x},${y}`;
    }).join(' ');
    return points;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10 space-y-6">
      
      {/* HEADER HUD */}
      <div className={`border rounded-3xl p-6 transition-all duration-300 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 ${
        darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-zinc-200 text-zinc-800 shadow-md'
      }`}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
              <Cpu className="h-6 w-6" />
            </div>
            {isDemo && (
              <span className={`absolute -top-1 -right-1 flex h-4 w-4 bg-amber-500 rounded-full border-2 animate-pulse ${
                darkMode ? 'border-slate-800' : 'border-white'
              }`} title="Simulation Active"></span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-xl font-bold tracking-tight ${darkMode ? 'text-white' : 'text-zinc-900'}`}>AYAM19 <span className="text-blue-400">IOT HUB</span></h2>
              {isDemo ? (
                <span className={`px-2 py-0.5 font-mono text-[10px] rounded-full font-bold border ${
                  darkMode ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-600 border-amber-200'
                }`}>MODE SIMULASI</span>
              ) : (
                <span className={`px-2 py-0.5 font-mono text-[10px] rounded-full font-bold border ${
                  darkMode ? 'bg-blue-500/15 text-blue-400 border-blue-500/20' : 'bg-blue-50 text-blue-600 border-blue-200'
                }`}>REALTIME SYNC</span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>
              Terkoneksi sebagai <span className={`font-semibold ${darkMode ? 'text-slate-200' : 'text-zinc-850'}`}>{user.email}</span>
            </p>
          </div>
        </div>

        {/* Status Indicators & Control Options */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          
          {/* RTDB Server Status Check */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold ${
            isFirebaseConnected 
              ? (darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
              : (darkMode ? 'bg-slate-900 border-slate-700 text-slate-500' : 'bg-zinc-100 border-zinc-200 text-zinc-400')
          }`}>
            <span className={`h-2 w-2 rounded-full ${isFirebaseConnected ? 'bg-emerald-500 animate-pulse' : (darkMode ? 'bg-slate-600' : 'bg-zinc-350')}`}></span>
            Firebase: {isFirebaseConnected ? 'ONLINE' : 'OFFLINE'}
          </div>

          {/* ESP32 Status Check */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold ${
            isEspConnected 
              ? (darkMode ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-700')
              : (darkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-700')
          }`}>
            {isEspConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            Chip: {isEspConnected ? 'TERKONEKSI' : 'TRANSMISI TERHAMBAT'}
          </div>

          {/* Theme custom toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-xl transition-all border shrink-0 ${
              darkMode 
                ? 'bg-slate-900 hover:bg-slate-850 border-slate-700 text-amber-400 hover:text-amber-300' 
                : 'bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-amber-600 hover:text-amber-500'
            }`}
            title={darkMode ? "Ubah ke Mode Terang (Light Mode)" : "Ubah ke Mode Gelap (Dark Mode)"}
            id="theme-toggler"
          >
            {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          {/* Log Out */}
          <button
            onClick={onLogout}
            className={`p-2 border rounded-xl transition-all ${
              darkMode
                ? 'bg-slate-900 hover:bg-slate-750 border-slate-700 hover:border-slate-600 text-slate-400 hover:text-red-400'
                : 'bg-zinc-100 hover:bg-zinc-200 border-zinc-200 text-zinc-500 hover:text-red-500'
            }`}
            title="Keluar"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* SENSOR MONITORING & TELEMETRY SECTION */}
      <h3 className="text-xs font-bold tracking-widest uppercase text-slate-400 font-mono mt-8 mb-2">Telemetri Sensor DHT</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* TEMPERATURE CARD */}
        <div className={`p-6 rounded-2xl border shadow-xl transition-all duration-300 ${
          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-zinc-200 shadow-md'
        }`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className={`p-2 rounded-xl bg-red-500/10 border border-red-500/25 ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
                <Thermometer className="h-5 w-5" />
              </span>
              <div>
                <h4 className={`font-semibold ${darkMode ? 'text-slate-200' : 'text-zinc-850'}`}>Suhu Ruangan</h4>
                <p className={`text-[10px] font-mono ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>SENSOR CORES DHT11</p>
              </div>
            </div>
            
            <div className="flex flex-col items-end">
              <svg className={`w-24 h-10 ${darkMode ? 'text-red-400/60' : 'text-red-600/60'}`} viewBox="0 0 140 40">
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  points={generateSparkline(suhuHistory)}
                />
              </svg>
              <div className={`flex items-center gap-1 mt-1 text-[10px] font-mono ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>
                <TrendingUp className="h-3 w-3" />
                <span>Terakhir: {sensorReadings.suhu.toFixed(1)}°C</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-end gap-2">
            <span className={`text-6xl font-black leading-none ${darkMode ? 'text-white' : 'text-zinc-900'}`}>
              {sensorReadings.suhu.toFixed(1)}
            </span>
            <span className={`text-3xl font-medium leading-none mb-1 ${darkMode ? 'text-slate-450' : 'text-zinc-400'}`}>°C</span>
          </div>

          <div className={`mt-6 flex gap-4 text-xs font-mono border-t pt-4 ${
            darkMode ? 'text-slate-400 border-slate-700' : 'text-zinc-500 border-zinc-150'
          }`}>
            <div>
              <span className={darkMode ? 'text-slate-500' : 'text-zinc-400'}>MIN:</span> {Math.min(...suhuHistory).toFixed(1)}°C
            </div>
            <div>
              <span className={darkMode ? 'text-slate-500' : 'text-zinc-400'}>MAX:</span> {Math.max(...suhuHistory).toFixed(1)}°C
            </div>
          </div>
        </div>

        {/* HUMIDITY CARD */}
        <div className={`p-6 rounded-2xl border shadow-xl transition-all duration-300 ${
          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-zinc-200 shadow-md'
        }`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className={`p-2 rounded-xl bg-blue-500/10 border border-blue-500/25 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                <Droplets className="h-5 w-5" />
              </span>
              <div>
                <h4 className={`font-semibold ${darkMode ? 'text-slate-200' : 'text-zinc-850'}`}>Kelembaban Nisbi</h4>
                <p className={`text-[10px] font-mono ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>SENSOR CORES DHT11</p>
              </div>
            </div>
            
            <div className="flex flex-col items-end">
              <svg className={`w-24 h-10 ${darkMode ? 'text-blue-400/60' : 'text-blue-600/60'}`} viewBox="0 0 140 40">
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  points={generateSparkline(kelebamanHistory)}
                />
              </svg>
              <div className={`flex items-center gap-1 mt-1 text-[10px] font-mono ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>
                <TrendingUp className="h-3 w-3" />
                <span>Terakhir: {sensorReadings.kelembaban.toFixed(0)}%</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-end gap-2">
            <span className={`text-6xl font-black leading-none ${darkMode ? 'text-white' : 'text-zinc-900'}`}>
              {sensorReadings.kelembaban.toFixed(0)}
            </span>
            <span className={`text-3xl font-medium leading-none mb-1 ${darkMode ? 'text-slate-450' : 'text-zinc-400'}`}>% RH</span>
          </div>

          <div className={`mt-6 flex gap-4 text-xs font-mono border-t pt-4 ${
            darkMode ? 'text-slate-400 border-slate-700' : 'text-zinc-500 border-zinc-150'
          }`}>
            <div>
              <span className={darkMode ? 'text-slate-500' : 'text-zinc-400'}>MIN:</span> {Math.min(...kelebamanHistory).toFixed(0)}%
            </div>
            <div>
              <span className={darkMode ? 'text-slate-500' : 'text-zinc-400'}>MAX:</span> {Math.max(...kelebamanHistory).toFixed(0)}%
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLLERS GRID */}
      <h3 className={`text-xs font-bold tracking-widest uppercase font-mono mt-10 mb-2 ${
        darkMode ? 'text-slate-400' : 'text-zinc-500'
      }`}>Kendali Node Relay (Active Low)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {(['relay1', 'relay2', 'relay3', 'relay4'] as (keyof RelayStates)[]).map((relayId) => {
          const isActive = relayStates[relayId];
          const timerValue = relayTimers[relayId];
          
          return (
            <div 
              key={relayId}
              className={`p-5 rounded-2xl border transition-all duration-350 ${
                isActive 
                  ? (darkMode 
                      ? 'bg-slate-800 border-blue-500/60 shadow-lg shadow-blue-500/5 text-white' 
                      : 'bg-blue-50/50 border-blue-400/40 shadow-md text-blue-900')
                  : (darkMode 
                      ? 'bg-slate-800/60 border-slate-700 text-slate-350' 
                      : 'bg-white border-zinc-200 text-zinc-805 shadow-sm hover:shadow')
              }`}
            >
              {/* Relay Name Header Controls */}
              <div className="flex items-center justify-between gap-1 mb-4">
                {editingRelayId === relayId ? (
                  <div className="flex items-center gap-1 w-full">
                    <input
                      type="text"
                      value={tempRelayName}
                      onChange={(e) => setTempRelayName(e.target.value)}
                      className={`text-sm font-semibold w-full px-2 py-1 outline-none rounded-md border ${
                        darkMode 
                          ? 'bg-slate-900 border-slate-700 text-white' 
                          : 'bg-zinc-50 border-zinc-300 text-zinc-900'
                      }`}
                      maxLength={18}
                      autoFocus
                    />
                    <button 
                      onClick={() => handleSaveRename(relayId)}
                      className="p-1 text-blue-400 hover:bg-slate-700 rounded"
                    >
                      ✓
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <span className={`font-semibold text-sm truncate ${
                      darkMode ? 'text-slate-200' : 'text-zinc-850 font-bold'
                    }`}>
                      {relayNames[relayId]}
                    </span>
                    <button
                      onClick={() => handleStartRename(relayId)}
                      className={`p-1 transition-colors ${
                        darkMode ? 'text-slate-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                      title="Ganti nama alat"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                  </div>
                )}
 
                {/* Bulbs Status Indicator */}
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isActive 
                    ? 'bg-blue-400 ring-4 ring-blue-500/20 animate-pulse' 
                    : (darkMode ? 'bg-slate-600' : 'bg-zinc-300')
                }`}></div>
              </div>
 
              {/* Physical Relay ID Label */}
              <p className={`text-[10px] font-mono mb-6 uppercase ${
                darkMode ? 'text-slate-400' : 'text-zinc-500'
              }`}>
                PORT PIN {relayId === 'relay1' ? 'GPI-O 5' : relayId === 'relay2' ? 'GPI-O 18' : relayId === 'relay3' ? 'GPI-O 19' : 'GPI-O 23'}
              </p>
 
              {/* Toggle switch Button triggers */}
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => toggleRelay(relayId, !isActive)}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs tracking-wide transition-all ${
                    isActive
                      ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/10'
                      : (darkMode 
                          ? 'bg-slate-900 hover:bg-slate-750 text-slate-300 border border-slate-750' 
                          : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-250')
                  }`}
                  id={`btn-${relayId}`}
                >
                  <Power className="h-4 w-4" />
                  <span>{isActive ? 'AKTIF' : 'NONAKTIF'}</span>
                </button>
                
                {/* Auto Timer Countdown HUD */}
                {timerValue > 0 && (
                  <div className={`flex items-center gap-1 text-[10px] font-mono px-2 py-1 object-center rounded-lg border ${
                    darkMode 
                      ? 'text-slate-300 bg-slate-905/40 border-slate-700' 
                      : 'text-zinc-700 bg-zinc-100 border-zinc-250'
                  }`}>
                    <Clock className="h-3 w-3 text-orange-450 animate-spin" />
                    <span>{formatTimerValue(timerValue)}</span>
                  </div>
                )}
              </div>
 
              {/* Delay Timer Inputs */}
              <div className={`mt-4 pt-4 border-t flex items-center gap-1.5 ${
                darkMode ? 'border-slate-700/65' : 'border-zinc-150'
              }`}>
                <div className="relative w-full">
                  <input
                    type="number"
                    value={timerInputs[relayId]}
                    onChange={(e) => setTimerInputs(prev => ({ ...prev, [relayId]: e.target.value }))}
                    placeholder="Menit auto-off"
                    className={`w-full text-[11px] pl-2 pr-1 py-1.5 rounded-lg outline-none border transition-all ${
                      darkMode 
                        ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder-slate-500 focus:border-blue-500' 
                        : 'bg-zinc-50 border-zinc-200 text-zinc-850 placeholder-zinc-400 focus:border-blue-400 focus:bg-white'
                    }`}
                    min="1"
                  />
                </div>
                <button
                  onClick={() => handleSetTimer(relayId)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors shrink-0 ${
                    darkMode 
                      ? 'bg-slate-700 hover:bg-slate-600 text-white' 
                      : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-800'
                  }`}
                >
                  SET
                </button>
              </div>
 
            </div>
          );
        })}
      </div>

      {/* RELAY PRESET SEQUENCER CARD */}
      <div className={`p-6 border rounded-3xl transition-all duration-300 shadow-xl ${
        darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-zinc-200 text-zinc-800 shadow-md'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 text-white rounded-xl shadow-md">
              <RefreshCw className={`h-5 w-5 ${seqMode !== 'off' ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h3 className="font-bold tracking-wide text-sm md:text-base">Modul Sekuenser & Variasi Relay</h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>
                Jalankan variasi ritmis otomatis dengan pengaturan kecepatan transisi realtime
              </p>
            </div>
          </div>

          {/* Running status badge */}
          {seqMode !== 'off' && (
            <span className="self-start lg:self-center px-3 py-1 bg-blue-500/10 text-blue-400 font-mono text-[11px] rounded-full border border-blue-500/20 font-bold animate-pulse">
              SEKUENSER AKTIF: {seqMode.toUpperCase()} ({seqSpeed}ms)
            </span>
          )}
        </div>

        <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 pt-6 border-t ${
          darkMode ? 'border-slate-700/60' : 'border-zinc-150'
        }`}>
          
          {/* Preset Buttons Grid */}
          <div>
            <h4 className={`text-xs font-bold tracking-wider uppercase font-mono mb-3 ${
              darkMode ? 'text-slate-400' : 'text-zinc-500'
            }`}>PILIH PRESET VARIASI PERMAINAN:</h4>
            
            <div className="flex flex-wrap gap-2.5">
              {[
                { mode: 'off', label: 'OFF / MANUAL', desc: 'Kontrol penuh manual' },
                { mode: 'chaser', label: 'CHASER (RUNNING)', desc: 'Menyala satu per satu' },
                { mode: 'alternate', label: 'FLIP-FLOP', desc: 'Gantian ganjil & genap' },
                { mode: 'wave', label: 'GELOMBANG WAVE', desc: 'Akumulatif bertingkat' },
                { mode: 'random', label: 'ACAK (RANDOM)', desc: 'Berkedip secara acak' }
              ].map((item) => {
                const isSelected = seqMode === item.mode;
                return (
                  <button
                    key={item.mode}
                    onClick={() => {
                      setSeqMode(item.mode as any);
                      if (item.mode === 'off') {
                        addLog("Sekuenser dinonaktifkan. Kembali ke mode manual.", "info");
                      }
                    }}
                    className={`flex flex-col text-left px-4 py-2.5 rounded-xl border transition-all duration-300 w-[180px] ${
                      isSelected 
                        ? 'bg-blue-600 border-blue-500 text-white shadow-lg' 
                        : (darkMode 
                            ? 'bg-slate-900 border-slate-705 text-slate-300 hover:bg-slate-850 hover:text-white' 
                            : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900')
                    }`}
                  >
                    <span className="font-bold text-xs">{item.label}</span>
                    <span className={`text-[9px] mt-0.5 ${
                      isSelected ? 'text-blue-100/90' : 'text-slate-500'
                    }`}>{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Speed & Delay Controllers */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold tracking-wider uppercase font-mono ${
                  darkMode ? 'text-slate-400' : 'text-zinc-500'
                }`}>ATUR KECEPATAN INTERVAL:</span>
                <span className="text-xs font-mono font-bold text-blue-400">
                  {seqSpeed} ms ({(1000 / seqSpeed).toFixed(1)} Hz)
                </span>
              </div>

              {/* Slider Controller */}
              <input
                type="range"
                min="150"
                max="2000"
                step="50"
                value={seqSpeed}
                onChange={(e) => setSeqSpeed(Number(e.target.value))}
                className="w-full h-2 bg-slate-900 dark:bg-slate-900 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
              />
              
              <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-slate-500">
                <span>150ms (Cepat)</span>
                <span>2000ms (Lambat)</span>
              </div>
            </div>

            {/* Direct Preset Speed buttons */}
            <div className={`mt-4 pt-4 border-t ${
              darkMode ? 'border-slate-700/60' : 'border-zinc-150'
            }`}>
              <span className={`text-[10px] font-bold tracking-wider uppercase font-mono block mb-2 ${
                darkMode ? 'text-slate-500' : 'text-zinc-500'
              }`}>PILIHAN PINTAS KECEPATAN:</span>
              
              <div className="flex items-center gap-2">
                {[
                  { label: "Cepat (250ms)", speed: 250 },
                  { label: "Sedang (750ms)", speed: 750 },
                  { label: "Lambat (1500ms)", speed: 1500 }
                ].map((preset) => {
                  const isActiveSpeed = seqSpeed === preset.speed;
                  return (
                    <button
                      key={preset.speed}
                      onClick={() => {
                        setSeqSpeed(preset.speed);
                        addLog(`Kecepatan sekuenser diubah ke ${preset.speed}ms via jalan pintas`, 'info');
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold font-mono transition-all duration-300 ${
                        isActiveSpeed 
                          ? 'bg-blue-500/15 border-blue-500/40 text-blue-400 font-bold font-mono' 
                          : (darkMode 
                              ? 'bg-slate-900 hover:bg-slate-850 border-slate-750 text-slate-400' 
                              : 'bg-zinc-100 hover:bg-zinc-200 border-zinc-220 text-zinc-650')
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* COMPACT VOICE CONTROL HUD & DEBUG LOG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10">
        
        {/* VOICE PANEL */}
        <div className="lg:col-span-2">
          <VoiceController 
            relayStates={relayStates}
            toggleRelay={toggleRelay}
            sensorReadings={sensorReadings}
            addLog={addLog}
            darkMode={darkMode}
          />
        </div>

        {/* LOG CONSOLE */}
        <div className={`border rounded-2xl p-6 flex flex-col shadow-xl max-h-[360px] transition-all duration-300 ${
          darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-zinc-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Terminal className={`h-4.5 w-4.5 ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`} />
              <h3 className={`font-semibold text-sm tracking-wide ${darkMode ? 'text-slate-200' : 'text-zinc-800 font-bold'}`}>Konsol Transmisi</h3>
            </div>
            <button
              onClick={clearLogs}
              className={`text-[10px] font-mono hover:text-red-500 font-bold uppercase ${darkMode ? 'text-slate-400' : 'text-zinc-400'}`}
            >
              Clear
            </button>
          </div>

          <div className={`flex-1 overflow-y-auto font-mono text-[11px] space-y-2 pr-1 custom-scrollbar min-h-[160px] ${
            darkMode ? 'text-slate-300' : 'text-zinc-700'
          }`}>
            {logs.length === 0 ? (
              <p className={`${darkMode ? 'text-slate-500' : 'text-zinc-400'} italic text-center py-8`}>Belum ada log transmisi data...</p>
            ) : (
              logs.map((log) => {
                const colors = {
                  info: darkMode ? 'text-slate-400' : 'text-zinc-500',
                  success: darkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-650 font-bold',
                  warn: darkMode ? 'text-amber-400 font-semibold' : 'text-amber-600 font-bold',
                  error: 'text-red-500 font-bold'
                };
                return (
                  <div key={log.id} className={`flex gap-2 border-b pb-1 ${darkMode ? 'border-slate-700/30' : 'border-zinc-100'}`}>
                    <span className={`shrink-0 select-none ${darkMode ? 'text-slate-500' : 'text-zinc-400'}`}>
                      {log.timestamp}
                    </span>
                    <span className={colors[log.type]}>{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
          
          <div className={`mt-3 text-[10px] flex items-center gap-1.5 pt-3 border-t ${
            darkMode ? 'text-slate-550 border-slate-700' : 'text-zinc-400 border-zinc-150'
          }`}>
            <RefreshCw className="h-3 w-3 animate-spin text-blue-500" />
            <span>Transmisi Realtime: Amplitudo socket terkoneksi.</span>
          </div>
        </div>

      </div>

    </div>
  );
}
