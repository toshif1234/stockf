const express = require('express');
const path = require('path');
const app = express();

// Serve static files from the React app
app.use(express.static(path.join(__dirname, 'build')));

// All remaining requests return the React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Port from environment (important for CF)
const port = process.env.PORT || 3003;
app.listen(port, () => {
  console.log(`App listening on port ${port}`);
});
