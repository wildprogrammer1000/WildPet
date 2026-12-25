use serde::{Deserialize, Serialize};
use std::{fs, sync::Mutex};
use tauri::{
    menu::{CheckMenuItem, Submenu},
    Manager, WebviewWindow, Wry,
};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Source {
    Higher,
    Cpu,
    Memory,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Speed {
    source: Source,
    limit: u8,
}

const LIMITS: [u8; 3] = [8, 12, 16];

fn load(bytes: &[u8]) -> Speed {
    serde_json::from_slice::<Speed>(bytes)
        .ok()
        .filter(|speed| LIMITS.contains(&speed.limit))
        .unwrap_or(Speed {
            source: Source::Higher,
            limit: 12,
        })
}

pub fn menus(window: &WebviewWindow) -> tauri::Result<(Submenu<Wry>, Submenu<Wry>)> {
    let dir = window.path().app_config_dir()?;
    let path = dir.join("speed.json");
    let initial = load(&fs::read(&path).unwrap_or_default());
    window.manage(Mutex::new(initial));

    let source_menu = Submenu::new(window, "반응 기준", true)?;
    let limit_menu = Submenu::new(window, "최고 속도", true)?;
    let mut sources = Vec::new();
    let mut limits = Vec::new();
    for (value, label) in [
        (Source::Higher, "CPU와 메모리 중 높은 값"),
        (Source::Cpu, "CPU"),
        (Source::Memory, "메모리"),
    ] {
        let item = CheckMenuItem::new(window, label, true, initial.source == value, None::<&str>)?;
        source_menu.append(&item)?;
        sources.push((value, item));
    }
    for value in LIMITS {
        let label = if value == 12 {
            "초당 12타 (기본)".into()
        } else {
            format!("초당 {value}타")
        };
        let item = CheckMenuItem::new(window, label, true, initial.limit == value, None::<&str>)?;
        limit_menu.append(&item)?;
        limits.push((value, item));
    }
    window.app_handle().on_menu_event(move |app, event| {
        let source = sources.iter().find(|(_, item)| item.id() == event.id());
        let limit = limits.iter().find(|(_, item)| item.id() == event.id());
        if source.is_none() && limit.is_none() {
            return;
        }
        let current = {
            let state = app.state::<Mutex<Speed>>();
            let mut speed = state.lock().unwrap();
            if let Some((value, _)) = source {
                speed.source = *value;
            }
            if let Some((value, _)) = limit {
                speed.limit = *value;
            }
            *speed
        };
        let apply = || -> tauri::Result<()> {
            for (value, item) in &sources {
                item.set_checked(*value == current.source)?;
            }
            for (value, item) in &limits {
                item.set_checked(*value == current.limit)?;
            }
            fs::create_dir_all(&dir)?;
            fs::write(&path, serde_json::to_vec(&current)?)?;
            Ok(())
        };
        if let Err(err) = apply() {
            eprintln!("Pet speed: {err}");
        }
    });
    Ok((source_menu, limit_menu))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn presets_round_trip_and_invalid_values_fall_back() {
        let default = load(b"");
        assert_eq!(default.source, Source::Higher);
        assert_eq!(default.limit, 12);
        assert_eq!(load(br#"{"source":"cpu","limit":0}"#), default);
        for source in [Source::Higher, Source::Cpu, Source::Memory] {
            for limit in LIMITS {
                let speed = Speed { source, limit };
                assert_eq!(load(&serde_json::to_vec(&speed).unwrap()), speed);
            }
        }
    }
}
