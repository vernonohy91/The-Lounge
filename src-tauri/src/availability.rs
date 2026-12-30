use chrono::{Datelike, Duration, NaiveDate, Weekday};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

const MAX_MEMBERS: usize = 30;
const MAX_ID_LENGTH: usize = 80;

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AvailabilityStatus {
    Available,
    Maybe,
    Unavailable,
}

/// A member's explicit status for one local calendar date.
/// No row means "not updated", not "unavailable".
#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AvailabilityEntry {
    pub member_id: String,
    pub date: String,
    pub status: AvailabilityStatus,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DaySummary {
    pub date: String,
    pub available: usize,
    pub maybe: usize,
    pub unavailable: usize,
    pub not_updated: usize,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WeeklyAvailabilitySummary {
    pub week_start: String,
    pub total_members: usize,
    pub best_available_count: usize,
    pub best_dates: Vec<String>,
    pub days: Vec<DaySummary>,
}

#[derive(Default)]
struct DayCounts {
    available: usize,
    maybe: usize,
    unavailable: usize,
    submitted: usize,
}

/// Pure domain logic: no network, database, filesystem, or UI dependencies.
pub fn summarize_weekly_availability(
    week_start: &str,
    member_ids: &[String],
    entries: &[AvailabilityEntry],
) -> Result<WeeklyAvailabilitySummary, String> {
    if member_ids.is_empty() || member_ids.len() > MAX_MEMBERS {
        return Err(format!(
            "A circle must contain between 1 and {MAX_MEMBERS} members."
        ));
    }

    let mut known_members = HashSet::with_capacity(member_ids.len());
    for member_id in member_ids {
        let id = member_id.trim();
        if id.is_empty() || id.len() > MAX_ID_LENGTH {
            return Err("Every member ID must contain 1–80 characters.".to_string());
        }
        if !known_members.insert(id.to_string()) {
            return Err("The member list contains duplicate IDs.".to_string());
        }
    }

    let start = NaiveDate::parse_from_str(week_start, "%Y-%m-%d")
        .map_err(|_| "weekStart must be a valid date in YYYY-MM-DD format.".to_string())?;
    if start.weekday() != Weekday::Mon {
        return Err("weekStart must be a Monday.".to_string());
    }

    if entries.len() > member_ids.len() * 7 {
        return Err("There are more availability entries than member/day slots.".to_string());
    }

    let mut counts: Vec<DayCounts> = (0..7).map(|_| DayCounts::default()).collect();
    let mut seen_member_dates: HashSet<(String, NaiveDate)> = HashSet::with_capacity(entries.len());

    for entry in entries {
        let member_id = entry.member_id.trim();
        if !known_members.contains(member_id) {
            return Err("An availability entry belongs to a non-member.".to_string());
        }

        let date = NaiveDate::parse_from_str(&entry.date, "%Y-%m-%d")
            .map_err(|_| "Every availability date must use YYYY-MM-DD format.".to_string())?;
        let day_index = (date - start).num_days();
        if !(0..7).contains(&day_index) {
            return Err("An availability entry falls outside the selected week.".to_string());
        }

        let key = (member_id.to_string(), date);
        if !seen_member_dates.insert(key) {
            return Err("A member can submit only one status per day.".to_string());
        }

        let day = &mut counts[day_index as usize];
        day.submitted += 1;
        match entry.status {
            AvailabilityStatus::Available => day.available += 1,
            AvailabilityStatus::Maybe => day.maybe += 1,
            AvailabilityStatus::Unavailable => day.unavailable += 1,
        }
    }

    let days: Vec<DaySummary> = counts
        .into_iter()
        .enumerate()
        .map(|(index, day)| {
            let date = start + Duration::days(index as i64);
            DaySummary {
                date: date.format("%Y-%m-%d").to_string(),
                available: day.available,
                maybe: day.maybe,
                unavailable: day.unavailable,
                not_updated: member_ids.len() - day.submitted,
            }
        })
        .collect();

    let best_available_count = days.iter().map(|day| day.available).max().unwrap_or(0);

    let best_dates = if best_available_count == 0 {
        Vec::new()
    } else {
        days.iter()
            .filter(|day| day.available == best_available_count)
            .map(|day| day.date.clone())
            .collect()
    };

    Ok(WeeklyAvailabilitySummary {
        week_start: start.format("%Y-%m-%d").to_string(),
        total_members: member_ids.len(),
        best_available_count,
        best_dates,
        days,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(member_id: &str, date: &str, status: AvailabilityStatus) -> AvailabilityEntry {
        AvailabilityEntry {
            member_id: member_id.to_string(),
            date: date.to_string(),
            status,
        }
    }

    #[test]
    fn summarises_week_and_keeps_not_updated_distinct() {
        let members = vec!["a".to_string(), "b".to_string(), "c".to_string()];
        let entries = vec![
            entry("a", "2026-12-28", AvailabilityStatus::Available),
            entry("b", "2026-12-28", AvailabilityStatus::Maybe),
            entry("a", "2026-12-29", AvailabilityStatus::Unavailable),
        ];

        let summary = summarize_weekly_availability("2026-12-28", &members, &entries)
            .expect("valid weekly availability");

        assert_eq!(summary.total_members, 3);
        assert_eq!(summary.days[0].available, 1);
        assert_eq!(summary.days[0].maybe, 1);
        assert_eq!(summary.days[0].unavailable, 0);
        assert_eq!(summary.days[0].not_updated, 1);
        assert_eq!(summary.days[1].unavailable, 1);
        assert_eq!(summary.days[1].not_updated, 2);
        assert_eq!(summary.best_available_count, 1);
        assert_eq!(summary.best_dates, vec!["2026-12-28".to_string()]);
    }

    #[test]
    fn rejects_non_monday_week_start() {
        let members = vec!["a".to_string()];
        let result = summarize_weekly_availability("2026-12-29", &members, &[]);
        assert!(result.is_err());
    }

    #[test]
    fn rejects_duplicate_member_day_entries() {
        let members = vec!["a".to_string()];
        let entries = vec![
            entry("a", "2026-12-28", AvailabilityStatus::Available),
            entry("a", "2026-12-28", AvailabilityStatus::Maybe),
        ];
        let result = summarize_weekly_availability("2026-12-28", &members, &entries);
        assert!(result.is_err());
    }

    #[test]
    fn rejects_non_member_entries() {
        let members = vec!["a".to_string()];
        let entries = vec![entry(
            "outsider",
            "2026-12-28",
            AvailabilityStatus::Available,
        )];
        let result = summarize_weekly_availability("2026-12-28", &members, &entries);
        assert!(result.is_err());
    }

    #[test]
    fn rejects_dates_outside_the_selected_week() {
        let members = vec!["a".to_string()];
        let entries = vec![entry("a", "2027-01-04", AvailabilityStatus::Available)];
        let result = summarize_weekly_availability("2026-12-28", &members, &entries);
        assert!(result.is_err());
    }
}
