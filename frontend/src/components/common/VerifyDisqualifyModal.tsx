import React, { useState } from 'react';
import { ShieldCheck, XCircle, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Bidder, Tender } from '../../types';
import { useProcure } from '../../context/ProcureContext';

interface VerifyDisqualifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDecision: (decision: 'QUALIFIED' | 'DISQUALIFIED', notes: string) => void;
  bidder: Bidder;
  tender: Tender;
  officerName: string;
}

export const VerifyDisqualifyModal: React.FC<VerifyDisqualifyModalProps> = ({
  isOpen,
  onClose,
  onConfirmDecision,
  bidder,
  tender,
  officerName,
}) => {
  const { t } = useProcure();
  const [selectedDecision, setSelectedDecision] = useState<'QUALIFIED' | 'DISQUALIFIED' | null>(null);
  const [notes, setNotes] = useState('');
  const [isConfirmStep, setIsConfirmStep] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSelect = (decision: 'QUALIFIED' | 'DISQUALIFIED') => {
    setSelectedDecision(decision);
    setNotes(
      decision === 'QUALIFIED'
        ? `Verified all statutory credentials, technical specifications, and Make in India local content. Bidder meets all eligibility criteria.`
        : `Disqualified under mandatory tender pre-qualification criteria and statutory non-compliance.`
    );
    setIsConfirmStep(true);
  };

  const handleFinalSubmit = () => {
    if (!selectedDecision) return;
    setIsSubmitting(true);
    setTimeout(() => {
      onConfirmDecision(selectedDecision, notes);
      setIsSubmitting(false);
      onClose();
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-modal border border-appBorder overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between p-5 border-b border-appBorder bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-primary">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">
                {isConfirmStep
                  ? t('decision_modal_title', 'Confirm Statutory Decision')
                  : t('decision_modal_subtitle', 'Evaluation Decision Triage')}
              </h3>
              <p className="text-xs text-content-muted font-mono">{tender.gemTenderNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-content-muted hover:text-navy-900 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Target Company Info Pill */}
          <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-blue-900">{t('col_company', 'Target Supplier Entity')}:</span>
              <strong className="text-navy-900 font-bold text-sm">{bidder.companyName}</strong>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>{t('col_risk_score', 'Risk Score / Rating')}:</span>
              <span className="font-mono font-bold">
                {bidder.riskAnalysis.overallScore}/100 ({bidder.riskLevel} Risk)
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>{t('evaluating_officer', 'Evaluating Officer')}:</span>
              <span className="font-semibold text-slate-800">{officerName}</span>
            </div>
          </div>

          {!isConfirmStep ? (
            /* Step 1: Select between Verify vs Disqualify */
            <div className="space-y-4">
              <p className="text-xs text-content-muted font-medium text-center">
                {t('decision_modal_subtitle', 'Select your official evaluation decision for this bidder under the tender requirements:')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Option 1: Verify */}
                <button
                  type="button"
                  onClick={() => handleSelect('QUALIFIED')}
                  className="p-5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 hover:border-emerald-500 hover:shadow-md transition-all text-left group space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-success flex items-center justify-center group-hover:scale-110 transition-transform">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-emerald-950">{t('option_verify_title', 'Verify Bidder')}</h4>
                    <p className="text-xs text-emerald-800 leading-snug">
                      {t('option_verify_desc', 'Statutory criteria verified. Qualify supplier for technical award list.')}
                    </p>
                  </div>
                  <div className="pt-2 text-xs font-bold text-success flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>{t('verified_badge', 'Select Verify')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>

                {/* Option 2: Disqualify */}
                <button
                  type="button"
                  onClick={() => handleSelect('DISQUALIFIED')}
                  className="p-5 rounded-2xl border-2 border-red-200 bg-red-50/40 hover:bg-red-50 hover:border-red-500 hover:shadow-md transition-all text-left group space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-xl bg-red-100 text-danger flex items-center justify-center group-hover:scale-110 transition-transform">
                      <XCircle className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-red-950">{t('option_disqualify_title', 'Disqualify Bidder')}</h4>
                    <p className="text-xs text-red-800 leading-snug">
                      {t('option_disqualify_desc', 'Non-compliant or clause deviation. Formally reject bidder from tender.')}
                    </p>
                  </div>
                  <div className="pt-2 text-xs font-bold text-danger flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>{t('status_disqualified', 'Select Disqualify')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              </div>
            </div>
          ) : (
            /* Step 2: Explicit Confirmation Step */
            <div className="space-y-4 animate-in fade-in duration-150">
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  selectedDecision === 'QUALIFIED'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                {selectedDecision === 'QUALIFIED' ? (
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-sm">
                    {selectedDecision === 'QUALIFIED' ? t('option_verify_title', 'Verify Bidder') : t('option_disqualify_title', 'Disqualify Bidder')}:{' '}
                    <strong>{bidder.companyName}</strong>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {t('matrix_subtitle', 'This decision will be permanently recorded in the Comparison Matrix (Page IV) and signed with your official officer credentials.')}
                  </p>
                </div>
              </div>

              {/* Memorandum remarks textarea */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                  {t('memorandum_notes_label', 'Official Decision Remarks / Memorandum:')}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field text-xs text-navy-900 resize-none font-sans"
                  placeholder={t('memorandum_placeholder', 'Enter statutory evaluation justification...')}
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Action Footer */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-appBorder bg-slate-50/50">
          {isConfirmStep ? (
            <>
              <button
                type="button"
                onClick={() => setIsConfirmStep(false)}
                disabled={isSubmitting}
                className="btn-secondary text-xs px-4 py-2"
              >
                {t('btn_cancel', 'Back')}
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all flex items-center gap-2 ${
                  selectedDecision === 'QUALIFIED'
                    ? 'bg-success hover:bg-emerald-700'
                    : 'bg-danger hover:bg-red-700'
                }`}
              >
                {isSubmitting ? (
                  'Recording Outcome...'
                ) : (
                  <>
                    <span>{t('btn_confirm_decision', 'Confirm & Add to Matrix')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs px-4 py-2"
            >
              {t('btn_cancel', 'Cancel')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
