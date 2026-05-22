// Helper utility to load pdfjs-dist via CDN dynamically and extract text from PDF files client-side.

let isPdfJsLoading = false;
let pdfJsLoadedPromise: Promise<any> | null = null;

// Dynamically load PDF.js library from CDN
function loadPdfJs(): Promise<any> {
    if ((window as any).pdfjsLib) {
        return Promise.resolve((window as any).pdfjsLib);
    }
    if (pdfJsLoadedPromise) {
        return pdfJsLoadedPromise;
    }

    isPdfJsLoading = true;
    pdfJsLoadedPromise = new Promise((resolve, reject) => {
        // Create script tag for pdf.js
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        script.async = true;
        script.onload = () => {
            const pdfjsLib = (window as any).pdfjsLib;
            if (pdfjsLib) {
                // Configure worker path
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                resolve(pdfjsLib);
            } else {
                reject(new Error('PDF.js library not found on window object after script load.'));
            }
        };
        script.onerror = () => {
            reject(new Error('Failed to load PDF.js script from CDN.'));
        };
        document.head.appendChild(script);
    });

    return pdfJsLoadedPromise;
}

/**
 * Extracts text from a PDF file.
 * @param file The PDF File object from a file input
 * @param onProgress Callback function to track progress (0 to 100)
 */
export async function extractTextFromPdf(
    file: File,
    onProgress?: (progress: number) => void
): Promise<string> {
    try {
        if (onProgress) onProgress(5);
        const pdfjsLib = await loadPdfJs();
        if (onProgress) onProgress(15);

        // Read file as ArrayBuffer
        const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as ArrayBuffer);
            reader.onerror = () => reject(new Error('Error reading PDF file.'));
            reader.readAsArrayBuffer(file);
        });

        if (onProgress) onProgress(30);

        // Load document
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
        const pdf = await loadingTask.promise;
        const totalPages = pdf.numPages;

        let fullText = '';
        
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            
            // Reconstruct page text
            const pageText = textContent.items
                .map((item: any) => item.str)
                .join(' ');
            
            fullText += `--- PÁGINA ${pageNum} ---\n${pageText}\n\n`;
            
            if (onProgress) {
                // Scale remaining progress from 30% to 95%
                const progressPct = 30 + Math.round((pageNum / totalPages) * 65);
                onProgress(progressPct);
            }
        }

        if (onProgress) onProgress(100);
        return fullText.trim();
    } catch (error) {
        console.error('Error extracting PDF text:', error);
        throw new Error('Falha ao ler o PDF: ' + (error instanceof Error ? error.message : String(error)));
    }
}
