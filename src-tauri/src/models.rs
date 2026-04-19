use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Job {
    pub id: i64,
    pub name: String,
    pub cron_expression: String,
    pub command: String,
    pub description: String,
    pub is_enabled: bool,
    pub tags: Vec<String>,
    pub created_at: String,
    pub updated_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub next_run: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateJobRequest {
    pub name: String,
    pub cron_expression: String,
    pub command: String,
    #[serde(default)]
    pub description: String,
    #[serde(default = "default_true")]
    pub is_enabled: bool,
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateJobRequest {
    pub name: Option<String>,
    pub cron_expression: Option<String>,
    pub command: Option<String>,
    pub description: Option<String>,
    pub is_enabled: Option<bool>,
    pub tags: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct ClaudeCodeConfig {
    pub model: String,
    pub skills: Vec<String>,
    pub settings_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobOccurrence {
    pub job_id: i64,
    pub job_name: String,
    pub occurrence_timestamp: i64,
    pub is_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobLog {
    pub id: i64,
    pub job_id: i64,
    pub status: String, // "running" | "success" | "failed"
    pub exit_code: Option<i64>,
    pub output: String,
    pub started_at: String,
    pub finished_at: Option<String>,
}

fn default_true() -> bool {
    true
}
