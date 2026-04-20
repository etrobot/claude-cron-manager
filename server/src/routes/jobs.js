import { Router } from 'express';
import { run, all, get } from '../db.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import cron from 'node-cron';

const execAsync = promisify(exec);
const router = Router();

// Parse cron tags
function parseTags(tagsJson) {
  try {
    return JSON.parse(tagsJson || '[]');
  } catch {
    return [];
  }
}

// Serialize tags
function serializeTags(tags) {
  return JSON.stringify(tags || []);
}

// List all jobs
router.get('/', async (req, res) => {
  try {
    const rows = await all(`
      SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
      FROM jobs ORDER BY created_at DESC
    `);

    const now = new Date();
    const CronParser = await import('cron-parser');

    const jobs = rows.map(row => {
      const job = {
        ...row,
        tags: parseTags(row.tags),
        is_enabled: Boolean(row.is_enabled),
      };

      // Calculate next run using cron-parser
      if (job.is_enabled && cron.validate(job.cron_expression)) {
        try {
          const interval = CronParser.parseExpression(job.cron_expression);
          const next = interval.next();
          job.next_run = next.toDate().toISOString().replace('T', ' ').slice(0, 16);
        } catch (e) {
          // Ignore parsing errors
        }
      }

      return job;
    });

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create job
router.post('/', async (req, res) => {
  try {
    const { name, cron_expression, command, description = '', is_enabled = true, tags = [] } = req.body;

    const result = await run(
      `INSERT INTO jobs (name, cron_expression, command, description, is_enabled, tags)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, cron_expression, command, description, is_enabled, serializeTags(tags)]
    );

    const job = await get('SELECT * FROM jobs WHERE id = ?', [result.id]);
    res.status(201).json({
      ...job,
      tags: parseTags(job.tags),
      is_enabled: Boolean(job.is_enabled),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single job
router.get('/:id', async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({
      ...job,
      tags: parseTags(job.tags),
      is_enabled: Boolean(job.is_enabled),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update job
router.put('/:id', async (req, res) => {
  try {
    const updates = [];
    const params = [];
    const { name, cron_expression, command, description, is_enabled, tags } = req.body;

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (cron_expression !== undefined) { updates.push('cron_expression = ?'); params.push(cron_expression); }
    if (command !== undefined) { updates.push('command = ?'); params.push(command); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (is_enabled !== undefined) { updates.push('is_enabled = ?'); params.push(is_enabled); }
    if (tags !== undefined) { updates.push('tags = ?'); params.push(serializeTags(tags)); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(req.params.id);

    const result = await run(
      `UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    res.json({
      ...job,
      tags: parseTags(job.tags),
      is_enabled: Boolean(job.is_enabled),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete job
router.delete('/:id', async (req, res) => {
  try {
    const result = await run('DELETE FROM jobs WHERE id = ?', [req.params.id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle job
router.post('/:id/toggle', async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    await run(
      'UPDATE jobs SET is_enabled = NOT is_enabled, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [req.params.id]
    );

    const updated = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    res.json({
      ...updated,
      tags: parseTags(updated.tags),
      is_enabled: Boolean(updated.is_enabled),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Run job
router.post('/:id/run', async (req, res) => {
  try {
    const job = await get('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Create log entry
    const logResult = await run(
      "INSERT INTO job_logs (job_id, status) VALUES (?, 'running')",
      [req.params.id]
    );

    // Execute command
    try {
      const { stdout, stderr } = await execAsync(job.command, { timeout: 60000 });
      const output = stdout + stderr;

      await run(
        `UPDATE job_logs SET status = ?, exit_code = ?, output = ?, finished_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        ['success', 0, output, logResult.id]
      );

      const log = await get('SELECT * FROM job_logs WHERE id = ?', [logResult.id]);
      res.json({ ...log, status: 'success' });
    } catch (execErr) {
      const output = execErr.stdout || '' + execErr.stderr || '' + execErr.message;

      await run(
        `UPDATE job_logs SET status = ?, exit_code = ?, output = ?, finished_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        ['failed', execErr.code || 1, output, logResult.id]
      );

      const log = await get('SELECT * FROM job_logs WHERE id = ?', [logResult.id]);
      res.json({ ...log, status: 'failed' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get last job log
router.get('/:id/last-log', async (req, res) => {
  try {
    const log = await get(
      `SELECT * FROM job_logs WHERE job_id = ? ORDER BY started_at DESC LIMIT 1`,
      [req.params.id]
    );
    res.json(log || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get job occurrences
router.get('/occurrences', async (req, res) => {
  try {
    const { startTimestamp, endTimestamp } = req.query;
    const start = new Date(parseInt(startTimestamp) * 1000);
    const end = new Date(parseInt(endTimestamp) * 1000);
    const CronParser = await import('cron-parser');

    const jobs = await all('SELECT id, name, cron_expression, is_enabled FROM jobs WHERE is_enabled = 1');
    const occurrences = [];

    for (const job of jobs) {
      if (!cron.validate(job.cron_expression)) continue;

      try {
        const interval = CronParser.parseExpression(job.cron_expression);
        let next = interval.next();

        while (next && next.toDate() <= end) {
          if (next.toDate() >= start) {
            occurrences.push({
              job_id: job.id,
              job_name: job.name,
              occurrence_timestamp: Math.floor(next.toDate().getTime() / 1000),
              is_enabled: true,
            });
          }
          next = interval.next();
        }
      } catch (e) {
        // Skip jobs with invalid cron expressions
      }
    }

    res.json(occurrences.sort((a, b) => a.occurrence_timestamp - b.occurrence_timestamp));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Validate command
router.post('/validate-command', async (req, res) => {
  try {
    const { command } = req.body;
    const warnings = [];
    const trimmed = command.trim();
    const executable = trimmed.split(/\s+/)[0] || '';

    let executable_found = false;
    let executable_path;

    if (!executable) {
      warnings.push('Empty command');
    } else if (executable.startsWith('/') || executable.startsWith('./')) {
      executable_found = true;
      executable_path = executable;
    } else {
      try {
        const { stdout } = await execAsync(`which ${executable}`);
        executable_found = true;
        executable_path = stdout.trim();
      } catch {
        warnings.push(`Command not found in PATH: ${executable}`);
      }
    }

    res.json({ executable_found, executable_path, warnings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Validate cron
router.post('/validate-cron', (req, res) => {
  const { expression } = req.body;
  const valid = cron.validate(expression);
  res.json(valid);
});

// Get next runs
router.post('/next-runs', async (req, res) => {
  try {
    const { expression, count = 5 } = req.body;
    const CronParser = await import('cron-parser');

    if (!cron.validate(expression)) {
      return res.status(400).json({ error: 'Invalid cron expression' });
    }

    const interval = CronParser.parseExpression(expression);
    const runs = [];
    const now = new Date();
    let next = interval.next();

    for (let i = 0; i < count && next; i++) {
      const nextDate = next.toDate();
      const diff = nextDate - now;
      const hours = Math.floor(diff / (1000 * 60 * 60));

      runs.push({
        datetime: nextDate.toISOString().replace('T', ' ').slice(0, 19),
        relative: hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`,
      });

      next = interval.next();
    }

    res.json(runs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
