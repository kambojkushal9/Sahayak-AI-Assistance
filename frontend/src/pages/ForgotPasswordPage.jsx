import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, ArrowLeft, ArrowRight, CheckCircle2, Loader2, KeyRound, ShieldCheck, Sparkles } from 'lucide-react';
import { forgotPassword, verifyOTP, resetPassword } from '../services/api';

function StepIndicator({ current }) {
  const steps = ['Email', 'Verify OTP', 'New Password'];
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-500 ${
            i < current ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' :
            i === current ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30 shadow-lg shadow-primary-500/10' :
            'bg-white/[0.03] text-dark-500 border border-white/[0.06]'
          }`}>
            {i < current ? <CheckCircle2 className="w-3 h-3" /> : <span className="w-4 text-center">{i + 1}</span>}
            <span className="hidden sm:inline">{label}</span>
          </div>
          {i < 2 && <div className={`w-8 h-px transition-colors duration-500 ${i < current ? 'bg-emerald-500/40' : 'bg-white/[0.06]'}`} />}
        </div>
      ))}
    </div>
  );
}

function OTPInput({ value, onChange, length = 6 }) {
  const inputs = useRef([]);

  const handleChange = (index, e) => {
    const val = e.target.value;
    if (val && !/^\d$/.test(val)) return;

    const newOtp = value.split('');
    newOtp[index] = val;
    onChange(newOtp.join(''));

    if (val && index < length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(paste.padEnd(length, ''));
    if (paste.length > 0) {
      const focusIndex = Math.min(paste.length, length - 1);
      inputs.current[focusIndex]?.focus();
    }
  };

  return (
    <div className="flex gap-3 justify-center">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={el => inputs.current[i] = el}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={e => handleChange(i, e)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          className={`w-12 h-14 rounded-xl text-center text-xl font-bold
                     bg-white/[0.04] border transition-all duration-300 outline-none
                     ${value[i] ? 'border-primary-500/50 text-white bg-primary-500/5 shadow-lg shadow-primary-500/10' :
                     'border-white/[0.08] text-dark-300'}
                     focus:border-primary-400 focus:ring-2 focus:ring-primary-500/20 focus:bg-white/[0.06]`}
          id={`otp-input-${i}`}
        />
      ))}
    </div>
  );
}

function PasswordStrength({ password }) {
  const getStrength = (pw) => {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strength = getStrength(password);
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  const colors = ['', 'bg-rose-500', 'bg-amber-500', 'bg-yellow-400', 'bg-emerald-400', 'bg-emerald-500'];

  if (!password) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-500 ${
              i <= strength ? colors[strength] : 'bg-white/[0.06]'
            }`}
          />
        ))}
      </div>
      <p className={`text-xs font-medium ${
        strength <= 1 ? 'text-rose-400' : strength <= 2 ? 'text-amber-400' : 'text-emerald-400'
      }`}>{labels[strength]}</p>
    </div>
  );
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [countdown, setCountdown] = useState(0);
  const navigate = useNavigate();

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendOTP = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      await forgotPassword(email);
      setStep(1);
      setCountdown(60);
      setSuccess('OTP sent! Check your email (or backend console in dev mode).');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e?.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await verifyOTP(email, otp);
      setStep(2);
      setSuccess('OTP verified! Set your new password.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e?.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      setSuccess('Password reset successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = () => {
    if (countdown > 0) return;
    handleSendOTP();
  };

  const slideVariants = {
    enter: (direction) => ({ x: direction > 0 ? 100 : -100, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (direction) => ({ x: direction < 0 ? 100 : -100, opacity: 0 }),
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-dark-950 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 particles-overlay" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-accent-cyan/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />

      <div className="w-full max-w-lg relative z-10">
        {/* Back link */}
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-dark-400 hover:text-white mb-8 transition-colors group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Login
        </Link>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-8 shadow-2xl"
        >
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-cyan mx-auto mb-4 flex items-center justify-center shadow-xl shadow-primary-500/20">
              {step === 0 ? <Mail className="w-7 h-7 text-white" /> :
               step === 1 ? <KeyRound className="w-7 h-7 text-white" /> :
               <ShieldCheck className="w-7 h-7 text-white" />}
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">
              {step === 0 ? 'Forgot Password?' : step === 1 ? 'Enter OTP Code' : 'New Password'}
            </h1>
            <p className="text-sm text-dark-400">
              {step === 0 ? "Enter your email and we'll send you a verification code" :
               step === 1 ? `We sent a 6-digit code to ${email}` :
               'Choose a strong password for your account'}
            </p>
          </div>

          <StepIndicator current={step} />

          {/* Messages */}
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-400">
                {error}
              </motion.div>
            )}
            {success && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {success}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step Forms */}
          <AnimatePresence mode="wait" custom={step}>
            {step === 0 && (
              <motion.form key="step-email" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleSendOTP} className="space-y-4">
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500 group-focus-within:text-primary-400 transition-colors">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input type="email" placeholder="Enter your email address" value={email}
                    onChange={e => setEmail(e.target.value)} required id="forgot-email"
                    className="w-full pl-11 pr-4 py-3.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-white placeholder-dark-500
                             focus:border-primary-500/50 focus:ring-2 focus:ring-primary-500/20 transition-all duration-300 outline-none" />
                </div>
                <button type="submit" disabled={loading || !email} id="send-otp-btn"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-semibold text-sm
                           shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 disabled:opacity-50
                           transition-all duration-300 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
                </button>
              </motion.form>
            )}

            {step === 1 && (
              <motion.form key="step-otp" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleVerifyOTP} className="space-y-6">
                <OTPInput value={otp} onChange={setOtp} />

                <div className="text-center">
                  {countdown > 0 ? (
                    <p className="text-xs text-dark-400">Resend code in <span className="text-primary-400 font-semibold">{countdown}s</span></p>
                  ) : (
                    <button type="button" onClick={handleResendOTP} className="text-xs text-primary-400 hover:text-primary-300 transition-colors font-medium">
                      Resend OTP
                    </button>
                  )}
                </div>

                <button type="submit" disabled={loading || otp.length < 6} id="verify-otp-btn"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-semibold text-sm
                           shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 disabled:opacity-50
                           transition-all duration-300 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Verify Code <ArrowRight className="w-4 h-4" /></>}
                </button>
              </motion.form>
            )}

            {step === 2 && (
              <motion.form key="step-password" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleResetPassword} className="space-y-4">
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500 group-focus-within:text-primary-400 transition-colors">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input type="password" placeholder="New Password" value={newPassword}
                    onChange={e => setNewPassword(e.target.value)} required id="new-password"
                    className="w-full pl-11 pr-4 py-3.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-white placeholder-dark-500
                             focus:border-primary-500/50 focus:ring-2 focus:ring-primary-500/20 transition-all duration-300 outline-none" />
                </div>

                <PasswordStrength password={newPassword} />

                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500 group-focus-within:text-primary-400 transition-colors">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input type="password" placeholder="Confirm New Password" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)} required id="confirm-new-password"
                    className="w-full pl-11 pr-4 py-3.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-white placeholder-dark-500
                             focus:border-primary-500/50 focus:ring-2 focus:ring-primary-500/20 transition-all duration-300 outline-none" />
                </div>

                <button type="submit" disabled={loading || !newPassword || !confirmPassword} id="reset-password-btn"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-semibold text-sm
                           shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 disabled:opacity-50
                           transition-all duration-300 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> :
                    <><ShieldCheck className="w-4 h-4" /> Reset Password</>}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Footer */}
        <p className="text-center text-xs text-dark-500 mt-6">
          Remember your password? <Link to="/login" className="text-primary-400 hover:text-primary-300 transition-colors font-medium">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
