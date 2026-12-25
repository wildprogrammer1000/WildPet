use std::{collections::BTreeMap, fs};
use tauri::{
    menu::{CheckMenuItem, Submenu},
    Emitter, Manager, State, WebviewWindow, Wry,
};

type Characters = BTreeMap<String, String>;
const CATALOG: &str = include_str!("../../src/characters.json");
const DEFAULT: &str = "A";

pub struct Choices(Vec<(String, CheckMenuItem<Wry>)>);

fn saved_character(data: &[u8], catalog: &Characters) -> String {
    serde_json::from_slice::<String>(data)
        .ok()
        .filter(|id| catalog.contains_key(id))
        .unwrap_or_else(|| DEFAULT.to_owned())
}

#[tauri::command]
pub fn current_character(choices: State<'_, Choices>) -> Result<String, String> {
    for (id, item) in &choices.0 {
        if item.is_checked().map_err(|e| e.to_string())? {
            return Ok(id.clone());
        }
    }
    Ok(DEFAULT.into())
}

pub fn menu(window: &WebviewWindow) -> tauri::Result<Submenu<Wry>> {
    let catalog: Characters = serde_json::from_str(CATALOG)?;
    let dir = window.path().app_config_dir()?;
    let path = dir.join("character.json");
    let selected = saved_character(&fs::read(&path).unwrap_or_default(), &catalog);
    let menu = Submenu::new(window, "캐릭터 변경", true)?;
    let mut choices = Vec::new();
    for (id, name) in catalog {
        let item = CheckMenuItem::with_id(
            window,
            format!("character-{id}"),
            name,
            true,
            id == selected,
            None::<&str>,
        )?;
        menu.append(&item)?;
        choices.push((id, item));
    }
    window.manage(Choices(choices));
    window.app_handle().on_menu_event(move |app, event| {
        let Some(id) = event.id().as_ref().strip_prefix("character-") else {
            return;
        };
        let choices = app.state::<Choices>();
        if !choices.0.iter().any(|(value, _)| value == id) {
            return;
        }
        let apply = || -> tauri::Result<()> {
            // A checked menu item toggles itself off when selected again.
            for (value, item) in &choices.0 {
                item.set_checked(value == id)?;
            }
            app.emit("pet-character", id)?;
            fs::create_dir_all(&dir)?;
            fs::write(&path, serde_json::to_vec(id)?)?;
            Ok(())
        };
        if let Err(err) = apply() {
            eprintln!("Pet character: {err}");
        }
    });
    Ok(menu)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn saved_selection_must_be_in_the_catalog() {
        let catalog: Characters = serde_json::from_str(CATALOG).unwrap();
        assert_eq!(catalog.len(), 4);
        assert_eq!(catalog[DEFAULT], "새싹이");
        for id in catalog.keys() {
            assert_eq!(
                &saved_character(&serde_json::to_vec(id).unwrap(), &catalog),
                id
            );
        }
        for input in ["", "false", "\"old-cat\""] {
            assert_eq!(saved_character(input.as_bytes(), &catalog), DEFAULT);
        }
    }
}
