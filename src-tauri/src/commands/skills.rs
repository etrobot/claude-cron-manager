use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
pub struct MarketplaceMeta {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub author: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub downloads: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub template_path: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LocalSkill {
    pub name: String,
    pub path: String,
    pub description: Option<String>,
    pub content: String,
    #[serde(flatten)]
    pub marketplace: Option<MarketplaceMeta>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct McpServer {
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub r#type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub command: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub args: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    #[serde(default)]
    pub env: std::collections::HashMap<String, String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ClaudeSettings {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mcp_servers: Option<Vec<McpServer>>,
}

fn get_claude_dir() -> PathBuf {
    dirs::home_dir().unwrap().join(".claude")
}

fn parse_frontmatter(content: &str) -> (std::collections::HashMap<String, String>, String, String) {
    let mut frontmatter = std::collections::HashMap::new();
    let mut body = String::new();
    let mut raw_frontmatter = String::new();

    if content.starts_with("---") {
        let lines: Vec<&str> = content.lines().collect();
        let mut in_frontmatter = true;
        let mut frontmatter_lines = Vec::new();

        for (i, line) in lines.iter().enumerate() {
            if i == 0 {
                continue; // Skip first ---
            }
            if *line == "---" && in_frontmatter {
                in_frontmatter = false;
                continue;
            }
            if in_frontmatter {
                frontmatter_lines.push(*line);
            } else {
                body.push_str(line);
                body.push('\n');
            }
        }

        raw_frontmatter = frontmatter_lines.join("\n");

        // Parse YAML-like frontmatter
        for line in frontmatter_lines {
            if let Some((key, value)) = line.split_once(':') {
                let key = key.trim().to_string();
                let value = value.trim().to_string();
                frontmatter.insert(key, value);
            }
        }
    } else {
        body = content.to_string();
    }

    (frontmatter, body, raw_frontmatter)
}

#[tauri::command]
pub fn list_local_skills() -> Result<Vec<LocalSkill>, String> {
    let skills_dir = get_claude_dir().join("skills");

    if !skills_dir.exists() {
        return Ok(vec![]);
    }

    let mut skills = Vec::new();

    for entry in fs::read_dir(&skills_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();

        if path.is_dir() {
            let skill_name = path.file_name().unwrap().to_string_lossy().to_string();
            let skill_md = path.join("SKILL.md");

            if skill_md.exists() {
                let content = fs::read_to_string(&skill_md).unwrap_or_default();
                let (frontmatter, _, _) = parse_frontmatter(&content);

                // Load marketplace metadata if exists
                let meta_path = path.join(".meta.json");
                let marketplace = if meta_path.exists() {
                    fs::read_to_string(&meta_path)
                        .ok()
                        .and_then(|s| serde_json::from_str::<MarketplaceMeta>(&s).ok())
                } else {
                    None
                };

                skills.push(LocalSkill {
                    name: skill_name,
                    path: skill_md.to_string_lossy().to_string(),
                    description: frontmatter.get("description").cloned(),
                    content,
                    marketplace,
                });
            }
        }
    }

    skills.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(skills)
}

#[tauri::command]
pub fn get_claude_settings() -> Result<ClaudeSettings, String> {
    let settings_path = get_claude_dir().join("settings.json");

    if !settings_path.exists() {
        return Ok(ClaudeSettings {
            mcp_servers: Some(vec![]),
        });
    }

    let content = fs::read_to_string(&settings_path).map_err(|e| e.to_string())?;
    let settings: ClaudeSettings = serde_json::from_str(&content).map_err(|e| e.to_string())?;

    Ok(settings)
}

#[tauri::command]
pub fn get_mcp_config_path() -> Result<String, String> {
    let settings_path = get_claude_dir().join("settings.json");
    Ok(settings_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn uninstall_mcp_template(name: String) -> Result<(), String> {
    let settings_path = get_claude_dir().join("settings.json");

    if !settings_path.exists() {
        return Err("Settings file not found".to_string());
    }

    let content = fs::read_to_string(&settings_path).map_err(|e| e.to_string())?;
    let mut settings: ClaudeSettings = serde_json::from_str(&content).map_err(|e| e.to_string())?;

    if let Some(ref mut servers) = settings.mcp_servers {
        servers.retain(|s| s.name != name);
    }

    let new_content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(&settings_path, new_content).map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn update_mcp_env(server_name: String, env_key: String, env_value: String) -> Result<(), String> {
    let settings_path = get_claude_dir().join("settings.json");

    if !settings_path.exists() {
        return Err("Settings file not found".to_string());
    }

    let content = fs::read_to_string(&settings_path).map_err(|e| e.to_string())?;
    let mut settings: ClaudeSettings = serde_json::from_str(&content).map_err(|e| e.to_string())?;

    if let Some(ref mut servers) = settings.mcp_servers {
        if let Some(server) = servers.iter_mut().find(|s| s.name == server_name) {
            server.env.insert(env_key, env_value);
        }
    }

    let new_content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(&settings_path, new_content).map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn open_skills_folder() -> Result<(), String> {
    let skills_dir = get_claude_dir().join("skills");
    
    // Create the directory if it doesn't exist
    if !skills_dir.exists() {
        fs::create_dir_all(&skills_dir).map_err(|e| e.to_string())?;
    }
    
    // Open in Finder (macOS)
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&skills_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    // Open in File Explorer (Windows)
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&skills_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    // Open in file manager (Linux)
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&skills_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    Ok(())
}

#[tauri::command]
pub fn open_claude_folder() -> Result<(), String> {
    let claude_dir = get_claude_dir();
    
    // Create the directory if it doesn't exist
    if !claude_dir.exists() {
        fs::create_dir_all(&claude_dir).map_err(|e| e.to_string())?;
    }
    
    // Open in Finder (macOS)
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&claude_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    // Open in File Explorer (Windows)
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&claude_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    // Open in file manager (Linux)
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&claude_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    
    Ok(())
}
