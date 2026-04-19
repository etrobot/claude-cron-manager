mod commands;
mod db;
mod error;
mod models;

use tauri::Manager;

use db::DbState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Failed to get app data directory: {}", e))?;

            let db_path = db::get_db_path(&app_data_dir);
            let conn = db::init_db(&db_path)
                .map_err(|e| format!("Failed to initialize database: {}", e))?;

            app.manage(DbState(std::sync::Mutex::new(conn)));

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::jobs::list_jobs,
            commands::jobs::create_job,
            commands::jobs::update_job,
            commands::jobs::delete_job,
            commands::jobs::toggle_job,
            commands::jobs::get_job,
            commands::jobs::get_job_occurrences,
            commands::jobs::validate_command,
            commands::jobs::run_job,
            commands::jobs::get_last_job_log,
            commands::cron_expr::validate_cron,
            commands::cron_expr::get_next_runs,
            commands::settings::get_settings,
            commands::settings::update_settings,
            commands::terminal::open_terminal,
            commands::skills::list_local_skills,
            commands::skills::get_claude_settings,
            commands::skills::get_mcp_config_path,
            commands::skills::uninstall_mcp_template,
            commands::skills::update_mcp_env,
            commands::skills::open_skills_folder,
            commands::skills::open_claude_folder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
