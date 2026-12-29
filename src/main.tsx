import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { requestStartupFitnessPermissions } from './lib/androidPermissions';

// Safely prompt for Android activity/location/sensor permissions on native startup
void requestStartupFitnessPermissions();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
