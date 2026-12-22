import { createRoot } from 'react-dom/client';
import WebApp from '@twa-dev/sdk';
import Root from './Root';
import './style.css';
import { applyThemes } from './data/themesShop';
applyThemes();
WebApp.ready();
WebApp.expand();
createRoot(document.getElementById('root')!).render(<Root />);
