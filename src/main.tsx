import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import App from './App.tsx';
import './index.css';
import { MCQS } from './data/mcqs';
import { preloadFigureImages, registerFigureServiceWorker } from './utils/imageCache';

void registerFigureServiceWorker();
preloadFigureImages(MCQS.flatMap((q) => (q.figure ? [q.figure] : [])));

createRoot(document.getElementById('root')!).render(<App />);
