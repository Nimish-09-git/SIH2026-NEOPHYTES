import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  OfficerProfile,
  Tender,
  Bidder,
  AuditLogEntry,
  NotificationItem,
  OfficerDecisionStatus,
  Department,
  ComparisonMatrixOutcome,
} from '../types';
import {
  MOCK_OFFICERS,
  MOCK_TENDERS,
  MOCK_BIDDERS,
  MOCK_AUDIT_LOGS,
  MOCK_NOTIFICATIONS,
  MOCK_OUTCOMES,
} from '../data/mockData';
import { getTenderBidders, getBidderById, recordBidDecision } from '../lib/api';
import { SupportedLanguage, TRANSLATIONS } from '../i18n/translations';

interface ProcureContextType {
  // Language & i18n
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;

  // Officer Session & Scoping
  currentOfficer: OfficerProfile;
  setCurrentOfficer: (officer: OfficerProfile) => void;
  registeredOfficers: OfficerProfile[];
  isAuthenticated: boolean;
  login: (email: string, password?: string, department?: Department, name?: string, username?: string) => boolean;
  registerOfficer: (profile: Omit<OfficerProfile, 'id'>) => OfficerProfile;
  logout: () => void;
  
  // Ministry Scoped Data
  tenders: Tender[];
  scopedTenders: Tender[];
  biddersByTender: Record<string, Bidder[]>;
  biddersLoading: boolean;
  biddersError: string | null;
  fetchBiddersForTender: (tenderId: string) => Promise<Bidder[]>;
  fetchBidderById: (tenderId: string, bidderId: string) => Promise<Bidder | undefined>;
  outcomes: ComparisonMatrixOutcome[];
  scopedOutcomes: ComparisonMatrixOutcome[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  
  // Authorization Guards
  isAuthorizedTender: (tenderId: string) => boolean;
  isAuthorizedBidder: (tenderId: string, bidderId: string) => boolean;

  // Quick getters
  getTender: (id: string) => Tender | undefined;
  getBidder: (tenderId: string, bidderId: string) => Bidder | undefined;
  
  // Actions
  recordOfficerDecision: (
    tenderId: string,
    bidderId: string,
    decision: OfficerDecisionStatus,
    notes: string
  ) => void;

  recordVerifyOrDisqualify: (
    tenderId: string,
    bidderId: string,
    decision: 'QUALIFIED' | 'DISQUALIFIED',
    notes?: string
  ) => ComparisonMatrixOutcome;
  
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  
  // Global search query
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;
}

const ProcureContext = createContext<ProcureContextType | undefined>(undefined);

const STORAGE_KEYS = {
  LANG: 'procureai_language',
  OFFICER: 'procureai_current_officer',
  REGISTERED_OFFICERS: 'procureai_registered_officers',
  AUTH: 'procureai_is_auth',
  BIDDERS: 'procureai_bidders_state',
  AUDIT_LOGS: 'procureai_audit_logs',
  NOTIFICATIONS: 'procureai_notifications',
  OUTCOMES: 'procureai_outcomes_v2',
};

export const ProcureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LANG);
    return (saved === 'hi' || saved === 'mr' || saved === 'en') ? saved : 'en';
  });

  const [registeredOfficers, setRegisteredOfficers] = useState<OfficerProfile[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REGISTERED_OFFICERS);
    return saved ? JSON.parse(saved) : MOCK_OFFICERS;
  });

  const [currentOfficer, setCurrentOfficer] = useState<OfficerProfile>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OFFICER);
    return saved ? JSON.parse(saved) : MOCK_OFFICERS[0];
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.AUTH) === 'true';
  });

  const [tenders] = useState<Tender[]>(MOCK_TENDERS);
  
  const [biddersByTender, setBiddersByTender] = useState<Record<string, Bidder[]>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BIDDERS);
    return saved ? JSON.parse(saved) : MOCK_BIDDERS;
  });

  const [biddersLoading, setBiddersLoading] = useState<boolean>(false);
  const [biddersError, setBiddersError] = useState<string | null>(null);

  const [outcomes, setOutcomes] = useState<ComparisonMatrixOutcome[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OUTCOMES);
    return saved ? JSON.parse(saved) : MOCK_OUTCOMES;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
    return saved ? JSON.parse(saved) : MOCK_AUDIT_LOGS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    return saved ? JSON.parse(saved) : MOCK_NOTIFICATIONS;
  });

  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
  };

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      if (dict[key]) return dict[key];
      if (TRANSLATIONS.en[key]) return TRANSLATIONS.en[key];
      return fallback || key;
    },
    [language]
  );

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OFFICER, JSON.stringify(currentOfficer));
    localStorage.setItem(STORAGE_KEYS.REGISTERED_OFFICERS, JSON.stringify(registeredOfficers));
    localStorage.setItem(STORAGE_KEYS.AUTH, String(isAuthenticated));
    localStorage.setItem(STORAGE_KEYS.BIDDERS, JSON.stringify(biddersByTender));
    localStorage.setItem(STORAGE_KEYS.OUTCOMES, JSON.stringify(outcomes));
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [currentOfficer, registeredOfficers, isAuthenticated, biddersByTender, outcomes, auditLogs, notifications]);

  // Ministry Scoped Tenders Filter
  const scopedTenders = useMemo(() => {
    if (currentOfficer.department === 'GeM Central Procurement Cell') {
      return tenders;
    }
    return tenders.filter(t => t.department === currentOfficer.department);
  }, [tenders, currentOfficer.department]);

  // Ministry Scoped Outcomes Filter
  const scopedOutcomes = useMemo(() => {
    if (currentOfficer.department === 'GeM Central Procurement Cell') {
      return outcomes;
    }
    return outcomes.filter(o => o.department === currentOfficer.department);
  }, [outcomes, currentOfficer.department]);

  // Authorization check for a tender
  const isAuthorizedTender = useCallback((tenderId: string): boolean => {
    if (currentOfficer.department === 'GeM Central Procurement Cell') return true;
    const tender = tenders.find(t => t.id === tenderId || t.gemTenderNo === tenderId);
    if (!tender) return false;
    return tender.department === currentOfficer.department;
  }, [tenders, currentOfficer.department]);

  // Authorization check for a bidder
  const isAuthorizedBidder = useCallback((tenderId: string, _bidderId: string): boolean => {
    return isAuthorizedTender(tenderId);
  }, [isAuthorizedTender]);

  const registerOfficer = (profileData: Omit<OfficerProfile, 'id'>): OfficerProfile => {
    const newOfficer: OfficerProfile = {
      ...profileData,
      id: `off-${Date.now()}`,
    };

    setRegisteredOfficers(prev => [newOfficer, ...prev]);
    setCurrentOfficer(newOfficer);
    setIsAuthenticated(true);

    const newLog: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorType: 'OFFICER',
      actorName: `${newOfficer.name} (${newOfficer.designation})`,
      actionType: 'OFFICER_REVIEW',
      description: `New Procurement Evaluator registered under ${newOfficer.department}.`,
      severity: 'SUCCESS',
      metadata: {
        employeeId: newOfficer.employeeId,
        department: newOfficer.department,
      },
    };
    setAuditLogs(prev => [newLog, ...prev]);

    return newOfficer;
  };

  const login = (
    email: string,
    _password?: string,
    department?: Department,
    name?: string,
    username?: string
  ): boolean => {
    const normalizedInput = email.trim().toLowerCase();
    
    const existing = registeredOfficers.find(
      o => o.email.toLowerCase() === normalizedInput || (o.username && o.username.toLowerCase() === normalizedInput)
    );

    if (existing) {
      const updatedOfficer = {
        ...existing,
        username: username || existing.username || normalizedInput.split('@')[0],
        ...(department && department !== existing.department ? { department } : {}),
      };
      setCurrentOfficer(updatedOfficer);
    } else {
      const inferredName =
        name ||
        normalizedInput
          .split('@')[0]
          .replace(/[._]/g, ' ')
          .replace(/\b\w/g, l => l.toUpperCase()) ||
        'Procurement Officer';

      const dynamicOfficer: OfficerProfile = {
        id: `off-${Date.now()}`,
        username: username || normalizedInput.split('@')[0],
        name: inferredName,
        email: normalizedInput.includes('@') ? normalizedInput : `${normalizedInput}@gem.gov.in`,
        department: department || 'GeM Central Procurement Cell',
        designation: 'Procurement Officer & Evaluator',
        employeeId: `GEM-${Math.floor(1000 + Math.random() * 9000)}-${new Date().getFullYear()}`,
      };

      setRegisteredOfficers(prev => [dynamicOfficer, ...prev]);
      setCurrentOfficer(dynamicOfficer);
    }

    setIsAuthenticated(true);
    return true;
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  };

  const getTender = useCallback((id: string) => {
    return tenders.find(t => t.id === id || t.gemTenderNo === id);
  }, [tenders]);

  const getBidder = useCallback((tenderId: string, bidderId: string) => {
    const list = biddersByTender[tenderId] || [];
    return list.find(b => b.id === bidderId);
  }, [biddersByTender]);

  const fetchBiddersForTender = useCallback(async (tenderId: string): Promise<Bidder[]> => {
    setBiddersLoading(true);
    setBiddersError(null);
    try {
      const remoteBidders = await getTenderBidders(tenderId);
      if (Array.isArray(remoteBidders) && remoteBidders.length > 0) {
        setBiddersByTender(prev => ({
          ...prev,
          [tenderId]: remoteBidders,
        }));
        return remoteBidders;
      }
      return MOCK_BIDDERS[tenderId] || [];
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to fetch bidders from backend';
      console.warn(`[ProcureContext] Backend API unavailable for tender '${tenderId}', falling back to mock data:`, errMsg);
      setBiddersError(errMsg);
      return MOCK_BIDDERS[tenderId] || [];
    } finally {
      setBiddersLoading(false);
    }
  }, []);

  const fetchBidderById = useCallback(async (tenderId: string, bidderId: string): Promise<Bidder | undefined> => {
    setBiddersLoading(true);
    setBiddersError(null);
    try {
      const remoteBidder = await getBidderById(bidderId);
      if (remoteBidder && remoteBidder.id) {
        setBiddersByTender(prev => {
          const currentList = prev[tenderId] || [];
          const idx = currentList.findIndex(b => b.id === bidderId);
          const updated = idx >= 0
            ? currentList.map((b, i) => (i === idx ? remoteBidder : b))
            : [...currentList, remoteBidder];
          return { ...prev, [tenderId]: updated };
        });
        return remoteBidder;
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to fetch bidder from backend';
      console.warn(`[ProcureContext] Failed to fetch bidder '${bidderId}' from backend, using fallback:`, errMsg);
      setBiddersError(errMsg);
    } finally {
      setBiddersLoading(false);
    }
    return MOCK_BIDDERS[tenderId]?.find(b => b.id === bidderId);
  }, []);

  const recordOfficerDecision = (
    tenderId: string,
    bidderId: string,
    decision: OfficerDecisionStatus,
    notes: string
  ) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    let updatedBidderName = '';

    setBiddersByTender(prev => {
      const currentList = prev[tenderId] || [];
      const updated = currentList.map(b => {
        if (b.id === bidderId) {
          updatedBidderName = b.companyName;
          return {
            ...b,
            officerDecision: decision,
            decisionDate: formattedDate,
            decisionNotes: notes,
            decisionOfficer: currentOfficer.name,
            clarificationComments: decision === 'CLARIFICATION_REQUESTED' ? notes : b.clarificationComments,
          };
        }
        return b;
      });
      return { ...prev, [tenderId]: updated };
    });

    const tender = getTender(tenderId);
    let actionType: AuditLogEntry['actionType'] = 'OFFICER_REVIEW';
    let severity: AuditLogEntry['severity'] = 'INFO';
    let actionLabel = 'Officer Review Recorded';

    if (decision === 'QUALIFIED') {
      actionType = 'OFFICER_QUALIFIED';
      severity = 'SUCCESS';
      actionLabel = 'Officially Verified & Qualified Bidder';
    } else if (decision === 'DISQUALIFIED') {
      actionType = 'OFFICER_DISQUALIFIED';
      severity = 'ALERT';
      actionLabel = 'Officially Disqualified Bidder';
    } else if (decision === 'CLARIFICATION_REQUESTED') {
      actionType = 'CLARIFICATION_SENT';
      severity = 'WARNING';
      actionLabel = 'Clarification Notice Issued';
    }

    const newLog: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: formattedDate,
      tenderId,
      gemTenderNo: tender?.gemTenderNo || tenderId,
      bidderId,
      bidderName: updatedBidderName || bidderId,
      actorType: 'OFFICER',
      actorName: `${currentOfficer.name} (${currentOfficer.designation})`,
      actionType,
      description: `${actionLabel}: ${notes || 'Decision recorded in compliance matrix.'}`,
      severity,
      metadata: {
        officerEmployeeId: currentOfficer.employeeId,
        department: currentOfficer.department,
        decisionState: decision,
      },
    };

    setAuditLogs(prev => [newLog, ...prev]);

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: `Decision: ${updatedBidderName || bidderId}`,
      message: `${currentOfficer.name} recorded status as ${decision === 'QUALIFIED' ? 'VERIFIED' : 'DISQUALIFIED'}.`,
      time: 'Just now',
      read: false,
      type: severity === 'ALERT' ? 'ALERT' : severity === 'SUCCESS' ? 'SUCCESS' : 'INFO',
      tenderId,
      bidderId,
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Asynchronously persist to backend SQLite database (officer_decisions + audit_logs tables)
    recordBidDecision(bidderId, {
      decision: decision === 'QUALIFIED' ? 'QUALIFIED' : (decision === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'CLARIFICATION_REQUESTED'),
      officer_id: currentOfficer.id,
      officer_name: currentOfficer.name,
      officer_department: currentOfficer.department,
      justification: notes,
      notes: notes,
    }).then(res => {
      if (res && res.status === 'SUCCESS') {
        // Update stored decision with backend timestamp and IDs
        setBiddersByTender(prev => {
          const currentList = prev[tenderId] || [];
          const updated = currentList.map(b => {
            if (b.id === bidderId) {
              return {
                ...b,
                officerDecision: res.decision as OfficerDecisionStatus,
                decisionDate: res.decisionTime,
                decisionNotes: res.justification,
                decisionOfficer: res.officerName,
              };
            }
            return b;
          });
          return { ...prev, [tenderId]: updated };
        });
      }
    }).catch(err => {
      console.warn(`[ProcureContext] Could not persist decision to backend for '${bidderId}', retained in local storage:`, err);
    });
  };

  const recordVerifyOrDisqualify = (
    tenderId: string,
    bidderId: string,
    decision: 'QUALIFIED' | 'DISQUALIFIED',
    notes?: string
  ): ComparisonMatrixOutcome => {
    const tender = getTender(tenderId);
    const bidder = getBidder(tenderId, bidderId);
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    recordOfficerDecision(tenderId, bidderId, decision, notes || '');

    const newOutcome: ComparisonMatrixOutcome = {
      id: `out-${Date.now()}`,
      tenderId,
      gemTenderNo: tender?.gemTenderNo || tenderId,
      tenderTitle: tender?.title || 'Tender Evaluation',
      bidderId,
      companyName: bidder?.companyName || 'Bidder Entity',
      riskScore: bidder?.riskAnalysis?.overallScore ?? (decision === 'QUALIFIED' ? 12 : 85),
      riskLevel: bidder?.riskLevel || (decision === 'QUALIFIED' ? 'LOW' : 'HIGH'),
      status: decision === 'QUALIFIED' ? 'VERIFIED' : 'DISQUALIFIED',
      decisionDate: formattedDate,
      officerName: currentOfficer.name,
      department: tender?.department || currentOfficer.department,
      notes: notes || (decision === 'QUALIFIED' ? 'Verified by Officer.' : 'Disqualified by Officer.'),
    };

    setOutcomes(prev => {
      const filtered = prev.filter(o => !(o.tenderId === tenderId && o.bidderId === bidderId));
      return [newOutcome, ...filtered];
    });

    return newOutcome;
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <ProcureContext.Provider
      value={{
        language,
        setLanguage,
        t,
        currentOfficer,
        setCurrentOfficer,
        registeredOfficers,
        isAuthenticated,
        login,
        registerOfficer,
        logout,
        tenders,
        scopedTenders,
        biddersByTender,
        biddersLoading,
        biddersError,
        fetchBiddersForTender,
        fetchBidderById,
        outcomes,
        scopedOutcomes,
        auditLogs,
        notifications,
        isAuthorizedTender,
        isAuthorizedBidder,
        getTender,
        getBidder,
        recordOfficerDecision,
        recordVerifyOrDisqualify,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        globalSearchQuery,
        setGlobalSearchQuery,
      }}
    >
      {children}
    </ProcureContext.Provider>
  );
};

export const useProcure = () => {
  const context = useContext(ProcureContext);
  if (!context) {
    throw new Error('useProcure must be used within a ProcureProvider');
  }
  return context;
};
