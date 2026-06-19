/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, HelpCircle } from 'lucide-react';
import { RelayStates, SensorReadings } from '../types';

interface VoiceControllerProps {
  relayStates: RelayStates;
  toggleRelay: (relayId: keyof RelayStates, value: boolean) => void;
  sensorReadings: SensorReadings;
  addLog: (message: string, type: 'info' | 'success' | 'warn' | 'error') => void;
  darkMode?: boolean;
}

// Extend global window type for Web Speech API
interface IWindow extends Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}

declare const window: IWindow;

export default function VoiceController({
  relayStates,
  toggleRelay,
  sensorReadings,
  addLog,
  darkMode = true
}: VoiceControllerProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastResponse, setLastResponse] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'id-ID'; // Set language to Indonesian as requested

    rec.onstart = () => {
      setIsListening(true);
      setTranscript('Mendengarkan...');
      setLastResponse('');
    };

    rec.onresult = (event: any) => {
      const resultText = event.results[0][0].transcript.toLowerCase().trim();
      setTranscript(resultText);
      addLog(`Perintah suara diterima: "${resultText}"`, 'info');
      processCommand(resultText);
    };

    rec.onerror = (event: any) => {
      console.error('Speech recognition error', event);
      if (event.error === 'not-allowed') {
        addLog('Akses mikrofon ditolak! Izinkan mikrofon di browser Anda.', 'error');
      } else {
        addLog(`Kesalahan perintah suara: ${event.error}`, 'error');
      }
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
  }, [relayStates, sensorReadings]);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Stop any current speech
    
    // Create new utterance
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID'; // Indonesian speech synthesis
    
    // Attempt to find Indonesian voice
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find(v => v.lang.includes('id-') || v.lang.includes('ID'));
    if (idVoice) {
      utterance.voice = idVoice;
    }
    
    setLastResponse(text);
    window.speechSynthesis.speak(utterance);
    addLog(`Respon suara: "${text}"`, 'success');
  };

  const processCommand = (command: string) => {
    // Reading physical sensor data
    if (
      command.includes('baca suhu') || 
      command.includes('cek suhu') || 
      command.includes('berapa suhu') || 
      command.includes('temperatur')
    ) {
      const response = `Suhu ruangan saat ini adalah ${sensorReadings.suhu.toFixed(1)} derajat Celsius.`;
      speak(response);
      return;
    }

    if (
      command.includes('baca kelembaban') || 
      command.includes('baca kelembapan') || 
      command.includes('cek kelembaban') || 
      command.includes('cek kelembapan') || 
      command.includes('berapa kelembaban') || 
      command.includes('berapa kelembapan')
    ) {
      const response = `Kelembapan saat ini adalah ${sensorReadings.kelembaban.toFixed(0)} persen.`;
      speak(response);
      return;
    }

    if (command.includes('baca semua sensor') || command.includes('cek semua sensor') || command.includes('cek dht')) {
      const response = `Suhu saat ini ${sensorReadings.suhu.toFixed(1)} derajat Celsius, dan kelembapan ${sensorReadings.kelembaban.toFixed(0)} persen.`;
      speak(response);
      return;
    }

    // RELAY 1 Commands
    if (
      command.includes('nyalakan relay 1') || 
      command.includes('hidupkan relay 1') || 
      command.includes('aktifkan relay 1') ||
      command.includes('relay 1 on') ||
      command.includes('nyalakan relay satu') ||
      command.includes('hidupkan relay satu')
    ) {
      toggleRelay('relay1', true);
      speak('Relay satu dinyalakan.');
      return;
    }
    if (
      command.includes('matikan relay 1') || 
      command.includes('padamkan relay 1') || 
      command.includes('nonaktifkan relay 1') ||
      command.includes('relay 1 off') ||
      command.includes('matikan relay satu')
    ) {
      toggleRelay('relay1', false);
      speak('Relay satu dimatikan.');
      return;
    }

    // RELAY 2 Commands
    if (
      command.includes('nyalakan relay 2') || 
      command.includes('hidupkan relay 2') || 
      command.includes('aktifkan relay 2') ||
      command.includes('relay 2 on') ||
      command.includes('nyalakan relay dua') ||
      command.includes('hidupkan relay dua')
    ) {
      toggleRelay('relay2', true);
      speak('Relay dua dinyalakan.');
      return;
    }
    if (
      command.includes('matikan relay 2') || 
      command.includes('padamkan relay 2') || 
      command.includes('nonaktifkan relay 2') ||
      command.includes('relay 2 off') ||
      command.includes('matikan relay dua')
    ) {
      toggleRelay('relay2', false);
      speak('Relay dua dimatikan.');
      return;
    }

    // RELAY 3 Commands
    if (
      command.includes('nyalakan relay 3') || 
      command.includes('hidupkan relay 3') || 
      command.includes('aktifkan relay 3') ||
      command.includes('relay 3 on') ||
      command.includes('nyalakan relay tiga') ||
      command.includes('hidupkan relay tiga')
    ) {
      toggleRelay('relay3', true);
      speak('Relay tiga dinyalakan.');
      return;
    }
    if (
      command.includes('matikan relay 3') || 
      command.includes('padamkan relay 3') || 
      command.includes('nonaktifkan relay 3') ||
      command.includes('relay 3 off') ||
      command.includes('matikan relay tiga')
    ) {
      toggleRelay('relay3', false);
      speak('Relay tiga dimatikan.');
      return;
    }

    // RELAY 4 Commands
    if (
      command.includes('nyalakan relay 4') || 
      command.includes('hidupkan relay 4') || 
      command.includes('aktifkan relay 4') ||
      command.includes('relay 4 on') ||
      command.includes('nyalakan relay empat') ||
      command.includes('hidupkan relay empat')
    ) {
      toggleRelay('relay4', true);
      speak('Relay empat dinyalakan.');
      return;
    }
    if (
      command.includes('matikan relay 4') || 
      command.includes('padamkan relay 4') || 
      command.includes('nonaktifkan relay 4') ||
      command.includes('relay 4 off') ||
      command.includes('matikan relay empat')
    ) {
      toggleRelay('relay4', false);
      speak('Relay empat dimatikan.');
      return;
    }

    // ALL RELAYS Commands
    if (
      command.includes('nyalakan semua relay') || 
      command.includes('hidupkan semua relay') || 
      command.includes('nyalakan semua') ||
      command.includes('hidupkan semua')
    ) {
      toggleRelay('relay1', true);
      toggleRelay('relay2', true);
      toggleRelay('relay3', true);
      toggleRelay('relay4', true);
      speak('Semua relay dinyalakan.');
      return;
    }

    if (
      command.includes('matikan semua relay') || 
      command.includes('padamkan semua relay') || 
      command.includes('matikan semua') ||
      command.includes('matikan semua saklar')
    ) {
      toggleRelay('relay1', false);
      toggleRelay('relay2', false);
      toggleRelay('relay3', false);
      toggleRelay('relay4', false);
      speak('Semua relay dimatikan.');
      return;
    }

    // Default response for unrecognized command
    speak('Perintah tidak dimengerti. Silakan coba kembali.');
  };

  const startListening = () => {
    if (!isSupported || !recognitionRef.current) return;
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error(e);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  if (!isSupported) {
    return (
      <div className={`border rounded-2xl p-4 text-center ${
        darkMode ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-zinc-50 border-zinc-200 text-zinc-500'
      }`}>
        <p className="text-sm">
          Fitur perintah suara tidak didukung oleh browser Anda. Gunakan Google Chrome untuk pengalaman penuh.
        </p>
      </div>
    );
  }

  return (
    <div className={`border rounded-2xl p-6 transition-all duration-300 shadow-xl ${
      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-zinc-200 text-zinc-800'
    }`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-500/10 text-blue-500 border border-blue-500/30 rounded-lg">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <h3 className={`font-semibold tracking-wide ${darkMode ? 'text-white' : 'text-zinc-800 font-bold'}`}>
              Asisten Suara Realtime
            </h3>
            <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-zinc-500'}`}>
              Kontrol IoT & tanya DHT bebas genggam
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowHelp(!showHelp)}
          className={`transition-colors ${darkMode ? 'text-slate-400 hover:text-white' : 'text-zinc-400 hover:text-zinc-800'}`}
          title="Tampilkan daftar perintah"
        >
          <HelpCircle className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-col items-center justify-center py-6 text-center">
        {/* Glowing Assistant Visualizer Orb */}
        <button
          onClick={isListening ? stopListening : startListening}
          className={`relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-350 ${
            isListening 
              ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/40 scale-105' 
              : (darkMode 
                  ? 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700' 
                  : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200 border border-zinc-200')
          }`}
          id="speech-button"
        >
          {isListening ? (
            <>
              {/* Pulsing waves */}
              <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-70 animate-ping"></span>
              <Mic className="h-8 w-8 relative z-10" />
            </>
          ) : (
            <Mic className="h-8 w-8" />
          )}
        </button>

        <p className={`mt-4 font-semibold text-sm ${darkMode ? 'text-slate-200' : 'text-zinc-700'}`}>
          {isListening ? 'Silakan berbicara...' : 'Ketuk mikrofon untuk mulai berbicara'}
        </p>

        {transcript && (
          <div className={`mt-3 max-w-sm px-4 py-2 rounded-xl border ${
            darkMode ? 'bg-slate-900 border-slate-700' : 'bg-zinc-50 border-zinc-250'
          }`}>
            <p className={`text-[10px] uppercase tracking-widest font-mono ${darkMode ? 'text-slate-500' : 'text-zinc-400'}`}>Suara Anda</p>
            <p className={`text-sm font-semibold italic ${darkMode ? 'text-white' : 'text-zinc-800'}`}>"{transcript}"</p>
          </div>
        )}

        {lastResponse && (
          <div className={`mt-2.5 max-w-sm px-4 py-2 flex items-center gap-2 rounded-xl border ${
            darkMode ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}>
            <Volume2 className="h-4 w-4 shrink-0 text-blue-500" />
            <p className="text-xs text-left font-medium">{lastResponse}</p>
          </div>
        )}
      </div>

      {showHelp && (
        <div className={`mt-4 border-t pt-4 text-xs space-y-2.5 ${
          darkMode ? 'border-slate-700 text-slate-400' : 'border-zinc-150 text-zinc-600'
        }`}>
          <p className={`font-semibold ${darkMode ? 'text-slate-300' : 'text-zinc-800'}`}>Daftar Perintah yang Didukung (Bahasa Indonesia):</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 list-disc list-inside">
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>baca suhu</code> - Baca nilai suhu DHT</li>
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>baca kelembapan</code> - Baca nilai kelembaban DHT</li>
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>nyalakan relay [1-4]</code> - Mengaktifkan relay</li>
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>matikan relay [1-4]</code> - Mematikan relay</li>
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>nyalakan semua relay</code> - Aktifkan semua relay</li>
            <li><code className={`font-mono px-1 py-0.5 rounded ${darkMode ? 'text-blue-400 bg-slate-900' : 'text-blue-600 bg-zinc-100'}`}>matikan semua relay</code> - Matikan semua relay</li>
          </ul>
        </div>
      )}
    </div>
  );
}
