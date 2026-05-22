// Gemini REST API client utility using native fetch.
// This avoids external SDK dependency issues, making compilation faster and 100% error-free.

export function getStoredApiKey(): string {
    const localKey = localStorage.getItem('NEXUS_GEMINI_API_KEY');
    if (localKey && localKey.trim()) {
        return localKey.trim();
    }
    return (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
}

export function storeApiKey(key: string): void {
    if (key && key.trim()) {
        localStorage.setItem('NEXUS_GEMINI_API_KEY', key.trim());
    } else {
        localStorage.removeItem('NEXUS_GEMINI_API_KEY');
    }
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

export interface DocumentContext {
    name: string;
    content: string;
}

/**
 * Sends a query to the Gemini API using active documents as context and including chat history via REST API.
 */
export async function sendQueryToGemini(
    query: string,
    history: ChatMessage[],
    documents: DocumentContext[]
): Promise<string> {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
        throw new Error('Chave de API do Gemini não configurada. Por favor, configure sua API Key no painel lateral.');
    }

    try {
        // 1. Build system instructions
        let systemInstructions = `Você é o Nexus AI Copilot, o assistente jurídico de inteligência artificial de última geração integrado à Legal Suite Enterprise. 
Seu principal papel é auxiliar advogados a analisar informações, extrair cláusulas, identificar riscos e resumir fatos jurídicos.

DIRETRIZES DE COMPORTAMENTO:
- Seja extremamente preciso, objetivo, analítico e formal.
- Fundamente as respostas diretamente nos documentos do caso fornecidos abaixo.
- Sempre que citar uma cláusula, valor, data ou fato que esteja em um documento, aponte a origem. Exemplo: "Conforme Cláusula 4.1 do Contrato Social...".
- Ao final da resposta, liste os documentos que serviram de base para a resposta no formato: "Documentos consultados: [Nome_do_Documento.pdf]".
- Se uma informação não puder ser confirmada através dos documentos fornecidos ou pelo contexto geral do caso, diga de forma honesta que a informação não consta na base de documentos carregada. Nunca invente dados jurídicos ou fatos do caso.
- Utilize formatação Markdown rica (tabelas para comparações, negrito para ênfase, listas ordenadas para passos, blocos de citação para trechos do documento).

`;

        if (documents.length > 0) {
            systemInstructions += `\n--- INÍCIO DA BASE DE DOCUMENTOS DO CASO ---\n`;
            documents.forEach((doc, idx) => {
                systemInstructions += `\n[DOCUMENTO ${idx + 1}]: Nome: "${doc.name}"\nCONTEÚDO:\n${doc.content}\n----------------------------------------\n`;
            });
            systemInstructions += `\n--- FIM DA BASE DE DOCUMENTOS DO CASO ---\n\nUse os documentos acima para embasar suas respostas.`;
        } else {
            systemInstructions += `\nNota: Nenhum documento do caso foi indexado no contexto no momento. Responda com base no seu conhecimento jurídico geral, mas alerte o usuário se faltarem documentos para responder com precisão.`;
        }

        // 2. Prepare contents payload structure for REST API
        // Format history to match Gemini API expectatives
        const contents = history.map(msg => ({
            role: msg.role === 'model' ? 'model' : 'user',
            parts: [{ text: msg.text }]
        }));

        // Append the current query
        contents.push({
            role: 'user',
            parts: [{ text: query }]
        });

        // 3. Perform REST call
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: contents,
                    systemInstruction: {
                        parts: [{ text: systemInstructions }]
                    },
                    generationConfig: {
                        temperature: 0.1,
                        topP: 0.95,
                        maxOutputTokens: 2048
                    }
                })
            }
        );

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errDetail = errData.error?.message || `HTTP ${response.status}`;
            throw new Error(errDetail);
        }

        const data = await response.json();
        const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!responseText) {
            throw new Error('Nenhuma resposta de texto retornada pelo modelo Gemini.');
        }

        return responseText;
    } catch (error) {
        console.error('Error calling Gemini REST API:', error);
        const errMsg = error instanceof Error ? error.message : String(error);
        if (errMsg.includes('API key not valid') || errMsg.includes('API_KEY_INVALID') || errMsg.includes('key is invalid')) {
            throw new Error('Chave de API inválida. Por favor, verifique se sua chave do Gemini foi digitada corretamente.');
        }
        throw new Error(`Erro na chamada da IA: ${errMsg}`);
    }
}
