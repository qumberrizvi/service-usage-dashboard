const { loadUsage } = require('./data/loadUsage');
const { createApp } = require('./app');

const dataset = loadUsage();
const app = createApp(dataset);
const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Service Usage Dashboard running at http://localhost:${port}`);
});
