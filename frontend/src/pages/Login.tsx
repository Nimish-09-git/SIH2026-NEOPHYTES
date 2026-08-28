import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { Department } from '../types';
import { getDepartmentLabel } from '../i18n/translations';
import {
  Lock,
  Mail,
  Building2,
  ArrowRight,
  ShieldAlert,
  RefreshCw,
  Fingerprint,
  BadgeCheck,
  User,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { GovTopBar } from '../components/layout/GovTopBar';
import { GovFooter } from '../components/layout/GovFooter';
import { GovEmblem } from '../components/common/GovEmblem';
import { GovShasanBadge } from '../components/common/GovShasanBadge';
import { EmblemMark } from '../components/common/Logo';

const DEPARTMENTS: Department[] = [
  'GeM Central Procurement Cell',
  'Ministry of Electronics & IT (MeitY)',
  'Ministry of Railways',
  'Ministry of Defence (MoD)',
  'Ministry of Health & Family Welfare',
  'Ministry of Road Transport & Highways',
  'Department of Space',
];

export const Login: React.FC = () => {
  const { login, registerOfficer, t } = useProcure();
  const navigate = useNavigate();

  // Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Form Fields
  const [username, setUsername] = useState('');
  const [officerName, setOfficerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState<Department>(DEPARTMENTS[0]);
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    refreshCaptcha();
  }, [authMode]);

  const refreshCaptcha = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaCode(result);
    setCaptchaInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setError(t('captcha_invalid', 'Invalid security verification captcha. Please try again.'));
      refreshCaptcha();
      return;
    }

    if (!username.trim()) {
      setError(t('username_required', 'Username / Account ID is required.'));
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      if (authMode === 'register') {
        if (!officerName.trim()) {
          setError(t('name_required', 'Full Officer Name is required for registration.'));
          setIsLoading(false);
          return;
        }

        const employeeId = `GOV-${department.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
        registerOfficer({
          username: username.trim().toLowerCase(),
          name: officerName.trim(),
          email: email.trim().toLowerCase(),
          department,
          designation: 'Procurement Officer & Evaluator',
          employeeId,
        });
        navigate('/app/dashboard');
      } else {
        const success = login(email, password, department, officerName, username.trim().toLowerCase());
        if (success) {
          navigate('/app/dashboard');
        } else {
          setError(t('invalid_credentials', 'Invalid credentials. Please verify your official email/username.'));
          setIsLoading(false);
          refreshCaptcha();
        }
      }
    }, 400);
  };

  return (
    <div className="min-h-screen bg-surface-bg flex flex-col justify-between overflow-x-hidden font-sans">
      {/* Official Government Top Bar */}
      <GovTopBar />

      {/* Official GeM / National Header Banner */}
      <div className="bg-white border-b border-appBorder shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Gov. Shasan Emblem */}
            <GovShasanBadge size="md" theme="light" />

            <div className="h-8 w-[1px] bg-slate-200 hidden sm:block" />

            {/* ProcureAI Seal & Wordmark */}
            <div className="flex items-center gap-3">
              <GovEmblem size="lg" variant="emblem" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-xl text-navy-900 tracking-tight">GeM ProcureAI</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-accent/15 text-accent border border-accent/30">
                    {t('portal_version', 'v2.0')}
                  </span>
                </div>
                <p className="text-xs text-content-muted font-medium">
                  {t('bharat_sarkar', 'Government of India')} • {t('integrated_bid_platform', 'Integrated Bid Compliance Verification Platform')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-content-muted border-l border-appBorder pl-4 hidden md:flex">
            <div className="text-right">
              <span className="block font-bold text-navy-900">{t('national_evaluator_gateway', 'National Evaluator Gateway')}</span>
              <span className="text-[11px] text-slate-500">{t('ministry_commerce', 'Ministry of Commerce & Industry')}</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-appBorder flex items-center justify-center">
              <Fingerprint className="w-5 h-5 text-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Login / Registration Body Container */}
      <div className="max-w-lg w-full mx-auto my-8 px-4 space-y-6">
        <div className="card-base shadow-2xl bg-white border border-appBorder rounded-2xl overflow-hidden">
          {/* Indian Tricolor Accent Top Border (3px) */}
          <div className="h-[3px] w-full grid grid-cols-3 shrink-0">
            <div className="bg-[#EA580C]"></div> {/* Saffron */}
            <div className="bg-[#FFFFFF]"></div> {/* White */}
            <div className="bg-[#16A34A]"></div> {/* Green */}
          </div>

          {/* Deep Navy Hero Panel */}
          <div className="bg-gradient-to-b from-[#061224] via-[#0B1F3A] to-[#081830] p-6 sm:p-7 text-center text-white relative overflow-hidden space-y-3">
            <div className="flex items-center justify-center gap-4 relative z-10">
              <GovShasanBadge size="lg" theme="dark" />
              <div className="h-8 w-[1px] bg-white/20" />
              <EmblemMark size={48} className="relative z-10" />
            </div>

            <div className="relative z-10">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {authMode === 'login'
                  ? t('login_sso_title', 'Officer Single Sign-On (SSO)')
                  : t('officer_registration_title', 'Procurement Officer Registration')}
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                {authMode === 'login'
                  ? t('login_sso_subtitle', 'Access your ministry-scoped tender evaluation & compliance dossier workspace.')
                  : t('register_sso_subtitle', 'Register your government credentials and select your assigned ministry scope.')}
              </p>
            </div>

            {/* Tab Switcher: Sign In vs Register */}
            <div className="pt-2 flex items-center justify-center gap-2 relative z-10">
              <div className="inline-flex p-1 bg-white/10 rounded-xl border border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError(null);
                  }}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    authMode === 'login'
                      ? 'bg-amber-400 text-navy-950 shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {t('sign_in_tab', 'Sign In')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError(null);
                  }}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    authMode === 'register'
                      ? 'bg-amber-400 text-navy-950 shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {t('register_officer_tab', 'Register Officer')}
                </button>
              </div>
            </div>
          </div>

          {/* Form Content */}
          <div className="p-6 sm:p-8 space-y-5">
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-danger text-xs animate-shake">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                  {t('username_account_id', 'Username / Account ID')}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
                  <input
                    type="text"
                    required
                    placeholder={t('username_placeholder', 'Enter your official username or ID')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="input-field pl-9 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Officer Full Name (Registration only) */}
              {authMode === 'register' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                    {t('full_officer_name', 'Full Officer Name')}
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
                    <input
                      type="text"
                      required
                      placeholder={t('officer_name_placeholder', 'e.g. Dr. Priya Nair')}
                      value={officerName}
                      onChange={(e) => setOfficerName(e.target.value)}
                      className="input-field pl-9 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Official Email / GeM ID */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                  {t('official_email_gem', 'Official Email / GeM ID')}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
                  <input
                    type="email"
                    required
                    placeholder={t('email_placeholder', 'officer@gov.in or officer@gem.gov.in')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-9 text-sm"
                  />
                </div>
              </div>

              {/* Department / Ministry Scope Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                    {t('assigned_ministry_dept', 'Assigned Ministry / Department')}
                  </label>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {t('permanent_session_scope', 'Permanent Session Scope')}
                  </span>
                </div>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Department)}
                    className="input-field pl-9 text-xs font-semibold"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {getDepartmentLabel(dept, t)}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-content-muted italic">
                  {t('ministry_scope_note', '*All tenders, bidders, and matrices will strictly scope to this ministry.')}
                </p>
              </div>

              {/* Password / Passcode */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                  {t('passcode_secure_key', 'Passcode / Secure Key')}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-9 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Security Verification Captcha */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                  {t('security_captcha', 'Security Captcha')}
                </label>
                <div className="flex items-center gap-3">
                  {/* Visual Captcha Display */}
                  <div className="h-10 px-4 bg-slate-900 text-amber-400 font-mono font-black tracking-widest text-lg rounded-lg flex items-center justify-center select-none shadow-inner border border-slate-700">
                    {captchaCode}
                  </div>

                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    className="p-2.5 rounded-lg border border-appBorder hover:bg-slate-50 text-content-muted transition-colors"
                    title="Refresh Security Code"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  <input
                    type="text"
                    required
                    maxLength={5}
                    placeholder={t('enter_code_placeholder', 'Enter Code')}
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    className="input-field uppercase font-mono font-bold tracking-wider text-sm flex-1 text-center"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-4"
              >
                {isLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : authMode === 'login' ? (
                  <>
                    <span>{t('authenticate_enter_btn', 'Authenticate & Enter Workspace')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>{t('complete_reg_btn', 'Complete Registration')}</span>
                    <BadgeCheck className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Security & Statutory Footnote */}
        <div className="text-center space-y-2 text-[11px] text-content-muted">
          <div className="flex items-center justify-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-success" />
            <span>{t('dpdp_compliance_notice', 'Digital Personal Data Protection (DPDP) Act 2023 & IT Act 2000 Compliant')}</span>
          </div>
        </div>
      </div>

      {/* Official Government Footer */}
      <GovFooter />
    </div>
  );
};
