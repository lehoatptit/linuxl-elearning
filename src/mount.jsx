import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import { createRoot } from 'react-dom/client';

export const mount = (Trang) => createRoot(document.getElementById('root')).render(<Trang />);
