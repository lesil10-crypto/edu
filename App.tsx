import React, { useState } from 'react';
import FileUpload from './components/FileUpload';
import ArticleRenderer from './components/ArticleRenderer';
import { convertPdfToImages } from './utils/pdfUtils';
import { analyzeNewspaperImages } from './services/geminiService';
import { NewspaperContent, ProcessingState } from './types';

const App: React.FC = () => {
  const [newspaperData, setNewspaperData] = useState<NewspaperContent | null>(null);
  const [sourceImages, setSourceImages] = useState<string[]>([]);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    status: 'idle',
    message: ''
  });

  const handleFileSelect = async (files: File[]) => {
    try {
      setNewspaperData(null);
      setSourceImages([]);
      
      const allImages: string[] = [];
      const totalFiles = files.length;

      // 1. Convert PDFs to Images (Process each file)
      for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        
        setProcessingState({
            status: 'converting_pdf',
            message: `PDF 변환 중 (${i + 1}/${totalFiles}): ${file.name}...`,
            progress: (i / totalFiles) * 50
        });

        const images = await convertPdfToImages(file, (current, total) => {
          const baseProgress = (i / totalFiles) * 50;
          const fileContribution = (current / total) * (50 / totalFiles);
          
          setProcessingState(prev => ({
            ...prev,
            message: `PDF 변환 중 (${i + 1}/${totalFiles}): ${file.name} (${current}/${total} 페이지)...`,
            progress: baseProgress + fileContribution
          }));
        });

        allImages.push(...images);
      }
      
      // Store images for rendering cropping
      setSourceImages(allImages);

      // 2. Analyze with Gemini
      setProcessingState({ status: 'analyzing_content', message: `총 ${allImages.length}개의 페이지에서 기사 및 사진 정보를 추출하고 있습니다...`, progress: 60 });
      
      const data = await analyzeNewspaperImages(allImages);

      setNewspaperData(data);
      setProcessingState({ status: 'complete', message: '완료!', progress: 100 });

    } catch (error) {
      console.error(error);
      setProcessingState({ 
        status: 'error', 
        message: '처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' 
      });
    }
  };

  const handleReset = () => {
    setNewspaperData(null);
    setSourceImages([]);
    setProcessingState({ status: 'idle', message: '' });
  };

  return (
    <div className="min-h-screen bg-gray-200 py-8 px-4 sm:px-6 lg:px-8 font-sans print:bg-white print:p-0">
      <div className="max-w-[1200px] mx-auto print:max-w-none">
        
        {/* App Header (Only visible when not viewing result) */}
        {!newspaperData && (
            <div className="text-center mb-10 print:hidden">
            <h1 className="text-4xl font-black text-gray-900 mb-2 font-serif-kr tracking-tight">
                NewsClipper AI
            </h1>
            <p className="text-gray-600 text-lg">
                신문 그대로, 디지털로 변환합니다.
            </p>
            </div>
        )}

        {/* Main Content Area */}
        <div className="transition-all duration-500 ease-in-out">
          {processingState.status === 'idle' && (
             <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl shadow-sm print:hidden">
                <FileUpload onFileSelect={handleFileSelect} />
                
                <div className="mt-8">
                  <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">사용 방법</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-center">
                      <span className="w-6 h-6 rounded-full bg-gray-800 text-white flex items-center justify-center text-xs font-bold mr-3">1</span>
                      신문 스크랩 PDF 파일(들)을 준비합니다.
                    </li>
                    <li className="flex items-center">
                      <span className="w-6 h-6 rounded-full bg-gray-800 text-white flex items-center justify-center text-xs font-bold mr-3">2</span>
                      AI가 기사 내용과 사진 위치를 자동으로 파악합니다.
                    </li>
                    <li className="flex items-center">
                      <span className="w-6 h-6 rounded-full bg-gray-800 text-white flex items-center justify-center text-xs font-bold mr-3">3</span>
                      사진이 포함된 깔끔한 신문 레이아웃으로 변환됩니다.
                    </li>
                  </ul>
                </div>
             </div>
          )}

          {(processingState.status === 'converting_pdf' || processingState.status === 'analyzing_content') && (
            <div className="max-w-xl mx-auto bg-white p-12 rounded-2xl shadow-sm text-center print:hidden">
               <div className="mb-6 relative w-20 h-20 mx-auto">
                  <div className="absolute inset-0 border-4 border-gray-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-gray-800 rounded-full border-t-transparent animate-spin"></div>
               </div>
               <h3 className="text-xl font-bold text-gray-900 mb-2">{processingState.message}</h3>
               <p className="text-gray-500 text-sm">기사가 많을수록 분석 시간이 소요됩니다.</p>
               
               {processingState.progress !== undefined && (
                 <div className="w-full bg-gray-200 rounded-full h-2.5 mt-6 overflow-hidden">
                   <div 
                      className="bg-gray-800 h-2.5 rounded-full transition-all duration-300 ease-out" 
                      style={{ width: `${processingState.progress}%` }}
                   ></div>
                 </div>
               )}
            </div>
          )}

          {processingState.status === 'error' && (
            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl shadow-sm text-center border-l-4 border-red-500 print:hidden">
              <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-lg font-bold text-gray-900 mb-2">오류 발생</h3>
              <p className="text-gray-600 mb-6">{processingState.message}</p>
              <button 
                onClick={handleReset}
                className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
              >
                다시 시도하기
              </button>
            </div>
          )}

          {newspaperData && (
            <div className="animate-fade-in-up">
              <div className="flex justify-between items-center mb-6 max-w-[1000px] mx-auto px-4 md:px-0 print:hidden">
                 <button 
                  onClick={handleReset}
                  className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium shadow-sm flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  처음으로
                </button>
                <button 
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium shadow-sm flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  인쇄 / PDF 저장
                </button>
              </div>
              <ArticleRenderer data={newspaperData} sourceImages={sourceImages} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;