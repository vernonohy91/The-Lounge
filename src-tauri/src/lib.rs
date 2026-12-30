//! Tauri IPC entry point. Keep commands thin; place product rules in domain modules.

mod availability;

use availability::{
    summarize_weekly_availability as summarize_week, AvailabilityEntry, WeeklyAvailabilitySummary,
};
use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    app_name: &'static str,
    version: &'static str,
}

#[tauri::command]
fn app_info() -> AppInfo {
    AppInfo {
        app_name: "The Lounge",
        version: env!("CARGO_PKG_VERSION"),
    }
}

/// Summarise member-owned availability for a Monday-starting local week.
///
/// Missing member/day entries are returned as `notUpdated`; they are never
/// interpreted as unavailable. Event RSVP is intentionally a separate model.
#[tauri::command]
fn summarize_weekly_availability(
    week_start: String,
    member_ids: Vec<String>,
    entries: Vec<AvailabilityEntry>,
) -> Result<WeeklyAvailabilitySummary, String> {
    summarize_week(&week_start, &member_ids, &entries)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            app_info,
            summarize_weekly_availability
        ])
        .run(tauri::generate_context!())
        .expect("failed to run The Lounge application");
}
