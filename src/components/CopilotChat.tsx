import React, { useState, useEffect, useRef } from 'react';
import { 
    ArrowLeft, Send, UploadCloud, FileText, Sparkles, 
    Trash2, Key, Check, Loader2, AlertCircle, Eye, 
    MessageSquare, BookOpen, User, Scale, ShieldAlert, X
} from 'lucide-react';
import { 
    Contract, searchContracts, getCaseDocuments, addCaseDocument, 
    deleteCaseDocument, getCaseMessages, addCaseMessage, clearCaseMessages, 
    CaseDocument, CaseChatMessage, LAWYERS 
} from '../lib/logic';
import { getStoredApiKey, storeApiKey, sendQueryToGemini, ChatMessage } from '../lib/gemini';
import { extractTextFromPdf } from '../lib/pdfReader';

interface CopilotChatProps {
    onBack: () => void;
}

export default function CopilotChat({ onBack }: CopilotChatProps) {
    // API Key State
    const [apiKey, setApiKey] = useState(getStoredApiKey());
    const [showKeyInput, setShowKeyInput] = useState(false);
    const [keySaved, setKeySaved] = useState(false);

    // Cases (Contracts) State
    const [cases, setCases] = useState<Contract[]>([]);
    const [selectedCase, setSelectedCase] = useState<Contract | null>(null);
    const [caseSearchTerm, setCaseSearchTerm] = useState('');
    const [loadingCases, setLoadingCases] = useState(false);

    // Documents State
    const [documents, setDocuments] = useState<CaseDocument[]>([]);
    const [activeDocIds, setActiveDocIds] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    // Chat Messages State
    const [messages, setMessages] = useState<CaseChatMessage[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [generating, setGenerating] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    // Modal view for source document content
    const [viewingDoc, setViewingDoc] = useState<CaseDocument | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Load initial cases list
    useEffect(() => {
        setLoadingCases(true);
        searchContracts('', null)
            .then(res => {
                setCases(res.contracts);
                setLoadingCases(false);
            })
            .catch(err => {
                console.error(err);
                setLoadingCases(false);
            });
    }, []);

    // Load case specific documents and chat messages when case changes
    useEffect(() => {
        if (!selectedCase) {
            setDocuments([]);
            setMessages([]);
            setActiveDocIds([]);
            return;
        }

        const caseId = selectedCase.id;

        // Fetch docs
        getCaseDocuments(caseId).then(docs => {
            setDocuments(docs);
            // By default, activate all documents for context
            setActiveDocIds(docs.map(d => d.id));
        });

        // Fetch messages
        getCaseMessages(caseId).then(msgs => {
            setMessages(msgs);
        });

        // Reset error
        setErrorMessage('');
    }, [selectedCase]);

    // Scroll to bottom of chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, generating]);

    // Filter cases based on search term
    const filteredCases = cases.filter(c => 
        c.clientName.toLowerCase().includes(caseSearchTerm.toLowerCase()) ||
        c.fullCode.toLowerCase().includes(caseSearchTerm.toLowerCase())
    );

    const handleSaveKey = (e: React.FormEvent) => {
        e.preventDefault();
        storeApiKey(apiKey);
        setKeySaved(true);
        setTimeout(() => setKeySaved(false), 3000);
        setShowKeyInput(false);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !selectedCase) return;

        const file = files[0];
        setUploading(true);
        setUploadProgress(10);

        try {
            let content = '';
            
            if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
                content = await extractTextFromPdf(file, (p) => setUploadProgress(p));
            } else if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
                content = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        setUploadProgress(70);
                        resolve(reader.result as string);
                    };
                    reader.onerror = () => reject(new Error('Falha ao ler arquivo de texto.'));
                    reader.readAsText(file);
                });
                setUploadProgress(100);
            } else {
                throw new Error('Formato não suportado. Envie arquivos PDF ou Texto (.txt, .md).');
            }

            const docSizeKB = Math.round(content.length / 1024);
            if (docSizeKB > 800) {
                throw new Error('O arquivo excede o limite máximo de texto extraído suportado no Firestore (800KB).');
            }

            const newDoc = await addCaseDocument(
                selectedCase.id, 
                file.name, 
                content, 
                file.type || 'text/plain', 
                file.size
            );

            setDocuments(prev => [...prev, newDoc]);
            setActiveDocIds(prev => [...prev, newDoc.id]);
            setUploadProgress(100);
            
            // Clean input
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err: any) {
            console.error(err);
            alert(err.message || 'Erro no upload do arquivo.');
        } finally {
            setTimeout(() => {
                setUploading(false);
                setUploadProgress(0);
            }, 500);
        }
    };

    const handleDeleteDoc = async (docId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!selectedCase || !confirm('Tem certeza que deseja remover este documento da base de conhecimento do caso?')) return;

        try {
            await deleteCaseDocument(selectedCase.id, docId);
            setDocuments(prev => prev.filter(d => d.id !== docId));
            setActiveDocIds(prev => prev.filter(id => id !== docId));
        } catch (err) {
            console.error(err);
            alert('Falha ao deletar documento.');
        }
    };

    const toggleDocActive = (docId: string) => {
        if (activeDocIds.includes(docId)) {
            setActiveDocIds(prev => prev.filter(id => id !== docId));
        } else {
            setActiveDocIds(prev => [...prev, docId]);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputMessage.trim() || !selectedCase || generating) return;

        const userText = inputMessage.trim();
        setInputMessage('');
        setErrorMessage('');
        setGenerating(true);

        const caseId = selectedCase.id;

        try {
            // 1. Add user message locally and to Firestore
            const userMsg = await addCaseMessage(caseId, 'user', userText);
            setMessages(prev => [...prev, userMsg]);

            // 2. Prepare context documents that are marked as active
            const contextDocs = documents
                .filter(d => activeDocIds.includes(d.id))
                .map(d => ({
                    name: d.name,
                    content: d.content
                }));

            // 3. Prepare message history formatted for Gemini
            // We map 'user' -> 'user', and 'model' -> 'model'
            // We fetch the current messages state (already updated with the user message)
            const chatHistory: ChatMessage[] = [
                ...messages.map(m => ({ role: m.sender, text: m.text })),
                { role: 'user' as const, text: userText }
            ];

            // 4. Send request to Gemini API
            const aiResponse = await sendQueryToGemini(userText, chatHistory.slice(0, -1), contextDocs);

            // 5. Add AI response to Firestore and local state
            const aiMsg = await addCaseMessage(caseId, 'model', aiResponse);
            setMessages(prev => [...prev, aiMsg]);
        } catch (err: any) {
            console.error(err);
            setErrorMessage(err.message || 'Erro inesperado ao gerar resposta.');
        } finally {
            setGenerating(false);
        }
    };

    const handleClearChat = async () => {
        if (!selectedCase || !confirm('Deseja limpar todo o histórico de mensagens deste caso?')) return;
        
        try {
            await clearCaseMessages(selectedCase.id);
            setMessages([]);
        } catch (err) {
            console.error(err);
            alert('Falha ao limpar o chat.');
        }
    };

    const handleSourceClick = (docName: string) => {
        // Find document by name (case-insensitive and clean ext)
        const cleanName = docName.toLowerCase().replace(/\.(pdf|txt|md|docx)$/, '');
        const found = documents.find(d => 
            d.name.toLowerCase().replace(/\.(pdf|txt|md|docx)$/, '').includes(cleanName) ||
            cleanName.includes(d.name.toLowerCase().replace(/\.(pdf|txt|md|docx)$/, ''))
        );
        if (found) {
            setViewingDoc(found);
        } else {
            alert(`Documento "${docName}" não está carregado neste caso.`);
        }
    };

    const handleQuickPrompt = (promptText: string) => {
        setInputMessage(promptText);
    };

    // Helper to render Markdown and document source links dynamically
    const renderMessageContent = (text: string) => {
        const lines = text.split('\n');
        return lines.map((line, lineIdx) => {
            if (line.startsWith('### ')) {
                return <h4 key={lineIdx} className="text-sm font-bold text-blue-400 mt-4 mb-2">{line.slice(4)}</h4>;
            }
            if (line.startsWith('## ')) {
                return <h3 key={lineIdx} className="text-base font-extrabold text-blue-300 mt-5 mb-3">{line.slice(3)}</h3>;
            }
            if (line.startsWith('# ')) {
                return <h2 key={lineIdx} className="text-lg font-black text-white mt-6 mb-4">{line.slice(2)}</h2>;
            }
            if (line.startsWith('- ') || line.startsWith('* ')) {
                return (
                    <li key={lineIdx} className="list-disc list-inside text-xs text-slate-300 ml-4 leading-relaxed my-1">
                        {parseInlineStyles(line.slice(2))}
                    </li>
                );
            }
            if (line.startsWith('> ')) {
                return (
                    <blockquote key={lineIdx} className="border-l-2 border-blue-500 bg-blue-950/20 px-4 py-2 my-3 text-xs italic text-slate-400 rounded-r-lg">
                        {parseInlineStyles(line.slice(2))}
                    </blockquote>
                );
            }
            if (line.trim() === '') {
                return <div key={lineIdx} className="h-2" />;
            }
            return (
                <p key={lineIdx} className="text-xs text-slate-300 leading-relaxed mb-2">
                    {parseInlineStyles(line)}
                </p>
            );
        });
    };

    const parseInlineStyles = (text: string) => {
        const parts = [];
        let currentIdx = 0;
        // Match **bold**, `code`, or [DocumentName.pdf]
        const regex = /(\*\*.*?\*\*|`.*?`|\[.*?\])/g;
        let match;

        while ((match = regex.exec(text)) !== null) {
            const matchStr = match[0];
            const matchIdx = match.index;

            if (matchIdx > currentIdx) {
                parts.push(text.slice(currentIdx, matchIdx));
            }

            if (matchStr.startsWith('**') && matchStr.endsWith('**')) {
                parts.push(<strong key={matchIdx} className="font-extrabold text-white">{matchStr.slice(2, -2)}</strong>);
            } else if (matchStr.startsWith('`') && matchStr.endsWith('`')) {
                parts.push(
                    <code key={matchIdx} className="bg-[#050511] px-1.5 py-0.5 rounded text-[10px] font-mono text-amber-400 border border-slate-800">
                        {matchStr.slice(1, -1)}
                    </code>
                );
            } else if (matchStr.startsWith('[') && matchStr.endsWith(']')) {
                const docName = matchStr.slice(1, -1);
                parts.push(
                    <span 
                        key={matchIdx} 
                        onClick={() => handleSourceClick(docName)}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-[10px] text-blue-400 font-semibold cursor-pointer transition-all select-none"
                    >
                        {docName}
                    </span>
                );
            }

            currentIdx = regex.lastIndex;
        }

        if (currentIdx < text.length) {
            parts.push(text.slice(currentIdx));
        }

        return parts.length > 0 ? parts : text;
    };

    // Quick starter suggestions
    const quickPrompts = [
        "Resuma as cláusulas principais e obrigações do contrato.",
        "Existe alguma cláusula abusiva, multa excessiva ou risco financeiro?",
        "Qual é o foro de eleição e as condições de rescisão do documento?",
        "Quais são os prazos de cumprimento ou vencimento mencionados?",
    ];

    const getLawyerName = (id: string) => {
        return LAWYERS.find(l => l.id === id)?.name || 'Advogado';
    };

    // Calculate overall selected context size
    const contextSizeKB = documents
        .filter(d => activeDocIds.includes(d.id))
        .reduce((sum, d) => sum + (d.content?.length || 0), 0) / 1024;

    return (
        <div className="min-h-screen bg-[#050511] text-white flex flex-col h-screen overflow-hidden font-sans relative">
            
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[150px]"></div>
            </div>

            {/* Header bar */}
            <header className="z-10 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-6 py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-slate-900 rounded-xl transition-colors text-slate-400 hover:text-white">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl text-white shadow-lg shadow-purple-500/10">
                            <Sparkles className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight">Nexus AI Copilot</h1>
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Análise de Documentos & RAG</p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setShowKeyInput(!showKeyInput)}
                        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-semibold tracking-wide transition-all ${
                            getStoredApiKey() 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                                : 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20'
                        }`}
                    >
                        <Key className="w-3.5 h-3.5" />
                        {getStoredApiKey() ? 'API Key Ativa' : 'Configurar API Key'}
                    </button>
                </div>
            </header>

            {/* Main view containing Sidebar and Chat area */}
            <div className="flex flex-1 overflow-hidden z-10">
                
                {/* 1. Sidebar (Cases & Documents panel) */}
                <aside className="w-80 bg-slate-950/40 border-r border-slate-800/80 flex flex-col shrink-0">
                    
                    {/* Case selector section */}
                    <div className="p-4 border-b border-slate-800/60 space-y-3">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Caso Jurídico Selecionado</label>
                        
                        <div className="relative">
                            <input 
                                type="text"
                                placeholder="Buscar caso / cliente..."
                                value={caseSearchTerm}
                                onChange={(e) => setCaseSearchTerm(e.target.value)}
                                className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-3 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                            />
                            {caseSearchTerm && (
                                <button onClick={() => setCaseSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>

                        {/* List of cases */}
                        <div className="max-h-36 overflow-y-auto space-y-1 bg-slate-950/60 border border-slate-800 rounded-lg p-1">
                            {loadingCases ? (
                                <div className="flex items-center justify-center py-4 text-slate-500 text-xxs gap-1.5">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Carregando casos...
                                </div>
                            ) : filteredCases.length > 0 ? (
                                filteredCases.map(c => (
                                    <button
                                        key={c.id}
                                        onClick={() => setSelectedCase(c)}
                                        className={`w-full text-left px-2.5 py-2 rounded-md text-xxs transition-all flex flex-col gap-0.5 ${
                                            selectedCase?.id === c.id
                                                ? 'bg-blue-600 text-white font-semibold'
                                                : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
                                        }`}
                                    >
                                        <span className="font-bold truncate">{c.clientName}</span>
                                        <div className="flex justify-between text-[9px] opacity-80">
                                            <span>{c.fullCode}</span>
                                            <span className="uppercase">{c.matter}</span>
                                        </div>
                                    </button>
                                ))
                            ) : (
                                <div className="text-center py-4 text-slate-600 text-xxs">Nenhum caso cadastrado.</div>
                            )}
                        </div>
                    </div>

                    {/* API Key configuration drawer */}
                    {showKeyInput && (
                        <div className="p-4 border-b border-slate-800/80 bg-slate-900/20 backdrop-blur">
                            <form onSubmit={handleSaveKey} className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chave API do Gemini</span>
                                    <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-[9px] text-blue-500 hover:underline">Obter chave</a>
                                </div>
                                <input
                                    type="password"
                                    placeholder="AIzaSy..."
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100 focus:outline-none focus:border-blue-500"
                                />
                                <div className="flex gap-2">
                                    <button 
                                        type="submit" 
                                        className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-1 text-xxs font-bold rounded"
                                    >
                                        Salvar Chave
                                    </button>
                                    <button 
                                        type="button" 
                                        onClick={() => setShowKeyInput(false)}
                                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 text-xxs font-bold rounded"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Documents List & Upload Section */}
                    <div className="flex-1 flex flex-col min-h-0 p-4">
                        <div className="flex items-center justify-between mb-3 shrink-0">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Base de Conhecimento</span>
                            {selectedCase && documents.length > 0 && (
                                <span className="text-[9px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                    {contextSizeKB.toFixed(1)} KB ativos
                                </span>
                            )}
                        </div>

                        {selectedCase ? (
                            <div className="flex-1 flex flex-col min-h-0">
                                {/* Upload button area */}
                                <div 
                                    onClick={() => !uploading && fileInputRef.current?.click()}
                                    className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition-all shrink-0 mb-4 flex flex-col items-center justify-center gap-1.5 ${
                                        uploading 
                                            ? 'border-blue-500 bg-blue-500/5 cursor-wait' 
                                            : 'border-slate-800 bg-slate-900/10 hover:bg-slate-900/30 hover:border-slate-700'
                                    }`}
                                >
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleFileUpload} 
                                        accept=".pdf,.txt,.md" 
                                        className="hidden"
                                        disabled={uploading}
                                    />
                                    {uploading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                                            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Extraindo texto... ({uploadProgress}%)</span>
                                        </>
                                    ) : (
                                        <>
                                            <UploadCloud className="w-5 h-5 text-slate-500" />
                                            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Carregar Documento</span>
                                            <span className="text-[9px] text-slate-600 block">PDF ou Texto (.txt, .md)</span>
                                        </>
                                    )}
                                </div>

                                {/* Files list */}
                                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                                    {documents.length > 0 ? (
                                        documents.map(doc => {
                                            const isActive = activeDocIds.includes(doc.id);
                                            return (
                                                <div 
                                                    key={doc.id}
                                                    onClick={() => toggleDocActive(doc.id)}
                                                    className={`group p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                                        isActive 
                                                            ? 'bg-slate-900/80 border-slate-700/80 shadow-md' 
                                                            : 'bg-slate-950/20 border-slate-900 text-slate-500'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <FileText className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-600'}`} />
                                                        <div className="min-w-0">
                                                            <p className={`text-xxs font-semibold truncate ${isActive ? 'text-slate-200' : 'text-slate-500'}`}>{doc.name}</p>
                                                            <span className="text-[9px] block text-slate-600 mt-0.5">
                                                                {Math.round(doc.size / 1024)} KB
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); setViewingDoc(doc); }}
                                                            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                                                            title="Visualizar Conteúdo"
                                                        >
                                                            <Eye className="w-3 h-3" />
                                                        </button>
                                                        <button 
                                                            onClick={(e) => handleDeleteDoc(doc.id, e)}
                                                            className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-rose-400"
                                                            title="Excluir"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-center p-4">
                                            <span className="text-2xl text-slate-700 mb-1">📂</span>
                                            <p className="text-xxs text-slate-500 font-medium">Nenhum documento indexado neste caso.</p>
                                            <p className="text-[9px] text-slate-600 mt-1">Carregue contratos, petições ou relatórios para indexar no RAG.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 border border-slate-900 rounded-xl">
                                <span className="text-xl">👈</span>
                                <p className="text-xxs text-slate-500 font-semibold mt-2 uppercase tracking-wide">Selecione um caso</p>
                                <p className="text-[9px] text-slate-600 mt-1 leading-relaxed">Para carregar ou indexar arquivos e interagir com o Copilot.</p>
                            </div>
                        )}
                    </div>
                </aside>

                {/* 2. Main Chat Area */}
                <main className="flex-1 flex flex-col min-w-0 bg-[#020208] relative">
                    {selectedCase ? (
                        <>
                            {/* Case detail strip */}
                            <div className="bg-slate-950/40 border-b border-slate-900 px-6 py-2.5 flex items-center justify-between shrink-0 z-10">
                                <div className="flex items-center gap-4 text-[10px]">
                                    <div className="flex items-center gap-1 text-slate-400">
                                        <User className="w-3.5 h-3.5 text-blue-400" />
                                        <span className="font-bold text-slate-200">{selectedCase.clientName}</span>
                                    </div>
                                    <div className="h-3 w-px bg-slate-800"></div>
                                    <div className="flex items-center gap-1 text-slate-400">
                                        <Scale className="w-3.5 h-3.5 text-purple-400" />
                                        <span>Matéria: <strong className="text-slate-200 uppercase">{selectedCase.matter}</strong></span>
                                    </div>
                                    <div className="h-3 w-px bg-slate-800"></div>
                                    <div className="flex items-center gap-1 text-slate-400">
                                        <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Resp: <strong className="text-slate-200">{getLawyerName(selectedCase.lawyerId)}</strong></span>
                                    </div>
                                </div>

                                {messages.length > 0 && (
                                    <button 
                                        onClick={handleClearChat}
                                        className="text-[9px] text-slate-500 hover:text-rose-400 uppercase tracking-widest font-bold flex items-center gap-1 transition-colors"
                                    >
                                        <Trash2 className="w-3 h-3" /> Limpar Chat
                                    </button>
                                )}
                            </div>

                            {/* Chat scrolling feed */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                {messages.length > 0 ? (
                                    messages.map((msg) => {
                                        const isAI = msg.sender === 'model';
                                        return (
                                            <div 
                                                key={msg.id}
                                                className={`flex gap-4 max-w-3xl animate-fade-in ${
                                                    isAI ? '' : 'ml-auto flex-row-reverse'
                                                }`}
                                            >
                                                {/* Avatar */}
                                                <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center shadow-lg ${
                                                    isAI 
                                                        ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white' 
                                                        : 'bg-slate-800 text-slate-300'
                                                }`}>
                                                    {isAI ? (
                                                        <Sparkles className="w-4 h-4" />
                                                    ) : (
                                                        <User className="w-4 h-4" />
                                                    )}
                                                </div>

                                                {/* Text Bubble */}
                                                <div className={`p-4 rounded-2xl border ${
                                                    isAI 
                                                        ? 'bg-slate-900/30 backdrop-blur border-slate-900 text-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.15)]' 
                                                        : 'bg-blue-600/10 border-blue-500/20 text-slate-100 shadow-lg shadow-blue-500/5'
                                                }`}>
                                                    {isAI ? (
                                                        <div className="space-y-1.5">
                                                            {renderMessageContent(msg.text)}
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    // Empty state: onboarding view with prompts suggestions
                                    <div className="h-full flex flex-col items-center justify-center max-w-xl mx-auto text-center space-y-6">
                                        <div className="p-4 bg-gradient-to-r from-blue-500/5 to-purple-500/5 border border-slate-800/80 rounded-3xl relative">
                                            <div className="absolute inset-0 bg-blue-500 blur-2xl opacity-10 rounded-full"></div>
                                            <Sparkles className="w-12 h-12 text-blue-400 mx-auto relative z-10 animate-pulse" />
                                        </div>

                                        <div className="space-y-2">
                                            <h3 className="text-xl font-bold">Assistente Jurídico Pronto</h3>
                                            <p className="text-xs text-slate-400 leading-relaxed">
                                                Interaja com a inteligência artificial da suite para fazer consultas sobre os contratos e documentos deste caso. O sistema já está integrado com o banco de dados.
                                            </p>
                                        </div>

                                        {documents.length > 0 ? (
                                            <div className="space-y-3 w-full">
                                                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Sugestões de Perguntas Rápidas</span>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {quickPrompts.map((promptText, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => handleQuickPrompt(promptText)}
                                                            className="text-left p-3.5 bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-blue-500/40 rounded-xl text-xxs text-slate-400 hover:text-slate-200 transition-all leading-relaxed"
                                                        >
                                                            {promptText}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl max-w-md">
                                                <div className="flex gap-2 text-amber-500 items-start text-left">
                                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                                    <div>
                                                        <p className="text-xxs font-bold uppercase tracking-wider">Aviso de contexto</p>
                                                        <p className="text-[10px] text-slate-400 leading-relaxed mt-1">
                                                            Nenhum documento está associado a este caso. Você ainda pode usar o chat para tirar dúvidas jurídicas de caráter geral, mas para uma análise precisa, carregue um PDF ou documento de texto na barra lateral esquerda.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Typing indicator loader */}
                                {generating && (
                                    <div className="flex gap-4 max-w-3xl">
                                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shrink-0 flex items-center justify-center shadow-lg">
                                            <Sparkles className="w-4 h-4 animate-spin" />
                                        </div>
                                        <div className="p-4 rounded-2xl border border-slate-900 bg-slate-900/30 backdrop-blur text-slate-400 text-xxs flex items-center gap-2">
                                            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                                            <span>Nexus Copilot está analisando e formulando resposta baseada em {documents.filter(d => activeDocIds.includes(d.id)).length} documentos...</span>
                                        </div>
                                    </div>
                                )}

                                {/* Error alert message bubble */}
                                {errorMessage && (
                                    <div className="flex gap-4 max-w-3xl ml-12">
                                        <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-400 text-xxs flex items-start gap-2.5">
                                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">Ocorreu um Erro</p>
                                                <p className="text-slate-400 leading-relaxed mt-0.5">{errorMessage}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div ref={messagesEndRef} />
                            </div>

                            {/* Chat input form container */}
                            <div className="p-6 bg-slate-950/20 border-t border-slate-900/80 shrink-0">
                                <form onSubmit={handleSendMessage} className="relative flex items-center">
                                    <input
                                        type="text"
                                        value={inputMessage}
                                        onChange={(e) => setInputMessage(e.target.value)}
                                        disabled={generating || !getStoredApiKey()}
                                        placeholder={
                                            !getStoredApiKey() 
                                                ? "Insira sua API Key na barra superior antes de enviar mensagens..." 
                                                : "Digite uma pergunta sobre o caso ou documentos..."
                                        }
                                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-4 pr-12 py-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                                    />
                                    <button
                                        type="submit"
                                        disabled={generating || !inputMessage.trim() || !getStoredApiKey()}
                                        className="absolute right-3.5 p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto space-y-4">
                            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-3xl">
                                <MessageSquare className="w-10 h-10 text-slate-600" />
                            </div>
                            <h3 className="text-lg font-bold">Nenhum Caso Ativo</h3>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Selecione um caso na barra lateral para carregar a base de documentos correspondente e iniciar a consulta de RAG jurídica.
                            </p>
                        </div>
                    )}
                </main>
            </div>

            {/* 3. Modal visualizer for document full text (citations view) */}
            {viewingDoc && (
                <div className="fixed inset-0 z-50 bg-[#000]/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden">
                        
                        {/* Modal Header */}
                        <header className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5 text-blue-400">
                                <FileText className="w-5 h-5" />
                                <div>
                                    <h3 className="font-bold text-sm text-white">{viewingDoc.name}</h3>
                                    <span className="text-[9px] block text-slate-500">Tamanho: {Math.round(viewingDoc.size / 1024)} KB &bull; Indexado via client-side</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => setViewingDoc(null)} 
                                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </header>

                        {/* Modal Text Content Scroll Area */}
                        <div className="flex-1 p-6 overflow-y-auto bg-slate-950 font-mono text-slate-300 text-xxs whitespace-pre-wrap leading-relaxed">
                            {viewingDoc.content}
                        </div>

                        {/* Modal Footer */}
                        <footer className="px-6 py-3 border-t border-slate-800/80 bg-slate-900/60 flex justify-end shrink-0">
                            <button 
                                onClick={() => setViewingDoc(null)}
                                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
                            >
                                Fechar Visualizador
                            </button>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    );
}
