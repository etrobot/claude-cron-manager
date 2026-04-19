use chrono::Local;
use croner::Cron;
use serde::Serialize;
use tauri::State;

use crate::db::DbState;
use crate::error::AppError;
use crate::models::{CreateJobRequest, Job, JobLog, JobOccurrence, UpdateJobRequest};
use std::process::Command;
use std::io::{Read};

#[derive(Serialize)]
pub struct CommandValidation {
    pub executable_found: bool,
    pub executable_path: Option<String>,
    pub warnings: Vec<String>,
}

#[tauri::command]
pub fn get_job_occurrences(
    start_timestamp: i64,
    end_timestamp: i64,
    db: State<DbState>,
) -> Result<Vec<JobOccurrence>, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, is_enabled FROM jobs",
    )?;

    let start_dt = chrono::DateTime::from_timestamp(start_timestamp, 0)
        .ok_or_else(|| AppError::Internal("Invalid start timestamp".to_string()))?
        .with_timezone(&chrono::Local);
    let end_dt = chrono::DateTime::from_timestamp(end_timestamp, 0)
        .ok_or_else(|| AppError::Internal("Invalid end timestamp".to_string()))?
        .with_timezone(&chrono::Local);

    let mut all_occurrences = Vec::new();

    let job_rows = stmt.query_map([], |row| {
        Ok((
            row.get::<_, i64>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, bool>(3)?,
        ))
    })?;

    for row in job_rows {
        let (id, name, expr, is_enabled) = row?;
        if !is_enabled {
            continue;
        }

        if let Ok(cron) = Cron::new(&expr).parse() {
            for occurrence in cron.iter_from(start_dt) {
                if occurrence > end_dt {
                    break;
                }
                all_occurrences.push(JobOccurrence {
                    job_id: id,
                    job_name: name.clone(),
                    occurrence_timestamp: occurrence.timestamp(),
                    is_enabled,
                });
            }
        }
    }

    Ok(all_occurrences)
}

#[tauri::command]
pub fn validate_command(command: String) -> Result<CommandValidation, AppError> {
    let mut warnings = Vec::new();

    let trimmed = command.trim();
    let executable = trimmed
        .split_whitespace()
        .next()
        .unwrap_or("")
        .to_string();

    let (executable_found, executable_path) = if executable.starts_with('/') {
        let path = std::path::Path::new(&executable);
        if path.exists() {
            (true, Some(executable.clone()))
        } else {
            warnings.push(format!("File not found: {}", executable));
            (false, None)
        }
    } else if !executable.is_empty() {
        let output = std::process::Command::new("which")
            .arg(&executable)
            .output();
        match output {
            Ok(o) if o.status.success() => {
                let path = String::from_utf8_lossy(&o.stdout).trim().to_string();
                (true, Some(path))
            }
            _ => {
                warnings.push(format!("Command not found in PATH: {}", executable));
                (false, None)
            }
        }
    } else {
        warnings.push("Empty command".to_string());
        (false, None)
    };

    Ok(CommandValidation {
        executable_found,
        executable_path,
        warnings,
    })
}

#[tauri::command]
pub fn list_jobs(db: State<DbState>) -> Result<Vec<Job>, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
         FROM jobs ORDER BY created_at DESC"
    )?;

    let now = Local::now();
    let jobs = stmt
        .query_map([], |row| {
            let tags_str: String = row.get(6)?;
            let tags: Vec<String> =
                serde_json::from_str(&tags_str).unwrap_or_default();
            let is_enabled: bool = row.get(5)?;
            let cron_expression: String = row.get(2)?;

            let next_run = if is_enabled {
                Cron::new(&cron_expression)
                    .parse()
                    .ok()
                    .and_then(|cron| cron.iter_from(now).next())
                    .map(|next| next.format("%m-%d %H:%M").to_string())
            } else {
                None
            };

            Ok(Job {
                id: row.get(0)?,
                name: row.get(1)?,
                cron_expression,
                command: row.get(3)?,
                description: row.get(4)?,
                is_enabled,
                tags,
                created_at: row.get(7)?,
                updated_at: row.get(8)?,
                next_run,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;

    Ok(jobs)
}

#[tauri::command]
pub fn create_job(job: CreateJobRequest, db: State<DbState>) -> Result<Job, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let tags_json = serde_json::to_string(&job.tags).unwrap_or_else(|_| "[]".to_string());

    conn.execute(
        "INSERT INTO jobs (name, cron_expression, command, description, is_enabled, tags)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![
            job.name,
            job.cron_expression,
            job.command,
            job.description,
            job.is_enabled,
            tags_json,
        ],
    )?;

    let id = conn.last_insert_rowid();

    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
         FROM jobs WHERE id = ?1"
    )?;

    let created = stmt.query_row([id], |row| {
        let tags_str: String = row.get(6)?;
        let tags: Vec<String> = serde_json::from_str(&tags_str).unwrap_or_default();
        Ok(Job {
            id: row.get(0)?,
            name: row.get(1)?,
            cron_expression: row.get(2)?,
            command: row.get(3)?,
            description: row.get(4)?,
            is_enabled: row.get(5)?,
            tags,
            created_at: row.get(7)?,
            updated_at: row.get(8)?,
            next_run: None,
        })
    })?;

    Ok(created)
}

#[tauri::command]
pub fn update_job(id: i64, job: UpdateJobRequest, db: State<DbState>) -> Result<Job, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;

    let mut updates = Vec::new();
    let mut params: Vec<Box<dyn rusqlite::types::ToSql>> = Vec::new();

    if let Some(ref name) = job.name {
        updates.push("name = ?");
        params.push(Box::new(name.clone()) as Box<dyn rusqlite::types::ToSql>);
    }
    if let Some(ref expr) = job.cron_expression {
        updates.push("cron_expression = ?");
        params.push(Box::new(expr.clone()) as Box<dyn rusqlite::types::ToSql>);
    }
    if let Some(ref cmd) = job.command {
        updates.push("command = ?");
        params.push(Box::new(cmd.clone()) as Box<dyn rusqlite::types::ToSql>);
    }
    if let Some(ref desc) = job.description {
        updates.push("description = ?");
        params.push(Box::new(desc.clone()) as Box<dyn rusqlite::types::ToSql>);
    }
    if let Some(enabled) = job.is_enabled {
        updates.push("is_enabled = ?");
        params.push(Box::new(enabled) as Box<dyn rusqlite::types::ToSql>);
    }
    if let Some(ref tags) = job.tags {
        updates.push("tags = ?");
        params.push(Box::new(
            serde_json::to_string(tags).unwrap_or_else(|_| "[]".to_string()),
        ) as Box<dyn rusqlite::types::ToSql>);
    }

    if updates.is_empty() {
        return Err(AppError::Internal("No fields to update".to_string()));
    }

    updates.push("updated_at = datetime('now')");
    params.push(Box::new(id) as Box<dyn rusqlite::types::ToSql>);

    let sql = format!(
        "UPDATE jobs SET {} WHERE id = ?",
        updates.join(", ")
    );

    let param_refs: Vec<&dyn rusqlite::types::ToSql> = params.iter().map(|p| p.as_ref()).collect();
    let rows = conn.execute(&sql, param_refs.as_slice())?;

    if rows == 0 {
        return Err(AppError::NotFound(format!("Job {} not found", id)));
    }

    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
         FROM jobs WHERE id = ?1"
    )?;

    let updated = stmt.query_row([id], |row| {
        let tags_str: String = row.get(6)?;
        let tags: Vec<String> = serde_json::from_str(&tags_str).unwrap_or_default();
        Ok(Job {
            id: row.get(0)?,
            name: row.get(1)?,
            cron_expression: row.get(2)?,
            command: row.get(3)?,
            description: row.get(4)?,
            is_enabled: row.get(5)?,
            tags,
            created_at: row.get(7)?,
            updated_at: row.get(8)?,
            next_run: None,
        })
    })?;

    Ok(updated)
}

#[tauri::command]
pub fn delete_job(id: i64, db: State<DbState>) -> Result<(), AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let rows = conn.execute("DELETE FROM jobs WHERE id = ?1", [id])?;
    if rows == 0 {
        return Err(AppError::NotFound(format!("Job {} not found", id)));
    }

    Ok(())
}

#[tauri::command]
pub fn toggle_job(id: i64, db: State<DbState>) -> Result<Job, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;

    let rows = conn.execute(
        "UPDATE jobs SET is_enabled = NOT is_enabled, updated_at = datetime('now') WHERE id = ?1",
        [id],
    )?;

    if rows == 0 {
        return Err(AppError::NotFound(format!("Job {} not found", id)));
    }

    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
         FROM jobs WHERE id = ?1"
    )?;

    let job = stmt.query_row([id], |row| {
        let tags_str: String = row.get(6)?;
        let tags: Vec<String> = serde_json::from_str(&tags_str).unwrap_or_default();
        Ok(Job {
            id: row.get(0)?,
            name: row.get(1)?,
            cron_expression: row.get(2)?,
            command: row.get(3)?,
            description: row.get(4)?,
            is_enabled: row.get(5)?,
            tags,
            created_at: row.get(7)?,
            updated_at: row.get(8)?,
            next_run: None,
        })
    })?;

    Ok(job)
}

#[tauri::command]
pub fn get_job(id: i64, db: State<DbState>) -> Result<Job, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;

    let mut stmt = conn.prepare(
        "SELECT id, name, cron_expression, command, description, is_enabled, tags, created_at, updated_at
         FROM jobs WHERE id = ?1"
    )?;

    let job = stmt.query_row([id], |row| {
        let tags_str: String = row.get(6)?;
        let tags: Vec<String> = serde_json::from_str(&tags_str).unwrap_or_default();
        Ok(Job {
            id: row.get(0)?,
            name: row.get(1)?,
            cron_expression: row.get(2)?,
            command: row.get(3)?,
            description: row.get(4)?,
            is_enabled: row.get(5)?,
            tags,
            created_at: row.get(7)?,
            updated_at: row.get(8)?,
            next_run: None,
        })
    }).map_err(|_| AppError::NotFound(format!("Job {} not found", id)))?;

    Ok(job)
}

#[tauri::command]
pub async fn run_job(id: i64, db: State<'_, DbState>) -> Result<JobLog, AppError> {
    let (name, command_str) = {
        let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
        let mut stmt = conn.prepare("SELECT name, command FROM jobs WHERE id = ?1")?;
        stmt.query_row([id], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))?
    };

    // 1. Create initial log entry
    let log_id = {
        let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
        conn.execute(
            "INSERT INTO job_logs (job_id, status, started_at) VALUES (?1, 'running', datetime('now'))",
            rusqlite::params![id],
        )?;
        conn.last_insert_rowid()
    };

    // 2. Execute command
    let output = if cfg!(target_os = "windows") {
        Command::new("cmd").args(["/C", &command_str]).output()
    } else {
        Command::new("sh").args(["-c", &command_str]).output()
    };

    let (status, exit_code, combined_output) = match output {
        Ok(o) => {
            let stdout = String::from_utf8_lossy(&o.stdout).to_string();
            let stderr = String::from_utf8_lossy(&o.stderr).to_string();
            let combined = format!("{}{}", stdout, stderr);
            let status = if o.status.success() { "success" } else { "failed" };
            (status, o.status.code(), combined)
        }
        Err(e) => ("failed", None, format!("Error executing command: {}", e)),
    };

    // 3. Update log entry
    {
        let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
        conn.execute(
            "UPDATE job_logs SET status = ?1, exit_code = ?2, output = ?3, finished_at = datetime('now') WHERE id = ?4",
            rusqlite::params![status, exit_code, combined_output, log_id],
        )?;
    }

    Ok(JobLog {
        id: log_id,
        job_id: id,
        status: status.to_string(),
        exit_code: exit_code.map(|c| c as i64),
        output: combined_output,
        started_at: "".to_string(), // Simplified for now
        finished_at: Some("".to_string()),
    })
}

#[tauri::command]
pub fn get_last_job_log(id: i64, db: State<DbState>) -> Result<Option<JobLog>, AppError> {
    let conn = db.0.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut stmt = conn.prepare(
        "SELECT id, job_id, status, exit_code, output, started_at, finished_at 
         FROM job_logs WHERE job_id = ?1 ORDER BY started_at DESC LIMIT 1"
    )?;

    let log = stmt.query_row([id], |row| {
        Ok(JobLog {
            id: row.get(0)?,
            job_id: row.get(1)?,
            status: row.get(2)?,
            exit_code: row.get(3)?,
            output: row.get(4)?,
            started_at: row.get(5)?,
            finished_at: row.get(6)?,
        })
    });

    match log {
        Ok(l) => Ok(Some(l)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(AppError::Database(e)),
    }
}
