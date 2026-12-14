// Starting wording for a new install, and the built-in sample items in the scrolling feed.
// TRACKER_EDITION=security keeps the original cybersecurity wording and sample headlines; anything else
// (the default) uses general wording. Everything here can be changed later in the gear menu; a site
// that has already saved its own wording keeps it.
export const EDITION = String(process.env.TRACKER_EDITION || '').trim().toLowerCase() === 'security' ? 'security' : 'general';

const EDITIONS = {
  general: {
    tracker_name: '⏱️ EVENT TRACKER ⏱️',
    tracker_subtitle: 'Days Since & Days Until',
    incident_type: 'Event',
    ticker_title: 'LATEST UPDATES',
    page_title: 'Event Tracker',
    last_label: 'LAST EVENT',
    tracker_incident: 'Event',          // default for new shared trackers
    main_counter: ['⏱️ MAIN TRACKER', 'Days since the last event'],
    feeds: ['Tips & Updates']
  },
  security: {
    tracker_name: '⚠️ INCIDENT TRACKER ⚠️',
    tracker_subtitle: 'Cyber Security Events',
    incident_type: 'Major Cyber Security Event',
    ticker_title: 'SECURITY EVENTS FEED',
    page_title: 'Incident Tracker',
    last_label: 'LAST INCIDENT',
    tracker_incident: 'Incident',
    main_counter: ['🚨 GLOBAL INCIDENT COUNTER', 'Organization-wide security incident tracker'],
    feeds: [
      'NVD - National Vulnerability Database',
      'SecurityFeed.io',
      'Microsoft Security Updates',
      'DarkWeb Intelligence',
      'GitHub Security Advisories'
    ]
  }
};

export const WORDING = EDITIONS[EDITION];

// What the browser needs for its fallbacks (sent with /api/global-settings)
export const wordingForClient = () => ({
  edition: EDITION,
  defaults: {
    tracker_name: WORDING.tracker_name,
    tracker_subtitle: WORDING.tracker_subtitle,
    incident_type: WORDING.incident_type,
    ticker_title: WORDING.ticker_title,
    page_title: WORDING.page_title,
    last_label: WORDING.last_label
  }
});
