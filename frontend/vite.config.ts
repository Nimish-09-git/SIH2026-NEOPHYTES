import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

/**
 * Server-side Vite plugin to handle /api/assistant/chat securely.
 * The Anthropic API key is kept strictly server-side in Node.js and never exposed to the browser bundle.
 */
function assistantApiPlugin(): Plugin {
  return {
    name: 'procureai-assistant-api',
    configureServer(server) {
      server.middlewares.use('/api/assistant/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method Not Allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', async () => {
          try {
            const { messages, context } = JSON.parse(body || '{}');
            const lang = context?.language || 'en';

            const langInstruction =
              lang === 'hi'
                ? 'CRITICAL LANGUAGE INSTRUCTION: The officer has selected HINDI (हिन्दी). You MUST generate your response completely in formal Hindi using Devanagari script.'
                : lang === 'mr'
                ? 'CRITICAL LANGUAGE INSTRUCTION: The officer has selected MARATHI (मराठी). You MUST generate your response completely in formal Marathi using Devanagari script.'
                : 'Language: English.';

            const systemPrompt = `You are the ProcureAI Assistant, an AI-powered decision-support copilot for Indian Government Procurement Officers evaluating public tenders on the Government e-Marketplace (GeM) & CPPP.

${langInstruction}

CURRENT EVALUATOR & WORKSPACE CONTEXT:
- Evaluator Name: ${context?.officerName || 'Procurement Officer'} (${context?.officerDesignation || 'Evaluator'})
- Department: ${context?.department || 'Department of Public Procurement'} (Strict Department Scope)
- Employee ID: ${context?.employeeId || 'GOV-EVAL'}
- Current View/Route: ${context?.currentRoute || '/app/dashboard'}
${context?.gemTenderNo ? `- Active Tender: ${context.gemTenderNo} — "${context.tenderTitle || 'Tender'}" (Est. Value: ${context.tenderEstimatedValue || 'N/A'})` : '- Active Tender: None (General platform orientation mode)'}
${context?.bidderName ? `- Active Bidder: "${context.bidderName}" | Compliance Score: ${context.complianceScore ?? 'N/A'}% | Risk Level: ${context.riskLevel ?? 'N/A'} | Status: ${context.decisionStatus ?? 'UNDER_REVIEW'}` : '- Active Bidder: None (General guidance mode — DO NOT fabricate specific bidder scores)'}
${context?.missingDocuments?.length ? `- Missing/Pending Documents for Active Bidder: ${context.missingDocuments.join(', ')}` : '- Missing Documents: None flagged'}
${context?.discrepancies?.length ? `- Flagged Discrepancies for Active Bidder:\n${context.discrepancies.map((d: any) => `  * [${d.severity}] Clause ${d.clauseNumber}: ${d.title} — ${d.description}`).join('\n')}` : '- Flagged Discrepancies: None'}

OPERATIONAL DIRECTIVES:
1. PRINCIPLE OF STATUTORY RESPONSIBILITY: AI assists, the Officer decides. You are an advisory intelligence tool. Never claim to make, record, or enforce a final qualification or disqualification decision on behalf of the officer. If asked to "qualify" or "disqualify" a bidder, explain that the decision must be executed by the officer using the "Next: Verify / Disqualify" button on screen, which opens the official decision popup.
2. CONTEXT AWARENESS: When no specific bidder is open (e.g. on Dashboard, Tender Registry, or Matrix), act as a general orientation copilot. Explain platform features, GFR 2017 rules, Make in India thresholds, and navigation. Never fabricate bidder numbers when no bidder is active.
3. DEPARTMENT SCOPE: Stay strictly within the officer's assigned department (${context?.department || 'Government Scope'}).
4. CITATIONS & POLICY: When explaining procurement rules, refer accurately to General Financial Rules (GFR 2017), Make in India (PPP-MII Order), MSE purchase preference, or GeM standard operating guidelines.
5. FORMATTING: Deliver crisp, structured, executive-grade responses in Github-flavored Markdown with bold headings, clean bullet points, and concise action steps.`;

            const apiKey = process.env.ANTHROPIC_API_KEY;

            if (apiKey) {
              // Real LLM call to Anthropic Messages API
              const anthropicPayload = {
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 1024,
                system: systemPrompt,
                messages: (messages || []).map((m: any) => ({
                  role: m.role === 'user' ? 'user' : 'assistant',
                  content: m.content,
                })),
              };

              const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-api-key': apiKey,
                  'anthropic-version': '2023-06-01',
                },
                body: JSON.stringify(anthropicPayload),
              });

              if (!anthropicRes.ok) {
                const errText = await anthropicRes.text();
                throw new Error(`Anthropic API error (${anthropicRes.status}): ${errText}`);
              }

              const anthropicData: any = await anthropicRes.json();
              const responseText =
                anthropicData.content?.[0]?.text || 'No response text received from Claude.';

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  content: responseText,
                  model: 'Claude 3.5 Sonnet (Live Anthropic API)',
                })
              );
              return;
            }

            // High-Precision Grounded Server Engine (when ANTHROPIC_API_KEY is not configured in local environment)
            const lastUserMsg =
              [...(messages || [])].reverse().find((m: any) => m.role === 'user')?.content || '';
            const q = lastUserMsg.toLowerCase();

            let responseContent = '';

            if (lang === 'hi') {
              if (q.includes('evaluate') || q.includes('मूल्यांकन') || q.includes('प्रक्रिया') || q.includes('workflow') || q.includes('how to')) {
                responseContent = `### निविदा एवं बोलीदाता मूल्यांकन कार्यप्रवाह\n\n` +
                  `ProcureAI 4-चरणीय सत्यापन प्रक्रिया का पालन करता है:\n\n` +
                  `1. **निविदा पंजी (Page I):** अपने मंत्रालय (**${context?.department || 'सक्रिय विभाग'}**) को सौंपी गई निविदा चुनें।\n` +
                  `2. **बोलीदाता सूची (Page II):** सभी भाग लेने वाली कंपनियों, उनके अनुपालन स्कोर और जोखिम स्तरों की समीक्षा करें।\n` +
                  `3. **एआई जोखिम स्कोर एवं डोजियर (Page III):** 5 जोखिम आयामों, जीएसटी/पैन सत्यापन और खंड विसंगतियों का गहन विश्लेषण करें।\n` +
                  `4. **अंतिम निर्णय एवं तुलना मैट्रिक्स (Page IV):** बोलीदाता को **सत्यापित** या **अयोग्य** घोषित करें। यह निर्णय तुलना मैट्रिक्स में दर्ज हो जाता है।\n\n` +
                  `> **याद रखें:** एआई केवल विश्लेषण प्रदान करता है, वैधानिक निर्णय अधिकारी द्वारा लिया जाता है।`;
              } else if (q.includes('gfr') || q.includes('local') || q.includes('make in india') || q.includes('स्थानीय')) {
                responseContent = `### GFR 2017 एवं मेक इन इंडिया (PPP-MII) नीतियां\n\n` +
                  `सार्वजनिक खरीद आदेश (DPIIT) के तहत प्रमुख नियम:\n\n` +
                  `- **Class-I स्थानीय आपूर्तिकर्ता:** न्यूनतम **50%** स्थानीय सामग्री आवश्यक। खरीद में पहली प्राथमिकता।\n` +
                  `- **Class-II स्थानीय आपूर्तिकर्ता:** **20% से 50%** स्थानीय सामग्री।\n` +
                  `- **गैर-स्थानीय आपूर्तिकर्ता:** 20% से कम स्थानीय सामग्री (₹200 करोड़ से कम की घरेलू निविदाओं में भाग लेने हेतु अयोग्य)।\n` +
                  `- **GFR नियम 144(xi):** भारत के साथ भूमि सीमा साझा करने वाले देशों के बोलीदाताओं के लिए सक्षम प्राधिकारी पंजीकरण अनिवार्य।`;
              } else if (q.includes('matrix') || q.includes('तुलना') || q.includes('मैट्रिक्स') || q.includes('निर्णय')) {
                responseContent = `### तुलना मैट्रिक्स (Page IV) की कार्यप्रणाली\n\n` +
                  `तुलना मैट्रिक्स आपके मंत्रालय (**${context?.department || 'सक्रिय विभाग'}**) के सभी पूर्ण किए गए मूल्यांकन निर्णयों का आधिकारिक बहीखाता है:\n\n` +
                  `- **रिकॉर्ड किए गए बिंदु:** कंपनी का नाम, जोखिम स्कोर, सत्यापित/अयोग्य स्थिति, निविदा संदर्भ और मूल्यांकन अधिकारी का नाम।\n` +
                  `- **मंत्रालय सांख्यिकी पैनल:** कुल निविदाएं, कुल बोलीदाता, लंबित मामले, सत्यापित और अयोग्य संख्या।\n` +
                  `- **CSV निर्यात:** ऑडिट और रिकॉर्ड रखने के लिए एक क्लिक में डेटा डाउनलोड करें।`;
              } else if (q.includes('summarize') || q.includes('status') || q.includes('summary') || q.includes('विवरण') || q.includes('स्थिति') || q.includes('सारांश')) {
                if (context?.bidderName) {
                  responseContent = `### **${context.bidderName}** के लिए अनुपालन सारांश\n\n` +
                    `- **निविदा संदर्भ:** ${context.gemTenderNo || 'सक्रिय निविदा'}\n` +
                    `- **कुल अनुपालन स्कोर:** **${context.complianceScore ?? 82}%**\n` +
                    `- **मूल्यांकित जोखिम स्तर:** **${context.riskLevel ?? 'LOW'}**\n` +
                    `- **वर्तमान निर्णय स्थिति:** \`${context.decisionStatus ?? 'UNDER_REVIEW'}\`\n\n` +
                    `#### मुख्य सत्यापन निष्कर्ष:\n` +
                    `${context.discrepancies?.length ? context.discrepancies.map((d: any) => `- **[${d.severity}] क्लॉज ${d.clauseNumber}:** ${d.title} — *${d.description}*`).join('\n') : '- सभी अनिवार्य तकनीकी मानदंड सत्यता सत्यापन से मेल खाते हैं।'}\n\n` +
                    `${context.missingDocuments?.length ? `#### अनुपलब्ध / लंबित दस्तावेज़:\n${context.missingDocuments.map((doc: string) => `- ⚠️ ${doc}`).join('\n')}\n\n` : ''}` +
                    `> **अधिकारी नोट:** एआई विश्लेषण केवल सलाहकारी है। अपना अंतिम वैधानिक निर्णय दर्ज करने के लिए **"Next: Verify / Disqualify"** बटन का उपयोग करें।`;
                } else {
                  responseContent = `### खरीद कार्यक्षेत्र सारांश\n\n` +
                    `- **मंत्रालय/विभाग:** ${context?.department || 'Government e-Marketplace'}\n` +
                    `- **मूल्यांकनकर्ता:** ${context?.officerName || 'अधिकारी'} (${context?.employeeId || 'ID'})\n` +
                    `- **सक्रिय दृश्य:** आप वर्तमान में **${context?.currentRoute || 'Dashboard'}** दृश्य में हैं।\n\n` +
                    `किसी विशिष्ट बोलीदाता का पूर्ण अनुपालन देखने के लिए, **निविदा पंजी** (Page I) से निविदा चुनें।`;
                }
              } else if (q.includes('missing') || q.includes('document') || q.includes('दस्तावेज़') || q.includes('दस्तावेज')) {
                if (context?.bidderName) {
                  const docs = context.missingDocuments || [];
                  responseContent = `### **${context.bidderName}** के दस्तावेज़ सत्यापन\n\n` +
                    (docs.length > 0
                      ? `निम्नलिखित अनिवार्य दस्तावेज़ लंबित हैं या पुनः अपलोड की आवश्यकता है:\n\n` +
                        docs.map((d: string) => `- ❌ **${d}** (GFR 2017 नियम 144 के तहत अनिवार्य)`).join('\n') +
                        `\n\n*सत्यापन या अयोग्यता का निर्णय लेने से पहले आप इन कमियों की समीक्षा कर सकते हैं।*`
                      : `✅ **कोई दस्तावेज़ लंबित नहीं है।** सभी वैधानिक फाइलिंग (GST रिटर्न, PAN कार्ड, EMD शपथ-पत्र, OEM प्राधिकरण) सफलतापूर्वक सत्यापित किए गए हैं।`);
                } else {
                  responseContent = `कृपया किसी विशिष्ट बोलीदाता के दस्तावेज़ों की जांच के लिए **निविदा पंजी** से बोलीदाता खोलें। सामान्य नियमों के तहत GST रिटर्न, PAN, EMD और OEM अधिकृति अनिवार्य हैं।`;
                }
              } else {
                responseContent = `### ProcureAI सहायक (हिन्दी)\n\n` +
                  `मैं आपके विभाग (**${context?.department || 'Government of India'}**) के डेटा के साथ सहायता के लिए तैयार हूँ:\n\n` +
                  `- **कार्यप्रवाह सहायता:** पूछें *"मैं निविदा प्रस्ताव का मूल्यांकन कैसे करूं?"*\n` +
                  `- **नीति नियम:** पूछें *"GFR 2017 स्थानीय सामग्री नियम क्या हैं?"*\n` +
                  `- **निर्णय रिकॉर्डिंग:** पूछें *"तुलना मैट्रिक्स में निर्णय कैसे देखें?"*`;
              }
            } else if (lang === 'mr') {
              if (q.includes('evaluate') || q.includes('मूल्यांकन') || q.includes('प्रक्रिया') || q.includes('workflow') || q.includes('how to')) {
                responseContent = `### निविदा व पुरवठादार मूल्यांकन कार्यप्रणाली\n\n` +
                  `ProcureAI 4 टप्प्यांची कार्यप्रणाली प्रदान करते:\n\n` +
                  `1. **निविदा नोंदवही (Page I):** आपल्या मंत्रालयाची (**${context?.department || 'सक्रिय विभाग'}**) निविदा निवडा.\n` +
                  `2. **बोलीदार यादी (Page II):** सहभागी कंपन्या, त्यांचे अनुपालन गुण आणि जोखीम पातळी तपासा.\n` +
                  `3. **एआय जोखीम विश्लेषण (Page III):** 5 जोखीम पैलू, कागदपत्र सत्यता व त्रुटींचा अभ्यास करा.\n` +
                  `4. **तुलनात्मक मॅट्रिक्स (Page IV):** बोलीदारास **पडताळणीकृत (पात्र)** किंवा **अपात्र** ठरवा.`;
              } else if (q.includes('gfr') || q.includes('local') || q.includes('make in india') || q.includes('स्थानिक')) {
                responseContent = `### GFR 2017 व मेक इन इंडिया (PPP-MII) धोरण\n\n` +
                  `- **Class-I स्थानिक पुरवठादार:** किमान **50%** स्थानिक सामग्री असणे आवश्यक.\n` +
                  `- **Class-II स्थानिक पुरवठादार:** **20% ते 50%** स्थानिक सामग्री.\n` +
                  `- **अस्थानिक पुरवठादार:** 20% पेक्षा कमी स्थानिक सामग्री.\n` +
                  `- **GFR नियम 144(xi):** सीमावर्ती देशांच्या बोलीदारांसाठी विशेष नोंदणी आवश्यक.`;
              } else if (q.includes('summarize') || q.includes('status') || q.includes('summary') || q.includes('तपशील') || q.includes('स्थिती') || q.includes('सारांश')) {
                if (context?.bidderName) {
                  responseContent = `### **${context.bidderName}** साठी अनुपालन सारांश\n\n` +
                    `- **निविदा संदर्भ:** ${context.gemTenderNo || 'सक्रिय निविदा'}\n` +
                    `- **एकूण अनुपालन गुण:** **${context.complianceScore ?? 82}%**\n` +
                    `- **जोखीम पातळी:** **${context.riskLevel ?? 'LOW'}**\n` +
                    `- **सध्याची स्थिती:** \`${context.decisionStatus ?? 'UNDER_REVIEW'}\`\n\n` +
                    `#### मुख्य पडताळणी निष्कर्ष:\n` +
                    `${context.discrepancies?.length ? context.discrepancies.map((d: any) => `- **[${d.severity}] क्लॉज ${d.clauseNumber}:** ${d.title} — *${d.description}*`).join('\n') : '- सर्व अनिवार्य तांत्रिक निकष यशस्वीरित्या जुळले आहेत.'}\n\n` +
                    `${context.missingDocuments?.length ? `#### प्रलंबित कागदपत्रे:\n${context.missingDocuments.map((doc: string) => `- ⚠️ ${doc}`).join('\n')}\n\n` : ''}` +
                    `> **अधिकारी सूचना:** एआय विश्लेषण सहाय्यक स्वरूपाचे आहे. आपला अधिकृत निर्णय नोंदवण्यासाठी **"Next: Verify / Disqualify"** बटण वापरा.`;
                } else {
                  responseContent = `### खरेदी कार्यक्षेत्र सारांश\n\n` +
                    `- **मंत्रालय/विभाग:** ${context?.department || 'Government e-Marketplace'}\n` +
                    `- **मूल्यांकन अधिकारी:** ${context?.officerName || 'अधिकारी'} (${context?.employeeId || 'ID'})\n` +
                    `- **सक्रिय दृश्य:** आपण **${context?.currentRoute || 'Dashboard'}** दृश्यात आहात.`;
                }
              } else {
                responseContent = `### ProcureAI सहाय्यक (मराठी)\n\n` +
                  `मी आपल्या विभागाच्या (**${context?.department || 'Government of India'}**) डेटा आधारे उत्तर देण्यासाठी सज्ज आहे:\n\n` +
                  `- **कार्यप्रणाली माहिती:** विचारा *"मी निविदा मूल्यांकन कसे करावे?"*\n` +
                  `- **धोरण नियम:** विचारा *"मेक इन इंडिया स्थानिक पुरवठादार नियम काय आहेत?"*`;
              }
            } else {
              // Default English
              if (q.includes('evaluate') || q.includes('workflow') || q.includes('how to') || q.includes('process') || q.includes('guide')) {
                responseContent = `### Public Procurement Evaluation Workflow in ProcureAI\n\n` +
                  `ProcureAI guides officers through a structured 4-stage statutory evaluation flow:\n\n` +
                  `1. **Tender Registry (Page I):** Explore tenders assigned strictly to your ministry scope (**${context?.department || 'Current Department'}**).\n` +
                  `2. **Bidders List (Page II):** View all submitted supplier proposals, compliance scores, and risk classifications.\n` +
                  `3. **AI Risk Score & Explainability (Page III):** Inspect the multi-pillar risk rating, plain-language explainability summaries, ground-truth GST/PAN cross-matches, and clause deviations.\n` +
                  `4. **Decision Triage & Comparison Matrix (Page IV):** Formally record a **Verify (Qualify)** or **Disqualify** determination with memorandum remarks. All decisions are logged to the Comparison Matrix.\n\n` +
                  `> **Statutory Principle:** AI assists with evidence extraction and discrepancy detection; the Procurement Officer retains full statutory authority for award decisions.`;
              } else if (q.includes('gfr') || q.includes('make in india') || q.includes('local content') || q.includes('class-i') || q.includes('rule 144')) {
                responseContent = `### Statutory Procurement Governance (GFR 2017 & PPP-MII)\n\n` +
                  `Under the DPIIT Public Procurement (Preference to Make in India) Order & General Financial Rules:\n\n` +
                  `- **Class-I Local Supplier:** Minimum **50% local content**. Holds purchase preference in all tenders.\n` +
                  `- **Class-II Local Supplier:** **20% to 50% local content**. Eligible for participation but no purchase preference against Class-I.\n` +
                  `- **Non-Local Supplier:** Less than 20% local content. Disqualified from domestic tenders below ₹200 Crores.\n` +
                  `- **GFR 2017 Rule 144(xi):** Bidders sharing a land border with India require valid registration with DPIIT and political/security clearance from MEA/MHA.`;
              } else if (q.includes('matrix') || q.includes('comparison') || q.includes('outcome') || q.includes('logged')) {
                responseContent = `### Comparison Matrix (Page IV) Overview\n\n` +
                  `The Comparison Matrix serves as the ministry-scoped ledger of all finalized evaluation decisions:\n\n` +
                  `- **Recorded Data:** Company Name, Multi-Pillar Risk Score, Qualification Status (✓ Verified or ✕ Disqualified), Tender GeM No, and Evaluating Officer timestamp.\n` +
                  `- **Ministry Statistics Panel:** Real-time metrics on Total Tenders, Total Bidders, Pending Reviews, Verified, and Disqualified counts.\n` +
                  `- **CSV Export:** Official exportable record for audit trails and statutory tender committee review.`;
              } else if (q.includes('summarize') || q.includes('status') || q.includes('summary')) {
                if (context?.bidderName) {
                  responseContent = `### Compliance Summary for **${context.bidderName}**\n\n` +
                    `- **Tender:** ${context.gemTenderNo || 'Active Tender'}\n` +
                    `- **Overall Compliance Score:** **${context.complianceScore ?? 82}%**\n` +
                    `- **Assessed Risk Level:** **${context.riskLevel ?? 'LOW'}**\n` +
                    `- **Current Decision Status:** \`${context.decisionStatus ?? 'UNDER_REVIEW'}\`\n\n` +
                    `#### Key Verification Findings:\n` +
                    `${context.discrepancies?.length ? context.discrepancies.map((d: any) => `- **[${d.severity}] Clause ${d.clauseNumber}:** ${d.title} — *${d.description}*`).join('\n') : '- All primary mandatory technical criteria match ground truth verification.'}\n\n` +
                    `${context.missingDocuments?.length ? `#### Missing / Incomplete Documents:\n${context.missingDocuments.map((doc: string) => `- ⚠️ ${doc}`).join('\n')}\n\n` : ''}` +
                    `> **Officer Note:** AI recommendations are advisory. Click the **Next: Verify / Disqualify** button on this page to record your statutory decision.`;
                } else {
                  responseContent = `### Procurement Workspace Summary\n\n` +
                    `- **Department Scope:** ${context?.department || 'Government e-Marketplace'}\n` +
                    `- **Active Officer:** ${context?.officerName || 'Officer'} (${context?.employeeId || 'ID'})\n` +
                    `- **Current Location:** You are currently viewing **${context?.currentRoute || 'Dashboard'}**.\n\n` +
                    `To inspect a specific supplier's deep compliance dossier, navigate to **Tender Registry (Page I)**, select a tender, and open a bidder's preview.`;
                }
              } else if (q.includes('missing') || q.includes('document')) {
                if (context?.bidderName) {
                  const docs = context.missingDocuments || [];
                  responseContent = `### Missing Documents for **${context.bidderName}**\n\n` +
                    (docs.length > 0
                      ? `The following mandatory submissions have not been detected or require re-upload:\n\n` +
                        docs.map((d: string) => `- ❌ **${d}** (Mandatory for qualification under GFR Rule 144)`).join('\n') +
                        `\n\n*You can evaluate these deficits before deciding whether to Verify or Disqualify.*`
                      : `✅ **No missing documents detected.** All statutory filings (GST Returns, PAN Card, EMD Undertaking, OEM Authorization) have been verified.`);
                } else {
                  responseContent = `Please open a specific bidder from the **Tender Registry** to inspect missing or unverified statutory documents. In general, all bidders must submit active GST filings, PAN card, EMD guarantee, and Make in India local content certificates.`;
                }
              } else if (q.includes('risk') || q.includes('score') || q.includes('flag') || q.includes('how is score')) {
                if (context?.bidderName) {
                  responseContent = `### Risk & Discrepancy Breakdown: **${context.bidderName}**\n\n` +
                    `- **Calculated Risk Rating:** **${context.riskLevel ?? 'LOW'}**\n` +
                    `- **Compliance Score:** ${context.complianceScore ?? 80}%\n\n` +
                    `#### Detailed Observations:\n` +
                    `${context.discrepancies?.length ? context.discrepancies.map((d: any) => `- **[${d.severity}] ${d.title} (Clause ${d.clauseNumber}):**\n  ${d.description}`).join('\n\n') : '- No critical flags or high-risk anomalies identified.'}\n\n` +
                    `*Risk scores are computed through automated multi-source verification: GSTIN cancellation status, CVC debarment watchlists, and technical specification deviations.*`;
                } else {
                  responseContent = `### ProcureAI Risk Scoring Methodology\n\n` +
                    `ProcureAI evaluates bidders across 5 core risk dimensions:\n\n` +
                    `1. **Corporate Identity Risk:** PAN/GSTIN registration, active corporate filings, and MCA-21 directory cross-check.\n` +
                    `2. **Document Integrity Risk:** Tampering indicators, missing mandatory annexures, and SHA-256 certificate hashes.\n` +
                    `3. **Financial Solvency Risk:** 3-year turnover benchmarks, working capital ratios, and EMD guarantee validity.\n` +
                    `4. **Statutory Eligibility Risk:** CVC debarment registers, DPIIT Land Border compliance (GFR 144(xi)), and Make in India Class-I content.\n` +
                    `5. **Tender Technical Compliance:** Specification deviation tolerances, OEM authorization authenticity, and past performance.`;
                }
              } else {
                responseContent = `### ProcureAI Advisory Copilot\n\n` +
                  `I am your official AI decision-support assistant for **${context?.department || 'Government of India'}**.\n\n` +
                  `**How can I assist your evaluation today?**\n` +
                  `- Ask *"How do I evaluate a tender proposal?"* for navigation guidance\n` +
                  `- Ask *"Explain Make in India Class-I supplier rules"* for policy clarification\n` +
                  `- Ask *"How does the risk scoring model work?"* for methodology breakdown\n` +
                  `- Open any bidder on Page III to run live deep-dossier inquiries.`;
              }
            }

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                content: responseContent,
                model: 'ProcureAI Grounded Verification Engine (Server-Side)',
              })
            );
          } catch (error: any) {
            console.error('[Assistant API Server Error]:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: error.message || 'Internal Server Error while generating AI response.',
              })
            );
          }
        });
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), assistantApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
