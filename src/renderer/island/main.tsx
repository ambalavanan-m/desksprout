import React from 'react';
import { createRoot } from 'react-dom/client';
import { IslandApp } from './IslandApp';
import './island.css';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      <IslandApp />
    </React.StrictMode>
  );
}
