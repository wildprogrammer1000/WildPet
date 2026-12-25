#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, path::PathBuf, sync::Mutex};
use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    Emitter, Manager, PhysicalPosition, WebviewWindow, Wry,
};
use tauri_plugin_autostart::ManagerExt;

mod character;
mod monitor;
mod size;
mod speed;

#[tauri::command]
fn is_mirrored(item: tauri::State<'_, CheckMenuItem<Wry>>) -> Result<bool, String> {
    item.is_checked().map_err(|e| e.to_string())
}

#[tauri::command]
fn pet_menu(window: WebviewWindow, menu: tauri::State<'_, Menu<Wry>>) -> Result<(), String> {
    window
        .popup_menu_at(menu.inner(), tauri::LogicalPosition::new(8.0, 4.0))
        .map_err(|e| e.to_string())
}

fn position_path(window: &WebviewWindow) -> tauri::Result<PathBuf> {
    Ok(window.path().app_config_dir()?.join("position.json"))
}

fn save_position(window: &WebviewWindow) -> tauri::Result<()> {
    let path = position_path(window)?;
    let pos = window.outer_position()?;
    fs::create_dir_all(path.parent().unwrap())?;
    fs::write(path, serde_json::to_vec(&[pos.x, pos.y])?)?;
    Ok(())
}

fn place(window: &WebviewWindow, restore: bool) -> tauri::Result<()> {
    let size = window.outer_size()?;
    if restore {
        let saved = fs::read(position_path(window)?)
            .ok()
            .and_then(|data| serde_json::from_slice::<[i32; 2]>(&data).ok());
        if let Some([x, y]) = saved {
            // Only restore if the pet still fits on a connected monitor.
            for monitor in window.available_monitors()? {
                let area = monitor.work_area();
                let dx = i64::from(x) - i64::from(area.position.x);
                let dy = i64::from(y) - i64::from(area.position.y);
                if dx >= 0
                    && dy >= 0
                    && dx + i64::from(size.width) <= i64::from(area.size.width)
                    && dy + i64::from(size.height) <= i64::from(area.size.height)
                {
                    return window.set_position(PhysicalPosition::new(x, y));
                }
            }
        }
    }
    if let Some(screen) = window.primary_monitor()? {
        let area = screen.work_area();
        let margin = (16.0 * screen.scale_factor()) as u32;
        window.set_position(PhysicalPosition::new(
            area.position.x + area.size.width.saturating_sub(size.width + margin) as i32,
            area.position.y + area.size.height.saturating_sub(size.height + margin) as i32,
        ))?;
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            monitor::sample,
            character::current_character,
            pet_menu,
            is_mirrored
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let window = app.get_webview_window("pet").unwrap();
            let stats = MenuItem::with_id(app, "stats", "WildPet · 측정 중…", false, None::<&str>)?;
            app.manage(Mutex::new(monitor::Monitor::new(stats.clone())?));
            let visible =
                CheckMenuItem::with_id(app, "visible", "펫 표시", true, true, None::<&str>)?;
            let character_menu = character::menu(&window)?;
            let size_menu = size::menu(&window)?;
            let (source_menu, limit_menu) = speed::menus(&window)?;
            let config_dir = window.path().app_config_dir()?;
            let mirror_path = config_dir.join("mirror.json");
            let mirrored = fs::read(&mirror_path)
                .ok()
                .and_then(|data| serde_json::from_slice::<bool>(&data).ok())
                .unwrap_or(false);
            let mirror =
                CheckMenuItem::with_id(app, "mirror", "좌우 반전", true, mirrored, None::<&str>)?;
            app.manage(mirror.clone());
            let reset = MenuItem::with_id(app, "reset", "오른쪽 아래로 이동", true, None::<&str>)?;
            let auto = CheckMenuItem::with_id(
                app,
                "auto",
                "로그인 시 자동 실행",
                true,
                app.autolaunch().is_enabled().unwrap_or(false),
                None::<&str>,
            )?;
            let restart = MenuItem::with_id(app, "restart", "WildPet 재실행", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "WildPet 종료", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[
                    &stats,
                    &PredefinedMenuItem::separator(app)?,
                    &visible,
                    &character_menu,
                    &source_menu,
                    &limit_menu,
                    &size_menu,
                    &mirror,
                    &reset,
                    &auto,
                    &PredefinedMenuItem::separator(app)?,
                    &restart,
                    &quit,
                ],
            )?;
            app.manage(menu.clone());
            #[cfg(target_os = "macos")]
            let icon = Image::from_bytes(include_bytes!("../icons/paw.png"))?;
            #[cfg(not(target_os = "macos"))]
            let icon = Image::from_bytes(include_bytes!("../icons/32x32.png"))?;
            TrayIconBuilder::new()
                .icon_templated(icon)
                .tooltip("WildPet")
                .menu(&menu)
                .show_menu_on_left_click(true)
                .build(app)?;
            place(&window, true)?;
            window.show()?;
            app.on_menu_event(move |app, event| {
                let handle = || -> tauri::Result<()> {
                    match event.id().as_ref() {
                        "visible" => {
                            let show = visible.is_checked()?;
                            if show {
                                window.show()?
                            } else {
                                window.hide()?
                            }
                            window.emit("pet-visible", show)?;
                        }
                        "mirror" => {
                            let flipped = mirror.is_checked()?;
                            window.emit("pet-mirrored", flipped)?;
                            fs::create_dir_all(&config_dir)?;
                            fs::write(&mirror_path, serde_json::to_vec(&flipped)?)?;
                        }
                        "reset" => {
                            place(&window, false)?;
                            window.show()?;
                            visible.set_checked(true)?;
                            window.emit("pet-visible", true)?;
                        }
                        "auto" => {
                            let manager = app.autolaunch();
                            let enabled = auto.is_checked()?;
                            let result = if enabled {
                                manager.enable()
                            } else {
                                manager.disable()
                            };
                            if let Err(error) = result {
                                eprintln!("Autostart: {error}");
                                auto.set_checked(!enabled)?;
                            }
                        }
                        "restart" => app.request_restart(),
                        "quit" => app.exit(0),
                        _ => {}
                    }
                    Ok(())
                };
                if let Err(err) = handle() {
                    eprintln!("Menu: {err}");
                }
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Failed to start WildPet")
        .run(|app, event| {
            if let tauri::RunEvent::ExitRequested { .. } = event {
                if let Some(window) = app.get_webview_window("pet") {
                    if let Err(err) = save_position(&window) {
                        eprintln!("Position: {err}");
                    }
                }
            }
        });
}
