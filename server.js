// Simple static preview server for Dream Finance Frontend
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// Fallback to index.html for single page application routing
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`Dream Finance System - Frontend Web Application`);
  console.log(`Serving Rameswaram Micro-Finance at: http://localhost:${PORT}`);
  console.log(`======================================================\n`);
});
