import express from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import jobsRouter from './routes/jobs.js';
import settingsRouter from './routes/settings.js';
import skillsRouter from './routes/skills.js';

const app = express();
const PORT = process.env.PORT || 8787;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api/jobs', jobsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/skills', skillsRouter);

// Terminal endpoint
app.post('/api/terminal/open', async (req, res) => {
  try {
    const { settingsPath } = req.body;
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);

    const platform = process.platform;
    if (platform === 'darwin') {
      await execAsync(`osascript -e 'tell application "Terminal" to do script "cd ${settingsPath} && claude"'`);
    } else if (platform === 'win32') {
      await execAsync(`start cmd /k "cd /d ${settingsPath} && claude"`);
    } else {
      const terminals = ['gnome-terminal', 'konsole', 'xterm', 'xfce4-terminal'];
      for (const term of terminals) {
        try {
          await execAsync(`${term} --working-directory ${settingsPath} -e claude`);
          break;
        } catch {
          // Try next terminal
        }
      }
    }

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Initialize database and start server
async function start() {
  try {
    await initDb();
    console.log('[Server] Database initialized');

    app.listen(PORT, () => {
      console.log(`[Server] API server running on http://localhost:${PORT}`);
      console.log(`[Server] API endpoints:`);
      console.log(`  - GET  /api/jobs`);
      console.log(`  - POST /api/jobs`);
      console.log(`  - GET  /api/jobs/:id`);
      console.log(`  - PUT  /api/jobs/:id`);
      console.log(`  - DELETE /api/jobs/:id`);
      console.log(`  - POST /api/jobs/:id/toggle`);
      console.log(`  - POST /api/jobs/:id/run`);
      console.log(`  - GET  /api/settings`);
      console.log(`  - PUT  /api/settings`);
      console.log(`  - GET  /api/skills`);
      console.log(`  - GET  /api/skills/claude-settings`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  }
}

start();
