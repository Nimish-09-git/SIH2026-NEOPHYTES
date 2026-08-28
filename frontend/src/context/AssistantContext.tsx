import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useProcure } from './ProcureContext';
import { ChatMessage, AssistantContextPayload } from '../types/assistant';
import { sendChatMessage } from '../lib/assistant';

interface AssistantContextType {
  isAssistantOpen: boolean;
  openAssistant: (initialPrompt?: string) => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
  messages: ChatMessage[];
  sendMessage: (text: string) => Promise<void>;
  isGenerating: boolean;
  error: string | null;
  clearMessages: () => void;
  retryLastMessage: () => void;
  contextPayload: AssistantContextPayload;
}

const AssistantContext = createContext<AssistantContextType | undefined>(undefined);

const getInitialGreeting = (lang: string, dept: string): ChatMessage => {
  if (lang === 'hi') {
    return {
      id: 'msg-init',
      role: 'assistant',
      content: `👋 **ProcureAI एआई सहायक में आपका स्वागत है।**\n\nमैं आपका आधिकारिक खरीद निर्णय-सहायता सहायक हूँ, जो **${dept}** के मूल्यांकन रिकॉर्ड्स पर आधारित है। आप मुझसे पूछ सकते हैं:\n\n- **सक्रिय बोलीदाता का अनुपालन सारांश एवं निष्कर्ष**\n- **अनुपलब्ध / लंबित अनिवार्य दस्तावेज़ों की जांच**\n- **GFR 2017 एवं GeM खरीद नीतियों की व्याख्या**\n- **मूल्यांकन प्रक्रिया मार्गदर्शन** (एआई सहायता करता है, अधिकारी निर्णय लेते हैं)\n\n*आज आप क्या सत्यापित करना चाहेंगे?*`,
      timestamp: 'Just now',
    };
  }
  if (lang === 'mr') {
    return {
      id: 'msg-init',
      role: 'assistant',
      content: `👋 **ProcureAI एआय सहाय्यक मध्ये आपले स्वागत आहे.**\n\nमी आपला अधिकृत खरेदी निर्णय-सहाय्यक आहे, जो **${dept}** च्या मूल्यांकन नोंदींवर आधारित आहे. आपण मला विचारू शकता:\n\n- **सक्रिय बोलीदाराचा अनुपालन सारांश व निष्कर्ष**\n- **प्रलंबित अनिवार्य कागदपत्रांची तपासणी**\n- **GFR 2017 व GeM खरेदी नियमांचे स्पष्टीकरण**\n- **मूल्यांकन कार्यप्रणाली मार्गदर्शन** (एआय साहाय्य करतो, अधिकारी निर्णय घेतात)\n\n*आज आपण काय पडताळू इच्छिता?*`,
      timestamp: 'Just now',
    };
  }
  return {
    id: 'msg-init',
    role: 'assistant',
    content: `👋 **Welcome to ProcureAI Assistant.**\n\nI am your official AI decision-support copilot, grounded in your departmental evaluation records (**${dept}**). You can ask me to:\n\n- **Summarize compliance scores & findings** for the active bidder\n- **Identify missing mandatory documents** or clause deviations\n- **Clarify GFR 2017 & GeM procurement policies**\n- **Guide evaluation workflows** (AI assists, Officer decides)\n\n*What would you like to verify today?*`,
    timestamp: 'Just now',
  };
};

export const AssistantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const { currentOfficer, tenders, biddersByTender, language } = useProcure();
  const location = useLocation();

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    getInitialGreeting(language, currentOfficer.department),
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update initial greeting if language changes and no user messages yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith('msg-init')) {
        return [getInitialGreeting(language, currentOfficer.department)];
      }
      return prev;
    });
  }, [language, currentOfficer.department]);

  // Robustly determine active tender and bidder from current route pathname
  const tenderMatch = location.pathname.match(/\/tenders\/([^\/]+)/);
  const currentTenderId = tenderMatch ? tenderMatch[1] : undefined;

  const bidderMatch = location.pathname.match(/\/bidders\/([^\/]+)/);
  const currentBidderId = bidderMatch ? bidderMatch[1] : undefined;

  const activeTender = currentTenderId ? tenders.find((t) => t.id === currentTenderId) : undefined;
  const activeBidderList = currentTenderId ? biddersByTender[currentTenderId] || [] : [];
  const activeBidder = currentBidderId ? activeBidderList.find((b) => b.id === currentBidderId) : undefined;

  // Build real-time context payload dynamically based on route and open entity
  const contextPayload: AssistantContextPayload = useMemo(() => {
    const missingDocs: string[] = [];
    if (activeBidder?.documents) {
      activeBidder.documents.forEach((doc) => {
        if (doc.verificationStatus === 'FAILED' || doc.verificationStatus === 'NEEDS_REVIEW') {
          missingDocs.push(doc.title);
        }
      });
    }

    const discrepancies = activeBidder?.discrepancies?.map((d) => ({
      title: d.title,
      description: d.aiAssessment,
      severity: d.severity,
      clauseNumber: d.category,
    }));

    return {
      officerName: currentOfficer.name,
      officerDesignation: currentOfficer.designation,
      department: currentOfficer.department,
      employeeId: currentOfficer.employeeId,
      currentRoute: location.pathname,
      tenderId: activeTender?.id,
      gemTenderNo: activeTender?.gemTenderNo,
      tenderTitle: activeTender?.title,
      tenderEstimatedValue: activeTender?.estimatedValueINR,
      bidderId: activeBidder?.id,
      bidderName: activeBidder?.companyName,
      complianceScore: activeBidder?.complianceScore,
      riskLevel: activeBidder?.riskLevel,
      decisionStatus: activeBidder?.officerDecision,
      missingDocuments: missingDocs.length > 0 ? missingDocs : undefined,
      discrepancies: discrepancies && discrepancies.length > 0 ? discrepancies : undefined,
      language: language,
    };
  }, [currentOfficer, location.pathname, activeTender, activeBidder, language]);

  const openAssistant = useCallback((initialPrompt?: string) => {
    setIsAssistantOpen(true);
    if (initialPrompt && initialPrompt.trim()) {
      sendMessage(initialPrompt);
    }
  }, []);

  const closeAssistant = useCallback(() => {
    setIsAssistantOpen(false);
  }, []);

  const toggleAssistant = useCallback(() => {
    setIsAssistantOpen((prev) => !prev);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([
      {
        ...getInitialGreeting(language, currentOfficer.department),
        id: `msg-init-${Date.now()}`,
      },
    ]);
    setError(null);
  }, [language, currentOfficer.department]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isGenerating) return;

    setError(null);

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setIsGenerating(true);

    try {
      const response = await sendChatMessage(newHistory, contextPayload);

      const assistantMessage: ChatMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: response.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: response.model,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: unknown) {
      console.error('[AssistantContext sendMessage Error]:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to retrieve response from AI Assistant.';
      setError(errorMsg);

      const fallbackError: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Assistance Notice:** ${errorMsg}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, fallbackError]);
    } finally {
      setIsGenerating(false);
    }
  };

  const retryLastMessage = useCallback(() => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      sendMessage(lastUserMsg.content);
    }
  }, [messages]);

  return (
    <AssistantContext.Provider
      value={{
        isAssistantOpen,
        openAssistant,
        closeAssistant,
        toggleAssistant,
        messages,
        sendMessage,
        isGenerating,
        error,
        clearMessages,
        retryLastMessage,
        contextPayload,
      }}
    >
      {children}
    </AssistantContext.Provider>
  );
};

export const useAssistant = (): AssistantContextType => {
  const context = useContext(AssistantContext);
  if (!context) {
    throw new Error('useAssistant must be used within an AssistantProvider');
  }
  return context;
};
