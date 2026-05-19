import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, ArrowLeft, ArrowRight, CheckCircle2, Loader2, KeyRound, ShieldCheck } from 'lucide-react';
import { forgotPassword, verifyOTP, resetPassword } from '../services/api';

function StepIndicator({ current }) {
  const steps = ['Email', 'Verify OTP', 'New Password'];
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-500 ${
            i < current ? 'bg-accent-emerald/12 text-accent-emerald border border-accent-emerald/15' :
            i === current ? 'bg-primary-400/15 text-primary-400 border border-primary-400/20 shadow-lg shadow-primary-500/10' :
            'bg-white/[0.02] text-grey-600 border border-white/[0.04]'
          }`}>
            {i < current ? <CheckCircle2 className="w-3 h-3" /> : <span className="w-4 text-center">{i + 1}</span>}
            <span className="hidden sm:inline">{label}</span>
          </div>
          {i < 2 && <div className={`w-8 h-px transition-colors duration-500 ${i < current ? 'bg-accent-emerald/30' : 'bg-white/[0.04]'}`} />}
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
    if (val && index < length - 1) inputs.current[index + 1]?.focus();
  };
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) inputs.current[index - 1]?.focus();
  };
  const handlePaste = (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(paste.padEnd(length, ''));
    if (paste.length > 0) inputs.current[Math.min(paste.length, length - 1)]?.focus();
  };
  return (
    <div className="flex gap-3 justify-center">
      {Array.from({ length }, (_, i) => (
        <input key={i} ref={el => inputs.current[i] = el} type="text" inputMode="numeric" maxLength={1}
          value={value[i] || ''} onChange={e => handleChange(i, e)} onKeyDown={e => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined} id={`otp-input-${i}`}
          className={`w-12 h-14 rounded-xl text-center text-xl font-bold font-mono
                     bg-white/[0.03] border transition-all duration-300 outline-none
                     ${value[i] ? 'border-primary-400/40 text-white bg-primary-400/[0.04] shadow-lg shadow-primary-500/10' : 'border-white/[0.06] text-grey-400'}
                     focus:border-primary-400/50 focus:ring-2 focus:ring-primary-400/15 focus:bg-white/[0.05]`}
        />
      ))}
    </div>
  );
}

function PasswordStrength({ password }) {
  const getStrength = (pw) => {
    let s = 0;
    if (pw.length >= 6) s++; if (pw.length >= 10) s++;
    if (/[A-Z]/.test(pw)) s++; if (/[0-9]/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };
  const strength = getStrength(password);
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  const colors = ['', 'bg-accent-rose', 'bg-accent-amber', 'bg-yellow-400', 'bg-accent-emerald', 'bg-accent-emerald'];
  if (!password) return null;
  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {[1,2,3,4,5].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-500 ${i <= strength ? colors[strength] : 'bg-white/[0.04]'}`} />
        ))}
      </div>
      <p className={`text-xs font-medium ${strength <= 1 ? 'text-accent-rose' : strength <= 2 ? 'text-accent-amber' : 'text-accent-emerald'}`}>{labels[strength]}</p>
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

  useEffect(() => {
    if (countdown > 0) { const t = setTimeout(() => setCountdown(c => c - 1), 1000); return () => clearTimeout(t); }
  }, [countdown]);

  const handleSendOTP = async (e) => {
    e?.preventDefault(); setError(''); setLoading(true);
    try { await forgotPassword(email); setStep(1); setCountdown(60); setSuccess('OTP sent! Check your email.'); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  const handleVerifyOTP = async (e) => {
    e?.preventDefault(); setError(''); setSuccess(''); setLoading(true);
    try { await verifyOTP(email, otp); setStep(2); setSuccess('OTP verified! Set your new password.'); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  const handleResetPassword = async (e) => {
    e?.preventDefault(); setError(''); setSuccess('');
    if (newPassword !== confirmPassword) { setError('Passwords do not match'); return; }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    try { await resetPassword(email, otp, newPassword); setSuccess('Password reset successfully! Redirecting...'); setTimeout(() => navigate('/login'), 2000); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const slideVariants = {
    enter: () => ({ x: 100, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: () => ({ x: -100, opacity: 0 }),
  };

  const inputCls = "w-full pl-11 pr-4 py-4 bg-white/[0.03] border border-white/[0.06] rounded-2xl text-sm text-white placeholder-grey-600 focus:border-primary-400/40 focus:ring-2 focus:ring-primary-400/10 transition-all duration-500 outline-none";
  const btnCls = "w-full py-4 rounded-2xl text-white font-semibold text-sm shadow-lg disabled:opacity-50 transition-all duration-300 flex items-center justify-center gap-2";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-grey-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-apple-gradient" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/[0.04] rounded-full blur-[120px] animate-float" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-accent-cyan/[0.03] rounded-full blur-[100px] animate-float-slow" />

      <div className="w-full max-w-lg relative z-10">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-grey-500 hover:text-white mb-8 transition-colors group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Login
        </Link>

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="glass-card p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-cyan mx-auto mb-4 flex items-center justify-center shadow-xl glow-blue">
              {step === 0 ? <Mail className="w-7 h-7 text-white" /> : step === 1 ? <KeyRound className="w-7 h-7 text-white" /> : <ShieldCheck className="w-7 h-7 text-white" />}
            </div>
            <h1 className="text-2xl font-bold text-white mb-2 tracking-tight">
              {step === 0 ? 'Forgot Password?' : step === 1 ? 'Enter OTP Code' : 'New Password'}
            </h1>
            <p className="text-sm text-grey-500">
              {step === 0 ? "Enter your email and we'll send a verification code" : step === 1 ? `We sent a 6-digit code to ${email}` : 'Choose a strong password'}
            </p>
          </div>

          <StepIndicator current={step} />

          <AnimatePresence>
            {error && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 p-3 rounded-2xl bg-accent-rose/10 border border-accent-rose/15 text-sm text-accent-rose">{error}</motion.div>}
            {success && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 p-3 rounded-2xl bg-accent-emerald/10 border border-accent-emerald/15 text-sm text-accent-emerald flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {success}</motion.div>}
          </AnimatePresence>

          <AnimatePresence mode="wait" custom={step}>
            {step === 0 && (
              <motion.form key="s0" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleSendOTP} className="space-y-4">
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-grey-600 group-focus-within:text-primary-400 transition-colors"><Mail className="w-4 h-4" /></div>
                  <input type="email" placeholder="Enter your email address" value={email} onChange={e => setEmail(e.target.value)} required id="forgot-email" className={inputCls} />
                </div>
                <button type="submit" disabled={loading || !email} id="send-otp-btn" className={`${btnCls} bg-gradient-to-r from-primary-500 to-primary-400 shadow-primary-500/25`}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
                </button>
              </motion.form>
            )}
            {step === 1 && (
              <motion.form key="s1" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleVerifyOTP} className="space-y-6">
                <OTPInput value={otp} onChange={setOtp} />
                <div className="text-center">
                  {countdown > 0 ? <p className="text-xs text-grey-500">Resend in <span className="text-primary-400 font-semibold font-mono">{countdown}s</span></p>
                    : <button type="button" onClick={() => { if (countdown <= 0) handleSendOTP(); }} className="text-xs text-primary-400 hover:text-primary-300 font-medium">Resend OTP</button>}
                </div>
                <button type="submit" disabled={loading || otp.length < 6} id="verify-otp-btn" className={`${btnCls} bg-gradient-to-r from-primary-500 to-primary-400 shadow-primary-500/25`}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Verify Code <ArrowRight className="w-4 h-4" /></>}
                </button>
              </motion.form>
            )}
            {step === 2 && (
              <motion.form key="s2" variants={slideVariants} custom={1} initial="enter" animate="center" exit="exit"
                transition={{ duration: 0.3 }} onSubmit={handleResetPassword} className="space-y-4">
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-grey-600 group-focus-within:text-primary-400 transition-colors"><Lock className="w-4 h-4" /></div>
                  <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required id="new-password" className={inputCls} />
                </div>
                <PasswordStrength password={newPassword} />
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-grey-600 group-focus-within:text-primary-400 transition-colors"><Lock className="w-4 h-4" /></div>
                  <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required id="confirm-new-password" className={inputCls} />
                </div>
                <button type="submit" disabled={loading || !newPassword || !confirmPassword} id="reset-password-btn"
                  className={`${btnCls} bg-gradient-to-r from-accent-emerald to-green-500 shadow-accent-emerald/25`}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ShieldCheck className="w-4 h-4" /> Reset Password</>}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>

        <p className="text-center text-xs text-grey-600 mt-6">
          Remember your password? <Link to="/login" className="text-primary-400 hover:text-primary-300 transition-colors font-medium">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
