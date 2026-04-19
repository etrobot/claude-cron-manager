use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::State;

use crate::db::DbState;
use crate::error::AppError;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Settings {
    #[serde(default)]
    pub env: HashMap<String, String>,
    #[serde(default, rename = "skipDangerousModePermissionPrompt")]
    pub skip_dangerous_mode_permission_prompt: bool,
}

fn get_settings_path() -> PathBuf {
    let home = std::env::var("HOME").unwrap_or_else(|_| ".".to_string());
    PathBuf::from(home).join(".claude").join("settings.json")
}

#[tauri::command]
pub fn get_settings(_db: State<DbState>) -> Result<Settings, AppError> {
    let settings_path = get_settings_path();
    
    if !settings_path.exists() {
        return Ok(Settings {
            env: HashMap::new(),
            skip_dangerous_mode_permission_prompt: false,
        });
    }

    let content = fs::read_to_string(&settings_path)
        .map_err(|e| AppError::Internal(format!("Failed to read settings: {}", e)))?;
    
    let settings: Settings = serde_json::from_str(&content)
        .map_err(|e| AppError::Internal(format!("Failed to parse settings: {}", e)))?;
    
    Ok(settings)
}

#[tauri::command]
pub fn update_settings(settings: Settings, _db: State<DbState>) -> Result<(), AppError> {
    let settings_path = get_settings_path();
    
    // Ensure directory exists
    if let Some(parent) = settings_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| AppError::Internal(format!("Failed to create directory: {}", e)))?;
    }

    let content = serde_json::to_string_pretty(&settings)
        .map_err(|e| AppError::Internal(format!("Failed to serialize settings: {}", e)))?;
    
    fs::write(&settings_path, content)
        .map_err(|e| AppError::Internal(format!("Failed to write settings: {}", e)))?;
    
    Ok(())
}
