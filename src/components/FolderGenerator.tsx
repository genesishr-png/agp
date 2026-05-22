import React, { useState, useEffect } from 'react';
import { ArrowLeft, Loader2, FolderPlus } from 'lucide-react';
import { generateContractCode, LAWYERS, getClients, Client } from '../lib/logic';
import { createLegalFolders } from '../lib/folderUtils';
import { useToast } from './Toast';
import { GLOSSARIO_DATA, GlossaryItem } from '../lib/glossary';

interface FolderGeneratorProps {
    onBack: () => void;
}

export default function FolderGenerator({ onBack }: FolderGeneratorProps) {
    const { showToast } = useToast();
    const [clients, setClients] = useState<Client[]>([]);
    const [clientName, setClientName] = useState('');
    const [selectedArea, setSelectedArea] = useState('Cível');
    const [selectedItem, setSelectedItem] = useState<GlossaryItem | null>(
        GLOSSARIO_DATA.find(item => item.sigla === 'CIV_IND') || GLOSSARIO_DATA[0]
    );
    const [lawyerId, setLawyerId] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        getClients().then(setClients);
    }, []);

    // Get unique areas from glossary
    const areas = Array.from(new Set(GLOSSARIO_DATA.map(item => item.area)));

    // Filtered items based on selected area
    const filteredItems = GLOSSARIO_DATA.filter(item => item.area === selectedArea);

    const handleAreaChange = (area: string) => {
        setSelectedArea(area);
        const items = GLOSSARIO_DATA.filter(item => item.area === area);
        if (items.length > 0) {
            setSelectedItem(items[0]);
        } else {
            setSelectedItem(null);
        }
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedItem) {
            showToast('Selecione uma matéria válida', 'error');
            return;
        }

        setLoading(true);
        const matter = selectedItem.sigla;

        try {
            const { clientCode, contractNumber, caseSequence } = await generateContractCode(clientName, lawyerId, matter);

            const selectedLawyer = LAWYERS.find(l => l.id === lawyerId);
            const responsibleName = selectedLawyer ? selectedLawyer.name : 'ADVOGADO';

            const result = await createLegalFolders(
                clientName,
                clientCode,
                caseSequence,
                matter,
                responsibleName,
                contractNumber
            );

            showToast(result.message, 'success');
        } catch (err: any) {
            console.error(err);
            showToast(`Erro: ${err.message || 'Falha desconhecida. Verifique a conexão.'}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center p-4 relative font-sans">
            {/* Background */}
            <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px]"></div>
            </div>

            <div className="w-full max-w-md relative z-10">
                <button onClick={onBack} className="flex items-center text-slate-400 hover:text-white mb-6 transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Voltar ao Início
                </button>

                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700 p-8 rounded-2xl shadow-2xl">
                    <div className="text-center mb-8">
                        <div className="inline-flex p-3 bg-blue-500/10 rounded-xl mb-4 text-blue-400">
                            <FolderPlus className="w-8 h-8" />
                        </div>
                        <h2 className="text-2xl font-bold">GERADOR</h2>
                        <p className="text-xs text-slate-500 mt-2">Inteligência Nexus</p>
                    </div>

                    <form onSubmit={handleGenerate} className="space-y-5">
                        <div>
                            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Cliente</label>
                            <input
                                type="text"
                                required
                                value={clientName}
                                onChange={e => setClientName(e.target.value)}
                                list="clients-list"
                                className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                                placeholder="Digite ou selecione o cliente..."
                                autoComplete="off"
                            />
                            <datalist id="clients-list">
                                {clients.map(c => (
                                    <option key={c.id} value={c.name} />
                                ))}
                            </datalist>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Área</label>
                                <select
                                    required
                                    value={selectedArea}
                                    onChange={e => handleAreaChange(e.target.value)}
                                    className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-3 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
                                >
                                    {areas.map(area => (
                                        <option key={area} value={area}>{area}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Matéria</label>
                                <select
                                    required
                                    value={selectedItem?.sigla || ''}
                                    onChange={e => setSelectedItem(GLOSSARIO_DATA.find(item => item.sigla === e.target.value) || null)}
                                    className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-3 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
                                >
                                    {filteredItems.map(item => (
                                        <option key={item.id} value={item.sigla}>
                                            {item.termo} ({item.sigla})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {selectedItem && (
                            <div className="bg-slate-900/40 border border-slate-800 rounded-lg p-3 text-xxs text-slate-400">
                                <span className="font-semibold text-slate-300 block mb-1">Descrição do Termo:</span>
                                {selectedItem.desc}
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Advogado Responsável</label>
                            <select
                                required
                                value={lawyerId}
                                onChange={e => setLawyerId(e.target.value)}
                                className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
                            >
                                <option value="" disabled>Selecione...</option>
                                {LAWYERS.map(lawyer => (
                                    <option key={lawyer.id} value={lawyer.id}>{lawyer.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="py-2">
                            <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-lg p-4 text-center">
                                <span className="text-xs text-slate-500 block mb-2">Estrutura Automática</span>
                                <div className="text-sm font-mono text-slate-300">
                                    📁 <span className="text-blue-400">CLIENTE_[Cod]</span>
                                    <br />
                                    &nbsp;&nbsp;└── 📁 <span className="text-pink-400 text-xs">[AutoNº]_{selectedItem?.sigla || 'MATERIA'}_ADV_[NEXUS]</span>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all transform hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" /> Gerando &amp; Salvando...
                                </>
                            ) : (
                                'Registrar e Criar Pastas'
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
