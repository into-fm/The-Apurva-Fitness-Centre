
import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Button } from './Button';
import { Loader2, Lock, Mail, User, Shield } from 'lucide-react';

interface AuthPageProps {
    onLoginSuccess: (email: string, role: 'client' | 'admin') => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  
  // Pre-fill for prototype convenience
  const [email, setEmail] = useState('guest@kempinski.com');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // SIMULATION FOR PROTOTYPE
    setTimeout(() => {
        // Relaxed validation for prototype
        if (password.length < 1) {
            setError("Please enter a password");
            setIsLoading(false);
            return;
        }

        // AUTO-DETECT ROLE logic for prototype
        const lowerEmail = email.toLowerCase();
        const determinedRole = (lowerEmail.includes('admin') || lowerEmail.includes('staff')) ? 'admin' : 'client';
        
        onLoginSuccess(email, determinedRole);
        setIsLoading(false);
    }, 800); // Slightly faster simulation
  };

  const setDemoRole = (role: 'client' | 'admin') => {
      if (role === 'client') {
          setEmail('guest@kempinski.com');
          setPassword('123456');
      } else {
          setEmail('admin@kempinski.com');
          setPassword('123456');
      }
      setError(null);
  };

  return (
    <div className="min-h-screen bg-[#111] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background with overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=1600" 
          alt="Gym Background" 
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/80 to-black/60"></div>
      </div>

      <div className="relative z-10 w-full max-w-md bg-[#1c1c1c]/95 backdrop-blur-md p-8 rounded-2xl border border-[#333] shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#c5a880] rounded-lg mx-auto flex items-center justify-center mb-4 shadow-lg shadow-[#c5a880]/20">
            <span className="font-serif font-bold text-2xl text-black">AK</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#c5a880] mb-1">The Apurva</h1>
          <p className="text-xs text-gray-400 tracking-[0.2em] uppercase">Kempinski Bali Fitness</p>
        </div>

        {/* Demo Switcher Buttons */}
        <div className="flex gap-2 mb-6">
            <button 
                type="button"
                onClick={() => setDemoRole('client')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-medium rounded border transition-colors ${!email.includes('admin') ? 'bg-[#333] border-[#c5a880] text-[#c5a880]' : 'border-[#333] text-gray-500 hover:bg-[#222]'}`}
            >
                <User size={14} /> Demo: Member
            </button>
            <button 
                type="button"
                onClick={() => setDemoRole('admin')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-medium rounded border transition-colors ${email.includes('admin') ? 'bg-[#333] border-[#c5a880] text-[#c5a880]' : 'border-[#333] text-gray-500 hover:bg-[#222]'}`}
            >
                <Shield size={14} /> Demo: Staff
            </button>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">Email Address</label>
            <div className="relative">
                <Mail className="absolute left-3 top-3 text-gray-500" size={18} />
                <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#111] border border-[#333] rounded-lg text-white focus:border-[#c5a880] focus:ring-1 focus:ring-[#c5a880] outline-none transition-colors"
                    placeholder="name@example.com"
                    required
                />
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">Password</label>
            <div className="relative">
                <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#111] border border-[#333] rounded-lg text-white focus:border-[#c5a880] focus:ring-1 focus:ring-[#c5a880] outline-none transition-colors"
                    placeholder="••••••••"
                    required
                />
            </div>
          </div>

          {error && (
              <div className="p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-red-200 text-sm text-center">
                  {error}
              </div>
          )}

          <Button 
            fullWidth 
            type="submit" 
            disabled={isLoading}
            className="h-12 text-base font-bold bg-[#c5a880] hover:bg-[#b59870] text-black transition-all"
          >
            {isLoading ? <Loader2 className="animate-spin mx-auto" /> : (mode === 'signin' ? 'Sign In' : 'Create Account')}
          </Button>
        </form>

        <div className="mt-6 text-center">
            <p className="text-gray-500 text-sm">
                {mode === 'signin' ? "First time here?" : "Already have an account?"}
            </p>
            <button 
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                className="text-[#c5a880] font-medium text-sm hover:underline mt-1"
            >
                {mode === 'signin' ? "Create Account" : "Sign In"}
            </button>
        </div>
      </div>
    </div>
  );
};
