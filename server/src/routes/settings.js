import { Router } from 'express';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';

const router = Router();
const SETTINGS_PATH = join(homedir(), '.claude', 'settings.json');

// Get settings
router.get('/', async (req, res) => {
  try {
    try {
      const content = await readFile(SETTINGS_PATH, 'utf-8');
      const settings = JSON.parse(content);
      res.json(settings);
    } catch (err) {
      // File doesn't exist or invalid JSON
      res.json({
        env: {},
        skipDangerousModePermissionPrompt: false,
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update settings
router.put('/', async (req, res) => {
  try {
    const settings = req.body;

    // Ensure directory exists
    await mkdir(join(homedir(), '.claude'), { recursive: true });

    await writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
