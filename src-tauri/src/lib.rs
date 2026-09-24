use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tauri::Emitter;
use walkdir::WalkDir;

struct WatcherState {
    watcher: Option<RecommendedWatcher>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct FileEntry {
    pub path: String,
    pub relative_path: String,
    pub name: String,
    pub is_dir: bool,
    pub size: u64,
}

fn is_ignored_dir(name: &str) -> bool {
    matches!(
        name,
        "node_modules"
            | ".git"
            | "dist"
            | ".next"
            | "target"
            | ".cache"
            | ".vscode"
            | ".idea"
            | "build"
            | "__pycache__"
            | ".venv"
    )
}

#[tauri::command]
fn read_directory_recursive(dir_path: String) -> Result<Vec<FileEntry>, String> {
    let base = Path::new(&dir_path);
    if !base.exists() || !base.is_dir() {
        return Err("Path does not exist or is not a directory".into());
    }

    let mut entries = Vec::new();
    let mut it = WalkDir::new(base).min_depth(1).into_iter();
    loop {
        let entry = match it.next() {
            None => break,
            Some(Err(err)) => return Err(err.to_string()),
            Some(Ok(entry)) => entry,
        };

        let file_name = entry.file_name().to_string_lossy().to_string();
        if entry.file_type().is_dir() && is_ignored_dir(&file_name) {
            it.skip_current_dir();
            continue;
        }

        let path = entry.path();
        let relative = path
            .strip_prefix(base)
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .replace('\\', "/");
        let metadata = entry.metadata().map_err(|e| e.to_string())?;

        entries.push(FileEntry {
            path: path.to_string_lossy().to_string(),
            relative_path: relative,
            name: file_name,
            is_dir: metadata.is_dir(),
            size: if metadata.is_dir() { 0 } else { metadata.len() },
        });
    }

    Ok(entries)
}

fn validate_safe_path(p: &str) -> Result<&Path, String> {
    if p.trim().is_empty() {
        return Err("Path cannot be empty".into());
    }
    let path = Path::new(p);
    for comp in path.components() {
        if let std::path::Component::ParentDir = comp {
            return Err("Access denied: path traversal (..) not permitted".into());
        }
    }
    // 防御敏感系统目录访问
    let p_lower = p.to_lowercase().replace('\\', "/");
    let forbidden_prefixes = [
        "c:/windows",
        "c:/program files",
        "c:/program files (x86)",
        "/etc",
        "/bin",
        "/sbin",
        "/usr/bin",
        "/usr/sbin",
        "/var/root",
    ];
    for forbidden in forbidden_prefixes {
        if p_lower.starts_with(forbidden) {
            return Err(format!("Access denied: sensitive system path '{}' is restricted", p));
        }
    }
    Ok(path)
}

#[tauri::command]
fn read_file_content(file_path: String) -> Result<String, String> {
    let path = validate_safe_path(&file_path)?;
    fs::read_to_string(path).map_err(|e| format!("Failed to read file: {}", e))
}

#[tauri::command]
fn read_file_binary_base64(file_path: String) -> Result<String, String> {
    let path = validate_safe_path(&file_path)?;
    let mut file = fs::File::open(path).map_err(|e| e.to_string())?;
    let mut buffer = Vec::new();
    file.read_to_end(&mut buffer).map_err(|e| e.to_string())?;
    use base64::Engine;
    Ok(base64::engine::general_purpose::STANDARD.encode(&buffer))
}

#[tauri::command]
fn write_file_content(file_path: String, content: String) -> Result<(), String> {
    let path = validate_safe_path(&file_path)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(path, content).map_err(|e| format!("Failed to write file: {}", e))
}

#[tauri::command]
fn write_file_binary_base64(file_path: String, base64_content: String) -> Result<(), String> {
    let path = validate_safe_path(&file_path)?;
    use base64::Engine;
    let decoded = base64::engine::general_purpose::STANDARD
        .decode(&base64_content)
        .map_err(|e| format!("Failed to decode base64: {}", e))?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(path, decoded).map_err(|e| format!("Failed to write binary file: {}", e))
}

#[tauri::command]
fn extract_zip_archive(zip_path: String, target_dir: String) -> Result<Vec<String>, String> {
    let file = fs::File::open(&zip_path).map_err(|e| e.to_string())?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| e.to_string())?;
    let target = Path::new(&target_dir);
    fs::create_dir_all(target).map_err(|e| e.to_string())?;

    let mut extracted_files = Vec::new();

    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| e.to_string())?;
        let outpath = match file.enclosed_name() {
            Some(path) => target.join(path),
            None => continue,
        };

        if file.name().ends_with('/') {
            fs::create_dir_all(&outpath).map_err(|e| e.to_string())?;
        } else {
            if let Some(p) = outpath.parent() {
                if !p.exists() {
                    fs::create_dir_all(p).map_err(|e| e.to_string())?;
                }
            }
            let mut outfile = fs::File::create(&outpath).map_err(|e| e.to_string())?;
            std::io::copy(&mut file, &mut outfile).map_err(|e| e.to_string())?;
            extracted_files.push(outpath.to_string_lossy().to_string());
        }
    }

    Ok(extracted_files)
}

#[tauri::command]
fn create_zip_from_directory(dir_path: String, zip_path: String) -> Result<(), String> {
    let src_dir = Path::new(&dir_path);
    let dst_file = fs::File::create(&zip_path).map_err(|e| e.to_string())?;
    let mut zip = zip::ZipWriter::new(dst_file);
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);

    let mut buffer = Vec::new();
    for entry in WalkDir::new(src_dir).min_depth(1) {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        let name = path
            .strip_prefix(src_dir)
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .replace('\\', "/");

        if path.is_file() {
            zip.start_file(name, options).map_err(|e| e.to_string())?;
            let mut f = fs::File::open(path).map_err(|e| e.to_string())?;
            f.read_to_end(&mut buffer).map_err(|e| e.to_string())?;
            zip.write_all(&buffer).map_err(|e| e.to_string())?;
            buffer.clear();
        } else if !name.is_empty() {
            zip.add_directory(name, options).map_err(|e| e.to_string())?;
        }
    }

    zip.finish().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn start_watch_directory(
    app: tauri::AppHandle,
    dir_path: String,
    state: tauri::State<'_, Arc<Mutex<WatcherState>>>,
) -> Result<(), String> {
    let path = validate_safe_path(&dir_path)?;
    if !path.exists() || !path.is_dir() {
        return Err("Path does not exist or is not a directory".into());
    }

    let mut lock = state.lock().map_err(|e| e.to_string())?;
    lock.watcher = None;

    let app_handle = app.clone();
    let base_path = path.to_path_buf();

    let mut watcher = RecommendedWatcher::new(
        move |res: Result<Event, notify::Error>| {
            if let Ok(event) = res {
                for changed_path in event.paths {
                    let path_str = changed_path.to_string_lossy().replace('\\', "/");
                    if path_str.contains("/.git/")
                        || path_str.contains("/node_modules/")
                        || path_str.contains("/dist/")
                        || path_str.contains("/target/")
                    {
                        continue;
                    }

                    if path_str.ends_with(".html")
                        || path_str.ends_with(".css")
                        || path_str.ends_with(".js")
                        || path_str.ends_with(".json")
                    {
                        let relative = changed_path
                            .strip_prefix(&base_path)
                            .map(|p| p.to_string_lossy().replace('\\', "/"))
                            .unwrap_or_else(|_| path_str.clone());

                        let now = std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .unwrap_or_default()
                            .as_millis() as u64;

                        app_handle
                            .emit(
                                "external-file-changed",
                                serde_json::json!({
                                    "path": relative,
                                    "fullPath": path_str,
                                    "timestamp": now
                                }),
                            )
                            .ok();
                    }
                }
            }
        },
        Config::default(),
    )
    .map_err(|e| format!("Failed to create watcher: {}", e))?;

    watcher
        .watch(path, RecursiveMode::Recursive)
        .map_err(|e| format!("Failed to watch directory: {}", e))?;

    lock.watcher = Some(watcher);
    Ok(())
}

#[tauri::command]
fn stop_watch_directory(
    state: tauri::State<'_, Arc<Mutex<WatcherState>>>,
) -> Result<(), String> {
    let mut lock = state.lock().map_err(|e| e.to_string())?;
    lock.watcher = None;
    Ok(())
}

pub fn run() {
    let watcher_state = Arc::new(Mutex::new(WatcherState { watcher: None }));

    tauri::Builder::default()
        .manage(watcher_state)
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_directory_recursive,
            read_file_content,
            read_file_binary_base64,
            write_file_content,
            write_file_binary_base64,
            extract_zip_archive,
            create_zip_from_directory,
            start_watch_directory,
            stop_watch_directory
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
