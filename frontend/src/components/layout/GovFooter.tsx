import React from 'react';
import { Lock, ExternalLink, CheckCircle2 } from 'lucide-react';
import { EmblemMark } from '../common/Logo';
import { useProcure } from '../../context/ProcureContext';

export const GovFooter: React.FC = () => {
  const { t } = useProcure();

  return (
    <footer className="w-full bg-[#0B1F3A] text-slate-400 text-xs border-t border-[#132B4F] mt-auto">
      {/* Top Footer Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-4 gap-6 border-b border-[#132B4F]/60">
        {/* Col 1: Government Authority */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <EmblemMark size={24} />
            <span>ProcureAI • GeM</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {t('footer_desc', 'AI-Powered Integrated Bid Compliance Verification Platform for Government e-Marketplace (GeM) & Central Public Procurement Portal (CPPP).')}
          </p>
          <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{t('nic_cloud_active', 'NIC Secure Cloud Server Active')}</span>
          </div>
        </div>

        {/* Col 2: Official Quick Links */}
        <div className="space-y-2">
          <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider">
            {t('official_portals', 'Official Portals')}
          </h4>
          <ul className="space-y-1 text-[11px] text-slate-400">
            <li>
              <a href="https://gem.gov.in" target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1">
                <span>{t('gem_portal_link', 'Government e-Marketplace (GeM)')}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </li>
            <li>
              <a href="https://eprocure.gov.in" target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1">
                <span>{t('cppp_portal_link', 'Central Public Procurement (CPPP)')}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </li>
            <li>
              <a href="https://digitalindia.gov.in" target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1">
                <span>{t('digital_india_link', 'Digital India Portal')}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </li>
            <li>
              <a href="https://data.gov.in" target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1">
                <span>{t('data_gov_link', 'Open Government Data (data.gov.in)')}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </li>
          </ul>
        </div>

        {/* Col 3: Guidelines & Policies */}
        <div className="space-y-2">
          <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider">
            {t('statutory_governance', 'Statutory Governance')}
          </h4>
          <ul className="space-y-1 text-[11px] text-slate-400">
            <li><span>{t('gfr_compliance', 'General Financial Rules (GFR 2017)')}</span></li>
            <li><span>{t('cvc_guidelines', 'CVC Procurement Guidelines')}</span></li>
            <li><span>{t('it_act_audit', 'IT Act 2000 & DPDP Act 2023')}</span></li>
            <li><span>{t('security_architecture', 'MeitY Cloud Security Standard')}</span></li>
          </ul>
        </div>

        {/* Col 4: Security & Compliance Badges */}
        <div className="space-y-2">
          <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider">
            {t('evaluator_support', 'Evaluator Support')}
          </h4>
          <div className="space-y-1.5 text-[10px]">
            <div className="flex items-center gap-1.5 bg-[#0B1F3A] p-1.5 rounded border border-[#1D3B68] text-slate-300">
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{t('gem_helpdesk_hours', 'GeM Helpdesk (24x7): 1800-419-3436')}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#0B1F3A] p-1.5 rounded border border-[#1D3B68] text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>{t('audit_cert_iso', 'STQC ISO/IEC 27001 Certified System')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
        <div className="text-center sm:text-left space-y-0.5">
          <p>{t('footer_copyright', '© 2026 Government of India • GeM ProcureAI Portal. All rights reserved.')}</p>
          <p className="text-[10px] text-slate-400">
            {t('disclaimer_footer', 'Official Government of India procurement evaluation environment.')}
          </p>
        </div>

        <div className="text-right text-[10px] text-slate-400 font-mono">
          <span>Last Updated: 27 Aug 2026 • Build: v2.0-GOV</span>
        </div>
      </div>
    </footer>
  );
};
