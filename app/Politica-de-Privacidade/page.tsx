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

const PoliticaDePrivacidadePage = () => {
  const pdfFile = "/doc/Politica-de-Uso-de-Dados.pdf";

  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1 px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-semibold tracking-tight text-center mb-8 text-foreground animate-fadeInDown">
        Política de Privacidade
        </h1>
        <p className="text-center text-muted-foreground mb-8 animate-fadeIn">
          Leia atentamente a nossa política de privacidade antes de utilizar nossos serviços.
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
        
        <div className="mt-8 p-6 bg-card rounded-lg border border-border animate-fadeIn">
          <h2 className="text-xl font-semibold mb-4 text-foreground">Aceitação da Política de Privacidade</h2>
          <p className="text-muted-foreground">
            Ao utilizar nossos serviços, você concorda com os política de privacidade apresentados
            no documento acima. Certifique-se de ler e compreender todas as seções antes de prosseguir.
          </p>
        </div>
      </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  );
};


export default PoliticaDePrivacidadePage;