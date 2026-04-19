use crate::error::AppError;

#[tauri::command]
pub fn open_terminal(settings_path: String) -> Result<(), AppError> {
    let _shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());

    #[cfg(target_os = "macos")]
    {
        // On macOS, use Terminal.app
        let result = std::process::Command::new("osascript")
            .arg("-e")
            .arg(format!(
                "tell application \"Terminal\" to do script \"cd {} && claude\"",
                settings_path
            ))
            .output();

        match result {
            Ok(_) => Ok(()),
            Err(e) => Err(AppError::Internal(format!("Failed to open terminal: {}", e))),
        }
    }

    #[cfg(target_os = "linux")]
    {
        // On Linux, try common terminal emulators
        let terminals = vec!["gnome-terminal", "konsole", "xterm", "xfce4-terminal"];

        for term in terminals {
            let result = std::process::Command::new(term)
                .arg("--working-directory")
                .arg(&settings_path)
                .arg("-e")
                .arg("claude")
                .spawn();

            if result.is_ok() {
                return Ok(());
            }
        }

        Err(AppError::Internal("Failed to find a suitable terminal emulator".to_string()))
    }

    #[cfg(target_os = "windows")]
    {
        // On Windows, use cmd.exe
        let result = std::process::Command::new("cmd")
            .arg("/c")
            .arg(format!("start cmd /k \"cd /d {} && claude\"", settings_path))
            .spawn();

        match result {
            Ok(_) => Ok(()),
            Err(e) => Err(AppError::Internal(format!("Failed to open terminal: {}", e))),
        }
    }
}
