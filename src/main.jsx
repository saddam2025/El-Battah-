import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {content} from './data/content';
document.title=content.title;
import './style.css';
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
