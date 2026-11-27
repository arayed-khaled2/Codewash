import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import I18nProvider from './i18n/I18nProvider.jsx';
import './index.css';
import { installerCaptureErreurs } from './services/errorLog';

// Garde les dernières erreurs pour pouvoir les joindre à un rapport de bug (issue #28)
installerCaptureErreurs(window, console);

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <I18nProvider>
            <App />
        </I18nProvider>
    </React.StrictMode>,
);
