import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProcureProvider } from './context/ProcureContext';
import { AssistantProvider } from './context/AssistantContext';
import { AppShell } from './components/layout/AppShell';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Tenders } from './pages/Tenders';
import { BidderEvaluation } from './pages/BidderEvaluation';
import { RiskScore } from './pages/RiskScore';
import { ComplianceMatrix } from './pages/ComplianceMatrix';
import { Stats } from './pages/Stats';

export const App: React.FC = () => {
  return (
    <ProcureProvider>
      <BrowserRouter>
        <AssistantProvider>
          <Routes>
            {/* Public / Auth */}
            <Route path="/login" element={<Login />} />

            {/* Authenticated Application Shell */}
            <Route path="/app" element={<AppShell />}>
              {/* Dashboard */}
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />

              {/* Page I: Tender Registry */}
              <Route path="tenders" element={<Tenders />} />

              {/* Page II: Bidders List */}
              <Route path="tenders/:tenderId/bidders" element={<BidderEvaluation />} />
              <Route path="tenders/:tenderId" element={<Navigate to="bidders" replace />} />

              {/* Page III: Risk Score & AI Summary */}
              <Route
                path="tenders/:tenderId/bidders/:bidderId/risk-score"
                element={<RiskScore />}
              />
              <Route
                path="tenders/:tenderId/bidders/:bidderId"
                element={<RiskScore />}
              />

              {/* Page IV: Comparison Matrix (Outcomes Log) */}
              <Route path="matrix" element={<ComplianceMatrix />} />
              <Route path="tenders/:tenderId/matrix" element={<ComplianceMatrix />} />
              <Route path="tenders/:tenderId/compliance-matrix" element={<ComplianceMatrix />} />

              {/* Stats Page (Ministry Evaluation Analytics) */}
              <Route path="stats" element={<Stats />} />
            </Route>

            {/* Root & Fallback Redirects */}
            <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </AssistantProvider>
      </BrowserRouter>
    </ProcureProvider>
  );
};

export default App;
