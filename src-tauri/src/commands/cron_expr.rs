use croner::Cron;
use serde::Serialize;

use crate::error::AppError;

#[derive(Serialize)]
pub struct NextRun {
    pub datetime: String,
    pub relative: String,
}

#[tauri::command]
pub fn validate_cron(expression: String) -> Result<bool, AppError> {
    match Cron::new(&expression).parse() {
        Ok(_) => Ok(true),
        Err(_) => Ok(false),
    }
}

#[tauri::command]
pub fn get_next_runs(expression: String, count: i32) -> Result<Vec<NextRun>, AppError> {
    let cron = Cron::new(&expression)
        .parse()
        .map_err(|e| AppError::CronExpression(e.to_string()))?;

    let now = chrono::Local::now();
    let mut runs = Vec::new();

    for (i, next) in cron.iter_from(now).enumerate() {
        if i >= count as usize {
            break;
        }

        let datetime = next.format("%Y-%m-%d %H:%M:%S").to_string();
        let relative = format_relative_time(&now, &next);

        runs.push(NextRun { datetime, relative });
    }

    Ok(runs)
}

fn format_relative_time(now: &chrono::DateTime<chrono::Local>, next: &chrono::DateTime<chrono::Local>) -> String {
    let duration = *next - *now;
    let total_seconds = duration.num_seconds();

    if total_seconds < 60 {
        format!("{}s", total_seconds)
    } else if total_seconds < 3600 {
        format!("{}m", total_seconds / 60)
    } else if total_seconds < 86400 {
        format!("{}h", total_seconds / 3600)
    } else {
        format!("{}d", total_seconds / 86400)
    }
}
