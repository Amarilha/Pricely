"use client";

import dynamic from 'next/dynamic';
import { TemaClaro } from '@/components/site/tema-claro';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';

// Use o iframe viewer como fallback ou opção principal
const PDFIframeViewer = dynamic(() => import('@/components/PDFIframeViewer'), {
  ssr: false,
  loading: () => <div className="text-foreground p-8 text-center">Carregando visualizador de PDF...</div>
});

const TermosDeUsoPage = () => {
  const pdfFile = "/doc/termos-de-uso.pdf";

  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1 px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-semibold tracking-tight text-center mb-8 text-foreground">
          Termos de Uso
        </h1>
        <p className="text-center text-muted-foreground mb-8">
          Leia atentamente nossos termos e condições antes de utilizar nossos serviços.
        </p>
        
      
        
        {/* Visualizador de PDF */}
        <div className="rounded-lg overflow-hidden">
          <PDFIframeViewer 
              file={pdfFile} 
              title="Termos de Uso" 
              className="h-[600px]" 
            />
        </div>
        
        {/* Fallback link */}
        <div className="mt-4 text-center">
          <a 
            href={pdfFile}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Abrir PDF em nova janela
          </a>
        </div>
        
        <div className="mt-8 rounded-3xl bg-card p-8">
          <h2 className="text-xl font-semibold mb-4 text-foreground">Aceitação dos Termos</h2>
          <p className="text-muted-foreground">
            Ao utilizar nossos serviços, você concorda com os termos e condições apresentados
            no documento acima. Certifique-se de ler e compreender todas as seções antes de prosseguir.
          </p>
        </div>
      </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  );
};

export default TermosDeUsoPage;