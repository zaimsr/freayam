/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Lock, LogIn, Sparkles, Shield, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { 
  auth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup, 
  GoogleAuthProvider 
} from '../firebase';

interface LoginFormProps {
  onLoginSuccess: (user: any, isDemo: boolean) => void;
  addLog: (message: string, type: 'info' | 'success' | 'warn' | 'error') => void;
}

export default function LoginForm({ onLoginSuccess, addLog }: LoginFormProps) {
  const [email, setEmail] = useState('m.f.caniago2@gmail.com');
  const [password, setPassword] = useState('kosongkosong');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setError("Firebase Auth belum diinisialisasi secara penuh.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        addLog(`Pendaftaran berhasil: ${userCredential.user.email}`, 'success');
        onLoginSuccess(userCredential.user, false);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        addLog(`Login berhasil: ${userCredential.user.email}`, 'success');
        onLoginSuccess(userCredential.user, false);
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = "Terjadi kesalahan saat masuk.";
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        errMsg = "Email atau password salah.";
      } else if (err.code === "auth/email-already-in-use") {
        errMsg = "Email sudah digunakan oleh akun lain.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password harus minimal 6 karakter.";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Format email tidak valid.";
      } else {
        errMsg = `${err.message} (${err.code})`;
      }
      setError(errMsg);
      addLog(`Gagal login via Firebase: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (!auth) {
      setError("Firebase Auth tidak tersedia.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      addLog(`Login Google sukses: ${userCredential.user.displayName || userCredential.user.email}`, 'success');
      onLoginSuccess(userCredential.user, false);
    } catch (err: any) {
      console.error(err);
      // Let's explain iframe limit to the user in Indonesian
      let errMsg = "Gagal login Google. Ini wajar terjadi di lingkungan Sandbox/iFrame.";
      if (err.code === "auth/popup-blocked") {
        errMsg = "Popup login Google diblokir oleh browser. Harap izinkan popup.";
      } else if (err.code === "auth/cancelled-popup-request") {
        errMsg = "Proses login Google dibatalkan.";
      } else {
        errMsg = `Google Sign-In Error: ${err.message}`;
      }
      setError(errMsg);
      addLog(`Gagal login Google: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startDemoMode = () => {
    const mockUser = {
      uid: "demo-user-123",
      email: "demo@ayam19zym.io",
      displayName: "Demo Sandbox User",
      photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=80"
    };
    addLog("Masuk dalam Mode Demo (Bypass Simulasi Offline)", "warn");
    onLoginSuccess(mockUser, true);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-slate-800 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl"
        id="login-card"
      >
        <div className="relative p-8 bg-slate-900 text-slate-100 overflow-hidden">
          {/* Ambient light effects */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="relative flex flex-col items-center text-center">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 border border-slate-700 rounded-full mb-4">
              <span className="flex h-2 w-2 rounded-full bg-blue-400"></span>
              <span className="text-[10px] font-mono tracking-wider uppercase text-blue-400">Sistem IoT Realtime</span>
            </div>
            
            <h1 className="text-2xl font-bold tracking-tight text-white mb-2">
              AYAM19 <span className="text-blue-400 font-black">IOT HUB</span>
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Kelola 4 Relay secara realtime dan pantau sensor suhu & kelembaban DHT11 melalui Firebase.
            </p>
          </div>
        </div>

        <div className="p-8 bg-slate-800">
          {error && (
            <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-2.5 text-xs text-amber-400">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <p className="font-semibold mb-0.5">Pemberitahuan</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 pointer-events-none">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-blue-500 rounded-xl outline-none text-sm text-slate-100 placeholder-slate-500 transition-all"
                  placeholder="name@domain.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Katasandi
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 pointer-events-none">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-blue-500 rounded-xl outline-none text-sm text-slate-100 placeholder-•••••••• transition-all"
                  placeholder="Konfigurasi katasandi"
                  required
                />
              </div>
              <p className="mt-1.5 text-[10px] text-slate-400 leading-relaxed">
                💡 Kredensial pengembang terpasang otomatis: <strong className="text-blue-400 font-mono">m.f.caniago2@gmail.com / kosongkosong</strong>
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-600/25 transition-all disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Memproses...' : isSignUp ? 'Daftarkan Akun Baru' : 'Masuk ke Dasbor'}
            </button>
          </form>

          <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-x-0 h-px bg-slate-700"></div>
            <span className="relative px-3 bg-slate-800 text-[10px] uppercase font-mono tracking-wider text-slate-400">
              Atau Gunakan Kontak Lain
            </span>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full py-2.5 bg-slate-900 border border-slate-700 hover:bg-slate-700/50 text-slate-200 rounded-xl text-sm font-medium flex items-center justify-center gap-2.5 transition-all"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" strokeWidth="0" />
              </svg>
              Masuk dengan Google
            </button>

            <button
              onClick={startDemoMode}
              className="w-full py-2.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/25 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Bypass Demo Mode (Offline-Simulator)
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-900 border-t border-slate-700 text-center flex items-center justify-center gap-1 text-[10px] text-slate-500">
          <Shield className="h-3.5 w-3.5 text-slate-500" />
          <span>Keamanan Transmisi SSL Terenkripsi Firebase Web SDK</span>
        </div>
      </motion.div>
    </div>
  );
}
