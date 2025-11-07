import fs from 'fs';
import path from 'path';

export class FileService {
  static createProjectStructure(code: string, projectName: string): Map<string, string> {
    const files = new Map<string, string>();

    // package.json
    files.set('package.json', JSON.stringify({
      name: projectName.toLowerCase().replace(/\s+/g, '-'),
      version: '1.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'vite build',
        preview: 'vite preview',
      },
      dependencies: {
        react: '^18.2.0',
        'react-dom': '^18.2.0',
      },
      devDependencies: {
        vite: '^4.0.0',
        '@vitejs/plugin-react': '^4.0.0',
        tailwindcss: '^3.0.0',
        autoprefixer: '^10.0.0',
        postcss: '^8.0.0',
      },
    }, null, 2));

    // Main App component
    files.set('src/App.jsx', code);

    // HTML entry
    files.set('index.html', `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${projectName} Portfolio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`);

    // Main entry point
    files.set('src/main.jsx', `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);`);

    // Tailwind CSS
    files.set('src/index.css', `@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}`);

    return files;
  }
}