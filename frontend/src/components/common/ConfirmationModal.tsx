import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, XCircle, X } from 'lucide-react';
import { OfficerDecisionStatus } from '../../types';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (notes: string) => void;
  decisionType: OfficerDecisionStatus;
  bidderName: string;
  tenderNo: string;
  officerName: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  decisionType,
  bidderName,
  tenderNo,
  officerName,
}) => {
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const config = {
    QUALIFIED: {
      title: 'Confirm Technical / Statutory Qualification',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-100 text-success',
      confirmBtn: 'bg-success hover:bg-success-dark text-white',
      btnLabel: 'Confirm & Qualify Bidder',
      prompt: 'You are officially qualifying this bidder for the next evaluation stage. Please enter any formal evaluation committee remarks for the audit trail:',
      defaultNote: 'Verified all statutory credentials, OEM MAF, and MII compliance. Bidder meets all eligibility criteria.',
    },
    DISQUALIFIED: {
      title: 'Confirm Bidder Disqualification',
      icon: XCircle,
      iconBg: 'bg-red-100 text-danger',
      confirmBtn: 'bg-danger hover:bg-danger-dark text-white',
      btnLabel: 'Confirm & Disqualify Bidder',
      prompt: 'Disqualification is legally binding and recorded in the tender audit trail. Please state the specific tender clause(s) breached:',
      defaultNote: 'Failed mandatory pre-qualification criteria under Clause 3.1 & 4.2.',
    },
    CLARIFICATION_REQUESTED: {
      title: 'Issue Official Clarification Notice',
      icon: AlertTriangle,
      iconBg: 'bg-amber-100 text-warning',
      confirmBtn: 'bg-warning hover:bg-warning-dark text-white',
      btnLabel: 'Issue Clarification Request',
      prompt: 'Enter the exact query/document required from the bidder through the GeM portal:',
      defaultNote: 'Please furnish clarification regarding OEM subsidiary structure / certificate of name incorporation within 48 hours.',
    },
    PENDING_REVIEW: {
      title: 'Reset to Pending Review',
      icon: AlertTriangle,
      iconBg: 'bg-blue-100 text-primary',
      confirmBtn: 'bg-primary hover:bg-primary-hover text-white',
      btnLabel: 'Reset Decision Status',
      prompt: 'Reset this bidder evaluation state to pending review:',
      defaultNote: 'Re-evaluating compliance documents.',
    },
  }[decisionType];

  const IconComponent = config.icon;

  const handleConfirm = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      onConfirm(notes || config.defaultNote);
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-modal border border-appBorder overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-appBorder bg-surface-subtle/50">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${config.iconBg}`}>
              <IconComponent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">{config.title}</h3>
              <p className="text-xs text-content-muted">Tender: {tenderNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-content-muted hover:text-content rounded-lg hover:bg-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-900">Bidder Name:</span>
              <span className="text-xs font-bold text-navy-900">{bidderName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-900">Recording Officer:</span>
              <span className="text-xs font-medium text-blue-950">{officerName}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-content">
              {config.prompt}
            </label>
            <textarea
              rows={3}
              className="w-full px-3 py-2 text-sm border border-appBorder rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-content placeholder-content-light resize-none"
              placeholder={config.defaultNote}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 p-2.5 text-xs text-slate-600 bg-slate-100 rounded-lg border border-slate-200">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
            <span>
              <strong>Legal Accountability:</strong> This decision will be permanently signed with your digital timestamp in the immutable Audit Trail.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-appBorder bg-surface-subtle/30">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary text-xs px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className={`inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg shadow-sm transition-colors ${config.confirmBtn}`}
          >
            {isSubmitting ? 'Recording Decision...' : config.btnLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
