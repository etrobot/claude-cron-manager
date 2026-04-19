import { Router } from 'express';
import { readdir, readFile, stat, mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const router = Router();
const CLAUDE_DIR = join(homedir(), '.claude');
const SKILLS_DIR = join(CLAUDE_DIR, 'skills');
const SETTINGS_PATH = join(CLAUDE_DIR, 'settings.json');

// Parse frontmatter from SKILL.md
function parseFrontmatter(content) {
  const result = { frontmatter: {}, body: content, rawFrontmatter: '' };

  if (content.startsWith('---')) {
    const lines = content.split('\n');
    let inFrontmatter = true;
    const frontmatterLines = [];
    const bodyLines = [];

    for (let i = 1; i < lines.length; i++) {
      if (lines[i] === '---' && inFrontmatter) {
        inFrontmatter = false;
        continue;
      }
      if (inFrontmatter) {
        frontmatterLines.push(lines[i]);
      } else {
        bodyLines.push(lines[i]);
      }
    }

    result.rawFrontmatter = frontmatterLines.join('\n');
    result.body = bodyLines.join('\n');

    for (const line of frontmatterLines) {
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1).trim();
        result.frontmatter[key] = value;
      }
    }
  }

  return result;
}

// List local skills
router.get('/', async (req, res) => {
  try {
    const skills = [];

    try {
      const entries = await readdir(SKILLS_DIR, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const skillName = entry.name;
          const skillMdPath = join(SKILLS_DIR, skillName, 'SKILL.md');

          try {
            const content = await readFile(skillMdPath, 'utf-8');
            const { frontmatter } = parseFrontmatter(content);

            // Load marketplace metadata if exists
            let marketplace;
            const metaPath = join(SKILLS_DIR, skillName, '.meta.json');
            try {
              const metaContent = await readFile(metaPath, 'utf-8');
              marketplace = JSON.parse(metaContent);
            } catch {
              // No metadata file
            }

            skills.push({
              name: skillName,
              path: skillMdPath,
              description: frontmatter.description,
              content,
              marketplace,
            });
          } catch {
            // SKILL.md doesn't exist
          }
        }
      }
    } catch {
      // Skills directory doesn't exist
    }

    skills.sort((a, b) => a.name.localeCompare(b.name));
    res.json(skills);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Claude settings (MCP servers)
router.get('/claude-settings', async (req, res) => {
  try {
    try {
      const content = await readFile(SETTINGS_PATH, 'utf-8');
      const settings = JSON.parse(content);
      res.json(settings);
    } catch {
      res.json({ mcpServers: [] });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get MCP config path
router.get('/mcp-config-path', (req, res) => {
  res.json(SETTINGS_PATH);
});

// Uninstall MCP template
router.delete('/mcp/:name', async (req, res) => {
  try {
    let settings;
    try {
      const content = await readFile(SETTINGS_PATH, 'utf-8');
      settings = JSON.parse(content);
    } catch {
      return res.status(404).json({ error: 'Settings file not found' });
    }

    if (settings.mcpServers) {
      settings.mcpServers = settings.mcpServers.filter(s => s.name !== req.params.name);
    }

    await writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update MCP env
router.put('/mcp/:name/env', async (req, res) => {
  try {
    const { envKey, envValue } = req.body;

    let settings;
    try {
      const content = await readFile(SETTINGS_PATH, 'utf-8');
      settings = JSON.parse(content);
    } catch {
      return res.status(404).json({ error: 'Settings file not found' });
    }

    if (settings.mcpServers) {
      const server = settings.mcpServers.find(s => s.name === req.params.name);
      if (server) {
        server.env = server.env || {};
        server.env[envKey] = envValue;
      }
    }

    await writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open skills folder
router.post('/open-skills-folder', async (req, res) => {
  try {
    await mkdir(SKILLS_DIR, { recursive: true });

    const platform = process.platform;
    if (platform === 'darwin') {
      await execAsync(`open "${SKILLS_DIR}"`);
    } else if (platform === 'win32') {
      await execAsync(`explorer "${SKILLS_DIR}"`);
    } else {
      await execAsync(`xdg-open "${SKILLS_DIR}"`);
    }

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open Claude folder
router.post('/open-claude-folder', async (req, res) => {
  try {
    await mkdir(CLAUDE_DIR, { recursive: true });

    const platform = process.platform;
    if (platform === 'darwin') {
      await execAsync(`open "${CLAUDE_DIR}"`);
    } else if (platform === 'win32') {
      await execAsync(`explorer "${CLAUDE_DIR}"`);
    } else {
      await execAsync(`xdg-open "${CLAUDE_DIR}"`);
    }

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
