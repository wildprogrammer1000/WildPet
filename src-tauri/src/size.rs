use std::fs;
use tauri::{
    menu::{CheckMenuItem, Submenu},
    LogicalSize, Manager, PhysicalPosition, WebviewWindow, Wry,
};

const PRESETS: [u32; 7] = [50, 75, 100, 125, 150, 175, 200];

fn dimensions(percent: u32) -> LogicalSize<u32> {
    // 224×196 preserves the 160×140 frame at every preset. Keep the readout independent.
    LogicalSize::new(224 * percent / 100, 196 * percent / 100 + 32)
}

fn saved_percent(data: &[u8]) -> u32 {
    serde_json::from_slice(data)
        .ok()
        .filter(|p| PRESETS.contains(p))
        .unwrap_or(100)
}

// Keep the nearer edge fixed so a pet in a corner grows into the screen.
// The work area and window bounds are physical pixels, including on Retina.
fn anchor(start: i32, old: u32, new: u32, origin: i32, length: u32) -> i32 {
    let offset = i64::from(start) - i64::from(origin);
    let aligned = if 2 * offset + i64::from(old) > i64::from(length) {
        offset + i64::from(old) - i64::from(new)
    } else {
        offset
    };
    origin + aligned.clamp(0, i64::from(length.saturating_sub(new))) as i32
}

fn resize(window: &WebviewWindow, percent: u32) -> tauri::Result<()> {
    let pos = window.outer_position()?;
    let old = window.outer_size()?;
    let monitor = window.current_monitor()?;
    let size = dimensions(percent);
    let new = size.to_physical::<u32>(window.scale_factor()?);
    window.set_size(size)?;
    if let Some(monitor) = monitor {
        let area = monitor.work_area();
        window.set_position(PhysicalPosition::new(
            anchor(
                pos.x,
                old.width,
                new.width,
                area.position.x,
                area.size.width,
            ),
            anchor(
                pos.y,
                old.height,
                new.height,
                area.position.y,
                area.size.height,
            ),
        ))?;
    }
    Ok(())
}

pub fn menu(window: &WebviewWindow) -> tauri::Result<Submenu<Wry>> {
    let dir = window.path().app_config_dir()?;
    let path = dir.join("size.json");
    let current = saved_percent(&fs::read(&path).unwrap_or_default());
    window.set_size(dimensions(current))?;

    let menu = Submenu::new(window, "펫 크기", true)?;
    let mut choices = Vec::new();
    for percent in PRESETS {
        let label = if percent == 100 {
            "100% (기본)".to_string()
        } else {
            format!("{percent}%")
        };
        let item = CheckMenuItem::with_id(
            window,
            format!("size-{percent}"),
            label,
            true,
            current == percent,
            None::<&str>,
        )?;
        menu.append(&item)?;
        choices.push((percent, item));
    }
    window.app_handle().on_menu_event(move |app, event| {
        let Some(&(percent, _)) = choices.iter().find(|(_, item)| item.id() == event.id()) else {
            return;
        };
        let Some(window) = app.get_webview_window("pet") else {
            return;
        };
        let apply = || -> tauri::Result<()> {
            resize(&window, percent)?;
            for (value, item) in &choices {
                item.set_checked(*value == percent)?;
            }
            fs::create_dir_all(&dir)?;
            fs::write(&path, serde_json::to_vec(&percent)?)?;
            super::save_position(&window)
        };
        if let Err(err) = apply() {
            eprintln!("Pet size: {err}");
        }
    });
    Ok(menu)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sizes_preserve_sprite_aspect_and_header() {
        for percent in PRESETS {
            let s = dimensions(percent);
            assert_eq!(s.width * 140, (s.height - 32) * 160);
            assert_eq!(saved_percent(percent.to_string().as_bytes()), percent);
        }
        assert_eq!(dimensions(100), LogicalSize::new(224, 228));
        assert_eq!(saved_percent(b"0"), 100);
        assert_eq!(saved_percent(b"bad"), 100);
    }

    #[test]
    fn resizing_respects_corners_and_secondary_monitors() {
        assert_eq!(anchor(1504, 208, 416, 0, 1728), 1296);
        assert_eq!(anchor(1296, 416, 208, 0, 1728), 1504);
        assert_eq!(anchor(-1700, 208, 416, -1728, 1728), -1700);
        assert_eq!(anchor(-200, 208, 416, -1728, 1728), -416);
        assert_eq!(anchor(0, 104, 416, 0, 320), 0);
    }
}
