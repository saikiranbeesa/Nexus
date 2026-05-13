import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquare, Shield, Zap, Sparkles } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-900 overflow-hidden relative">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary-500/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />

      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
            <MessageSquare className="text-white w-6 h-6" />
          </div>
          <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            Nexus
          </span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/auth" className="text-white/70 hover:text-white transition-colors">Login</Link>
          <Link to="/auth" className="px-6 py-2.5 rounded-full bg-white text-dark-900 font-semibold hover:bg-white/90 transition-transform hover:scale-105 active:scale-95">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-dark mb-8 border-white/10"
        >
          <Sparkles className="w-4 h-4 text-primary-400" />
          <span className="text-sm font-medium text-white/80">The next generation of team chat</span>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl font-bold text-white max-w-4xl tracking-tight leading-tight mb-6"
        >
          Connect with your team in <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary-400 to-purple-400">real-time</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-xl text-white/60 max-w-2xl mb-12"
        >
          Lightning fast, ultra-secure, and beautifully designed. Nexus is the premium communication platform your team deserves.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Link to="/auth" className="px-8 py-4 rounded-full bg-primary-500 text-white font-semibold text-lg hover:bg-primary-600 transition-all hover:shadow-[0_0_30px_-5px_rgba(14,165,233,0.5)]">
            Start Chatting Now
          </Link>
          <a href="#features" className="px-8 py-4 rounded-full glass-dark text-white font-semibold text-lg hover:bg-white/10 transition-colors">
            View Features
          </a>
        </motion.div>

        {/* Feature Highlights */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 max-w-5xl mx-auto w-full px-4 pb-20">
          <div className="glass-dark p-8 rounded-3xl border border-white/5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/20 flex items-center justify-center mb-6">
              <Zap className="w-6 h-6 text-primary-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Lightning Fast</h3>
            <p className="text-white/60">Powered by WebSockets for instant message delivery and real-time syncing across all devices.</p>
          </div>
          <div className="glass-dark p-8 rounded-3xl border border-white/5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-6">
              <Shield className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Bank-grade Security</h3>
            <p className="text-white/60">End-to-end encryption, JWT authentication, and secure password hashing out of the box.</p>
          </div>
          <div className="glass-dark p-8 rounded-3xl border border-white/5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/20 flex items-center justify-center mb-6">
              <MessageSquare className="w-6 h-6 text-pink-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Rich Messaging</h3>
            <p className="text-white/60">Support for markdown, file sharing, @mentions, and beautiful inline media rendering.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
