import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tender } from '../../types';
import {
  FileText,
  Building2,
  Search,
  CheckCircle2,
  Clock,
  Filter,
  Users,
  ChevronRight,
} from 'lucide-react';
import { useProcure } from '../../context/ProcureContext';
import { getDepartmentLabel } from '../../i18n/translations';

interface TenderTableProps {
  tenders: Tender[];
  mode?: 'full' | 'compact';
  showFilters?: boolean;
  limit?: number;
}

export const TenderTable: React.FC<TenderTableProps> = ({
  tenders,
  showFilters = true,
  limit,
}) => {
  const navigate = useNavigate();
  const { biddersByTender, t } = useProcure();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const filteredTenders = useMemo(() => {
    return tenders.filter((tender) => {
      const matchesSearch =
        tender.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tender.gemTenderNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tender.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        selectedStatus === 'ALL' || tender.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [tenders, searchQuery, selectedStatus]);

  const displayedTenders = limit
    ? filteredTenders.slice(0, limit)
    : filteredTenders;

  const getStatusBadge = (status: Tender['status']) => {
    switch (status) {
      case 'ACTIVE_EVALUATION':
      case 'UNDER_CLARIFICATION':
      case 'TECHNICAL_OPEN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-warning-dark border border-amber-300">
            <Clock className="w-3 h-3" />
            {t('status_active_eval', 'Active Evaluation')}
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-success border border-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            {t('status_closed', 'Evaluation Completed')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-primary border border-blue-300">
            {t('status_active_eval', 'Active Evaluation')}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      {showFilters && (
        <div className="card-base p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
            <input
              type="text"
              placeholder={t('search_tenders_placeholder', 'Search tenders by title, GeM ID, or category...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface-subtle border border-appBorder rounded-lg focus:ring-2 focus:ring-primary focus:border-primary placeholder:text-content-light"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-content-muted">
              <Filter className="w-3.5 h-3.5" />
              <span>{t('filter_status_label', 'Status:')}</span>
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs bg-surface-subtle border border-appBorder rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-primary font-medium"
            >
              <option value="ALL">{t('filter_all', 'All Evaluation States')}</option>
              <option value="ACTIVE_EVALUATION">{t('status_active_eval', 'Active Evaluation')}</option>
              <option value="COMPLETED">{t('status_closed', 'Evaluation Completed')}</option>
            </select>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="table-container bg-white border border-appBorder rounded-xl overflow-hidden shadow-sm">
        <table className="table-base">
          <thead>
            <tr>
              <th className="w-2/5">{t('col_title', 'Tender Title & GeM Reference')}</th>
              <th>{t('col_department', 'Ministry Scope')}</th>
              <th>{t('col_bidders', 'Submitted Bids')}</th>
              <th>{t('col_est_value', 'Est. Value')}</th>
              <th>{t('col_status', 'Status')}</th>
              <th className="text-right">{t('col_action', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-appBorder">
            {displayedTenders.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-xs text-content-muted">
                  {t('no_tenders_found', 'No tenders found matching your ministry scope criteria.')}
                </td>
              </tr>
            ) : (
              displayedTenders.map((tender) => {
                const bCount = biddersByTender[tender.id]?.length ?? tender.biddersCount;
                return (
                  <tr
                    key={tender.id}
                    onClick={() => navigate(`/app/tenders/${tender.id}/bidders`)}
                    className="hover:bg-blue-50/50 cursor-pointer transition-colors group"
                  >
                    {/* Title and GeM No */}
                    <td className="py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-blue-50 text-primary shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="overflow-hidden">
                          <h4 className="text-xs font-bold text-navy-900 line-clamp-1 group-hover:text-primary transition-colors">
                            {tender.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-content-muted flex-wrap">
                            <span className="font-mono font-bold text-primary bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                              {tender.gemTenderNo}
                            </span>
                            <span>•</span>
                            <span className="text-slate-600 font-medium">
                              {tender.category}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Ministry Scope */}
                    <td>
                      <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]">
                          {getDepartmentLabel(tender.department, t)}
                        </span>
                      </div>
                    </td>

                    {/* Bidders Count */}
                    <td>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                        <Users className="w-3.5 h-3.5 text-primary" />
                        {bCount} {t('col_bidders', 'Bidders')}
                      </span>
                    </td>

                    {/* Estimated Value */}
                    <td>
                      <span className="font-mono text-xs font-bold text-navy-900">
                        {tender.estimatedValueINR}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td>{getStatusBadge(tender.status)}</td>

                    {/* Action */}
                    <td className="text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/app/tenders/${tender.id}/bidders`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-xs transition-all group-hover:shadow-sm"
                      >
                        <span>{t('btn_evaluate_bidders', 'Evaluate Bidders')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
