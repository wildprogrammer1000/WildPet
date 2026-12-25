use crate::speed::Speed;
use std::sync::Mutex;
use sysinfo::System;
use tauri::{menu::MenuItem, State, Wry};

pub struct Monitor {
    system: System,
    label: MenuItem<Wry>,
}

impl Monitor {
    pub fn new(label: MenuItem<Wry>) -> Result<Self, sysinfo::Error> {
        let mut system = System::new()?;
        // CPU usage is the delta between two readings, not a single snapshot.
        system.refresh_cpu_usage();
        Ok(Self { system, label })
    }
}

#[derive(serde::Serialize)]
pub struct Reading {
    cpu: f32,
    memory: f32,
}

fn read(system: &mut System) -> Reading {
    system.refresh_cpu_usage();
    system.refresh_memory();
    let memory = (100.0 * system.used_memory() as f64 / system.total_memory().max(1) as f64) as f32;
    Reading {
        cpu: system.global_cpu_usage().clamp(0., 100.),
        memory,
    }
}

#[derive(serde::Serialize)]
pub struct Sample {
    #[serde(flatten)]
    reading: Reading,
    speed: Speed,
}

#[tauri::command]
pub fn sample(
    state: State<'_, Mutex<Monitor>>,
    speed: State<'_, Mutex<Speed>>,
) -> Result<Sample, String> {
    let speed = *speed.lock().map_err(|e| e.to_string())?;
    let mut monitor = state.lock().map_err(|e| e.to_string())?;
    let reading = read(&mut monitor.system);
    let label = format!(
        "CPU {:.0}%   ·   메모리 {:.0}%",
        reading.cpu, reading.memory
    );
    let _ = monitor.label.set_text(label);
    Ok(Sample { reading, speed })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn live_system_reading() {
        let mut system = System::new().unwrap();
        system.refresh_cpu_usage();
        std::thread::sleep(std::time::Duration::from_secs(1));
        let r = read(&mut system);
        println!("CPU {}%, memory {}%", r.cpu, r.memory);
        assert!((0.0..=100.0).contains(&r.cpu));
        assert!(r.memory > 0.0 && r.memory <= 100.0);
    }
}
