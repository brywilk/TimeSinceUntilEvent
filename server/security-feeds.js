export const SAMPLE_SECURITY_EVENTS = [
  {
    title: 'CVE-2024-1234: Critical RCE in Popular Framework',
    severity: 'critical',
    source: 'NVD',
    url: 'https://nvd.nist.gov/'
  },
  {
    title: 'New Malware Campaign Targets Financial Institutions',
    severity: 'high',
    source: 'SecurityFeed',
    url: 'https://securityfeed.io/'
  },
  {
    title: 'Zero-Day Vulnerability in Windows Kernel Discovered',
    severity: 'critical',
    source: 'Microsoft',
    url: 'https://msrc.microsoft.com/'
  },
  {
    title: 'Major Data Breach Affects 5M Users',
    severity: 'critical',
    source: 'DarkWeb',
    url: 'https://www.bleepingcomputer.com/'
  },
  {
    title: 'Ransomware Group Leaks Stolen Data',
    severity: 'high',
    source: 'SecurityAlert',
    url: 'https://www.securityweek.com/'
  },
  {
    title: 'Phishing Campaign Impersonates PayPal',
    severity: 'medium',
    source: 'ThreatIntel',
    url: 'https://www.phishingtackle.com/'
  },
  {
    title: 'Supply Chain Attack Discovered in Popular Library',
    severity: 'high',
    source: 'GitHub',
    url: 'https://github.com/advisories'
  },
  {
    title: 'Botnet Takes Down Major DNS Provider',
    severity: 'critical',
    source: 'DDoS-Guard',
    url: 'https://ddos-guard.net/'
  },
  {
    title: 'API Vulnerability Exposes User Credentials',
    severity: 'high',
    source: 'HackerNews',
    url: 'https://news.ycombinator.com/'
  },
  {
    title: 'New Trojan Variant Discovered in Wild',
    severity: 'high',
    source: 'AV-Vendor',
    url: 'https://www.virustotal.com/'
  }
];

export async function fetchSecurityEvents() {
  // Return sample events - in production would fetch from real APIs
  // Could integrate with:
  // - NVD (National Vulnerability Database)
  // - SecurityFeed.io
  // - Shodan
  // - VirusTotal
  // - Twitter Security accounts
  // - Reddit r/cybersecurity
  
  return SAMPLE_SECURITY_EVENTS.sort(() => Math.random() - 0.5).slice(0, 5);
}
