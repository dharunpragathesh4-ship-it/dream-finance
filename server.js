// Simple static preview server for Dream Finance React Frontend
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const distDir = path.join(__dirname, 'dist');

// Serve built React static frontend files
app.use(express.static(distDir));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Fallback to dist/index.html for single page application routing
app.use((req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`Dream Finance System - React Web Application`);
  console.log(`Serving Rameswaram Micro-Finance at: http://localhost:${PORT}`);
  console.log(`======================================================\n`);
});
