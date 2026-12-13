package main

import (
	"regexp"
	"strings"
	"time"
)

type seriesDay struct{ ID, EventID, Title, Venue, Date, Project, Description, DayLabel string }
type pair struct {
	Title         string
	First, Second seriesDay
}

var dayToken = regexp.MustCompile(`(?i)(?:^|[\s【(（「～_-])(?:day|d)[ ._-]*([1-9])(?:$|[\s】)）」～_-])`)

func dayName(s string) (string, string) {
	m := dayToken.FindStringSubmatchIndex(s)
	if m == nil {
		return "", ""
	}
	return strings.TrimSpace(s[:m[0]]), "Day " + s[m[2]:m[3]]
}
func pairDays(days []seriesDay) []pair {
	result := []pair{}
	for _, a := range days {
		title, day := dayName(a.Title)
		if title == "" || day != "Day 1" || a.Venue == "" || a.DayLabel != "" && a.DayLabel != day {
			continue
		}
		d, e := time.Parse("2006-01-02", a.Date)
		if e != nil {
			continue
		}
		next := d.AddDate(0, 0, 1).Format("2006-01-02")
		var other seriesDay
		n := 0
		for _, b := range days {
			base, mark := dayName(b.Title)
			if base != title || b.Venue != a.Venue {
				continue
			}
			if mark == "Day 1" && b.Date == a.Date {
				n++
			}
			if mark == "Day 2" && b.Date == next {
				other = b
				n++
			}
		}
		if n == 2 && other.ID != "" && other.Project == a.Project && other.Description == a.Description && (other.DayLabel == "" || other.DayLabel == "Day 2") {
			result = append(result, pair{title, a, other})
		}
	}
	return result
}
func (t tx) suggestions(y int) []pair {
	var days []seriesDay
	check(t.Raw("select s.id,s.event_id,e.title,s.venue,s.event_date::text as date,e.project,e.description,s.day_label from live_sessions s join live_events e on e.id=s.event_id where s.year=? and s.source_event_id is not null and not exists(select from live_sessions x where x.event_id=e.id and x.id<>s.id) order by s.event_date", y).Scan(&days).Error)
	return pairDays(days)
}

// Change the parent only. Preserve both ranking IDs, positions and session media.
func (t tx) groupDays(board string, y int, ids []string) {
	require(len(ids) > 0, "请选择归组建议")
	choices := map[string]pair{}
	for _, v := range t.suggestions(y) {
		choices[v.First.ID] = v
	}
	for _, id := range ids {
		v, ok := choices[id]
		require(ok, "归组建议已变化，请刷新")
		delete(choices, id)
		a, b := v.First, v.Second
		for _, s := range []seriesDay{a, b} {
			t.exec("update live_sessions s set original_title=coalesce(nullif(original_title,''),e.title),original_poster=coalesce(original_poster,e.poster_asset_id),day_label=?,updated_at=now() from live_events e where s.id=? and e.id=s.event_id", dayOf(s.Title), s.ID)
		}
		t.exec("update live_events set title=?,poster_asset_id=coalesce(poster_asset_id,(select poster_asset_id from live_events where id=?)),updated_at=now() where id=?", v.Title, b.EventID, a.EventID)
		t.moveParent(board, y, Action{SessionID: b.ID, Row: Row{EventID: a.EventID}})
	}
}
