export const COLORS = {
  primary: "#14603C",
  background: "#F7F8EF",
  white: "#FFFFFF",
  text: "#203B2C",
  muted: "#53675A",
  border: "#D6E0D4",
  lightGreen: "#E1EDE1",
  danger: "#B42318",
  warning: "#92400E",
};

const en = {
  home: "Home",
  today: "Today",
  assistant: "Speak",
  work: "My Work",
  hisab: "Earnings",
  profile: "My Profile",
  greeting: "Namaste",
  subtitle: "Your everyday work companion",
  salary: "Expected monthly salary",
  activeJobs: "Active jobs",
  todayJobs: "Today's jobs",
  quickActions: "Quick actions",
  speak: "Talk to your assistant",
  speakHint: "Speak in your own language",
  schedule: "Your daily schedule",
  completed: "Completed",
  pending: "Pending",
  noToday: "No work scheduled today",
  noJobs: "No jobs registered yet",
  addJob: "Add new job",
  monthly: "per month",
  date_of_payment: "Payment day",
  workingDays: "Working days",
  active: "Active",
  inactive: "Inactive",
  advances: "Advances",
  extra: "Extra earnings",
  balance: "Estimated remaining amount",
  monthSummary: "This month's overview",
  transactions: "Recent transactions",
  noTransactions: "No transactions this month",
  estimate: "Estimated earnings, not confirmed payments.",
  language: "Choose language",
  phone: "Phone number",
  version: "App version",
  help: "Help and support",
  helpText: "Use the voice assistant to manage your work.",
  loading: "Loading your information...",
  error: "Unable to load your information.",
  retry: "Try again",
  notProvided: "Not provided",
  attendance: "Ask about attendance",
  recordAdvance: "Ask about advances",
  recordExtra: "Ask about extra earnings",
  demoNote: "Rule-based demo. Synthetic records only; changes require approval.",
  back: "Back",
  future: "Upcoming",
};

type Dictionary = typeof en;

const hi: Dictionary = {
  home: "होम",
  today: "आज",
  assistant: "बोलें",
  work: "मेरे काम",
  hisab: "हिसाब",
  profile: "मेरी प्रोफ़ाइल",
  greeting: "नमस्ते",
  subtitle: "आपके रोज़ के काम का साथी",
  salary: "अनुमानित मासिक वेतन",
  activeJobs: "चालू काम",
  todayJobs: "आज के काम",
  quickActions: "ज़रूरी सेवाएँ",
  speak: "सहायक से बात करें",
  speakHint: "अपनी भाषा में बोलें",
  schedule: "आज के काम की सूची",
  completed: "पूरा हुआ",
  pending: "बाकी है",
  noToday: "आज कोई काम निर्धारित नहीं है",
  noJobs: "अभी कोई काम दर्ज नहीं है",
  addJob: "नया काम जोड़ें",
  monthly: "प्रति माह",
  date_of_payment: "वेतन का दिन",
  workingDays: "काम के दिन",
  active: "चालू",
  inactive: "बंद",
  advances: "अग्रिम राशि",
  extra: "अतिरिक्त कमाई",
  balance: "अनुमानित बाकी राशि",
  monthSummary: "इस महीने का हिसाब",
  transactions: "हाल के लेनदेन",
  noTransactions: "इस महीने कोई लेनदेन नहीं है",
  estimate: "यह अनुमानित कमाई है, प्राप्त भुगतान नहीं।",
  language: "भाषा चुनें",
  phone: "फ़ोन नंबर",
  version: "ऐप संस्करण",
  help: "सहायता",
  helpText: "अपने काम के लिए वॉइस सहायक का उपयोग करें।",
  loading: "जानकारी लोड हो रही है...",
  error: "जानकारी लोड नहीं हो सकी।",
  retry: "फिर कोशिश करें",
  notProvided: "उपलब्ध नहीं",
  attendance: "हाज़िरी के बारे में पूछें",
  recordAdvance: "अग्रिम राशि के बारे में पूछें",
  recordExtra: "अतिरिक्त कमाई के बारे में पूछें",
  demoNote: "नियम-आधारित डेमो। काल्पनिक रिकॉर्ड; बदलाव के लिए मंजूरी आवश्यक है।",
  back: "वापस",
  future: "आगामी",
};

const te: Dictionary = {
  home: "హోమ్",
  today: "నేడు",
  assistant: "మాట్లాడండి",
  work: "నా పనులు",
  hisab: "లెక్కలు",
  profile: "నా ప్రొఫైల్",
  greeting: "నమస్కారం",
  subtitle: "మీ రోజువారీ పనులకు తోడు",
  salary: "అంచనా నెల జీతం",
  activeJobs: "ప్రస్తుత పనులు",
  todayJobs: "నేటి పనులు",
  quickActions: "ముఖ్య సేవలు",
  speak: "సహాయకుడితో మాట్లాడండి",
  speakHint: "మీ భాషలో మాట్లాడండి",
  schedule: "నేటి పని వివరాలు",
  completed: "పూర్తయింది",
  pending: "పెండింగ్",
  noToday: "ఈ రోజు పనులు లేవు",
  noJobs: "ఇంకా పనులు నమోదు కాలేదు",
  addJob: "కొత్త పని జోడించండి",
  monthly: "నెలకు",
  date_of_payment: "జీతం ఇచ్చే రోజు",
  workingDays: "పని రోజులు",
  active: "కొనసాగుతోంది",
  inactive: "నిలిపివేయబడింది",
  advances: "అడ్వాన్సులు",
  extra: "అదనపు ఆదాయం",
  balance: "అంచనా మిగిలిన మొత్తం",
  monthSummary: "ఈ నెల లెక్కలు",
  transactions: "ఇటీవలి లావాదేవీలు",
  noTransactions: "ఈ నెల లావాదేవీలు లేవు",
  estimate: "ఇది అంచనా ఆదాయం మాత్రమే, అందిన జీతం కాదు.",
  language: "భాషను ఎంచుకోండి",
  phone: "ఫోన్ నంబర్",
  version: "యాప్ వెర్షన్",
  help: "సహాయం",
  helpText: "మీ పనులను నిర్వహించడానికి వాయిస్ సహాయకుడిని ఉపయోగించండి.",
  loading: "మీ సమాచారం లోడ్ అవుతోంది...",
  error: "సమాచారం లోడ్ కాలేదు.",
  retry: "మళ్లీ ప్రయత్నించండి",
  notProvided: "అందుబాటులో లేదు",
  attendance: "హాజరు గురించి అడగండి",
  recordAdvance: "అడ్వాన్స్ గురించి అడగండి",
  recordExtra: "అదనపు ఆదాయం గురించి అడగండి",
  demoNote: "నియమాల ఆధారిత డెమో. కల్పిత రికార్డులు; మార్పులకు ఆమోదం అవసరం.",
  back: "వెనక్కి",
  future: "రాబోయే పని",
};

export function getWorkspaceText(language: string) {
  const code = language.split("-")[0];

  if (code === "hi") return hi;
  if (code === "te") return te;

  return en;
}

export function formatMoney(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export function getIndiaDate(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatWeekdays(days: string[], language: string): string {
  const translations: Record<string, string[]> = {
    Monday: ["Monday", "सोमवार", "సోమవారం"],
    Tuesday: ["Tuesday", "मंगलवार", "మంగళవారం"],
    Wednesday: ["Wednesday", "बुधवार", "బుధవారం"],
    Thursday: ["Thursday", "गुरुवार", "గురువారం"],
    Friday: ["Friday", "शुक्रवार", "శుక్రవారం"],
    Saturday: ["Saturday", "शनिवार", "శనివారం"],
    Sunday: ["Sunday", "रविवार", "ఆదివారం"],
  };

  const code = language.split("-")[0];
  const index = code === "hi" ? 1 : code === "te" ? 2 : 0;

  return days.map((day) => translations[day]?.[index] ?? day).join(", ");
}
