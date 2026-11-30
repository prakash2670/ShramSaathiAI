import type { LanguageCode } from "../constants/languages";
import { getIndiaDate } from "../constants/workspace";
import type {
  AgentResult,
  ApprovalDecision,
  ApprovalRequest,
} from "../types/approval";
import type { Worker } from "../types/worker";
import { newId, readDemo, writeDemo } from "./demoStore";
import { getTodayJobs, getWorkspace } from "./workspace";

type Kind = "job" | "attendance" | "complete" | "advance" | "extra";
interface Draft {
  kind: Kind;
  household?: string;
  jobId?: string;
  amount?: number;
  time?: string;
  tasks?: string;
  days?: string[];
  missing?: string;
  candidateId?: string;
  paymentDay?: number;
  startDate?: string;
}
const lastHousehold = new Map<string, string>();
const drafts = new Map<string, Draft>();
const pending = new Map<
  string,
  {
    workerId: string;
    draft: Draft;
    approval: ApprovalRequest;
    language: LanguageCode;
    date: string;
  }
>();
export const words = (l: LanguageCode, en: string, hi: string, te: string) =>
  ({ en, hi, te })[l];
export function examples(l: LanguageCode) {
  return words(
    l,
    "Rule-based demo. Try: add job; attendance at Lotus; completed work at Lotus; advance 500 from Lotus; extra 200 at Lotus; today schedule; financial summary; date and time. Use fictional households only. Say cancel to discard an unfinished request.",
    "नियम-आधारित डेमो। उदाहरण: नया काम; Lotus में हाजिरी; Lotus काम पूरा; Lotus से अग्रिम 500; Lotus अतिरिक्त 200; आज का काम; हिसाब; तारीख समय। केवल काल्पनिक नाम उपयोग करें। रद्द से अनुरोध हटाएँ।",
    "నియమాల ఆధారిత డెమో. ఉదాహరణలు: కొత్త పని; Lotus హాజరు; Lotus పని పూర్తి; Lotus అడ్వాన్స్ 500; Lotus అదనపు 200; ఈరోజు పని; లెక్క; తేదీ సమయం. కల్పిత పేర్లు మాత్రమే వాడండి. రద్దు అని చెప్పవచ్చు.",
  );
}
const result = (
  text: string,
  approvals: ApprovalRequest[] = [],
): AgentResult => ({ text, approvals, conversationId: null });
export function detectDecision(input: string): ApprovalDecision | null {
  const s = input
    .toLowerCase()
    .normalize("NFC")
    .replace(/[.!?,।]/g, "")
    .trim();
  if (
    [
      "reject",
      "no",
      "cancel",
      "do not approve",
      "don't approve",
      "नहीं",
      "रद्द",
      "रद्द करें",
      "వద్దు",
      "కాదు",
      "రద్దు",
      "రద్దు చేయి",
      "రద్దు చేయండి",
    ].includes(s)
  )
    return "reject";
  if (
    [
      "approve",
      "yes",
      "confirm",
      "yes approve",
      "please approve",
      "हाँ",
      "हां",
      "मंजूर",
      "मंज़ूर",
      "मंजूर करें",
      "మంజూరు",
      "అవును",
      "ఆమోదించు",
      "ఆమోదించండి",
    ].includes(s)
  )
    return "approve";
  return null;
}
function digits(s: string) {
  return s.replace(/[०-९౦-౯]/g, (c) =>
    String(c.charCodeAt(0) - (c >= "౦" ? 0x0c66 : 0x0966)),
  );
}
function normalize(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}
function compact(s: string) {
  return normalize(s).replace(/\s/g, "");
}
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}
function similarity(a: string, b: string) {
  a = compact(a);
  b = compact(b);
  return a && b ? 1 - distance(a, b) / Math.max(a.length, b.length) : 0;
}
function numberIn(s: string, strict = false) {
  const normalized = digits(s).replace(/(?<=\d),(?=\d)/g, "");
  if (
    strict &&
    !/^(?:rs\.?|inr|₹)?\s*\d+(?:\.\d{1,2})?\s*(?:rupees?|rs\.?|रुपये|रुपए|रुपएँ|रुपया|రూపాయలు|రూపాయల)?[.!]?$/iu.test(
      normalized.trim(),
    )
  )
    return undefined;
  const matches = normalized.match(/-?\d+(?:\.\d+)?/g);
  return matches?.length === 1 ? Number(matches[0]) : undefined;
}
function spokenNumbers(text: string) {
  const vocabulary: Record<string, number> = {
    one: 1, first: 1, two: 2, second: 2, three: 3, third: 3,
    four: 4, fourth: 4, five: 5, fifth: 5, six: 6, sixth: 6,
    seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ninth: 9,
    ten: 10, tenth: 10, eleven: 11, eleventh: 11, twelve: 12, twelfth: 12,
    एक: 1, दो: 2, तीन: 3, आठ: 8, पहली: 1, तीसरी: 3,
    ఒకటి: 1, రెండు: 2, మూడు: 3, ఎనిమిది: 8, మొదటి: 1, మూడో: 3,
  };
  return digits(text).toLowerCase().replace(/[\p{L}\p{M}]+/gu, word =>
    vocabulary[word] === undefined ? word : String(vocabulary[word]))
    .replace(/(\d+)(?:st|nd|rd|th)\b/g, "$1");
}
function parseStartDate(text: string) {
  const natural = spokenNumbers(text).replace(/[.!।]+$/g, "").trim();
  const months = [
    ["january", "जनवरी", "జనవరి"], ["february", "फरवरी", "ఫిబ్రవరి"],
    ["march", "मार्च", "మార్చి"], ["april", "अप्रैल", "ఏప్రిల్"],
    ["may", "मई", "మే"], ["june", "जून", "జూన్"],
    ["july", "जुलाई", "జూలై"], ["august", "अगस्त", "ఆగస్టు"],
    ["september", "सितंबर", "సెప్టెంబర్"], ["october", "अक्टूबर", "అక్టోబర్"],
    ["november", "नवंबर", "నవంబర్"], ["december", "दिसंबर", "డిసెంబర్"],
  ];
  const match = natural.match(/^(\d{1,2})\s+(?:of\s+)?([^\d]+?)(?:\s+(\d{4}))?$/);
  if (!match) return natural;
  const month = months.findIndex(names => names.includes(match[2]));
  if (month < 0) return natural;
  return (match[3] ?? getIndiaDate().slice(0, 4)) + "-" + String(month + 1).padStart(2, "0") + "-" + match[1].padStart(2, "0");
}
function parseTime(text: string) {
  const natural = spokenNumbers(text).replace(/[.!।]+$/g, "").trim();
  const spoken = natural.match(/^(?:(सुबह|दोपहर|शाम|రాత్రి|ఉదయం|మధ్యాహ్నం|సాయంత్రం)\s*)?(\d{1,2})(?::([0-5]\d))?\s*(?:बजे|గంటలకు)?\s*(?:(?:in the )?(morning|afternoon|evening|night)|am|pm)?$/i);
  if (spoken && /morning|afternoon|evening|night|am|pm|सुबह|दोपहर|शाम|ఉదయం|మధ్యాహ్నం|సాయంత్రం|రాత్రి/i.test(natural)) {
    const hour = Number(spoken[2]);
    if (hour < 1 || hour > 12) return undefined;
    const pm = /afternoon|evening|night|pm|दोपहर|शाम|మధ్యాహ్నం|సాయంత్రం|రాత్రి/i.test(natural);
    return `${String(hour % 12 + (pm ? 12 : 0)).padStart(2, "0")}:${spoken[3] ?? "00"}`;
  }
  const m = digits(text)
    .trim()
    .match(/^(\d{1,2}):([0-5]\d)\s*(a\.?\s*m\.?|p\.?\s*m\.?)?$/i);
  if (!m) return undefined;
  let h = Number(m[1]);
  if (m[3]) {
    if (h < 1 || h > 12) return undefined;
    h = (h % 12) + (m[3].toLowerCase().startsWith("p") ? 12 : 0);
  } else if (h > 23) return undefined;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}
function parseDays(s: string): string[] | undefined {
  const all = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const names = [
    ["monday", "सोमवार", "సోమవారం"],
    ["tuesday", "मंगलवार", "మంగళవారం"],
    ["wednesday", "बुधवार", "బుధవారం"],
    ["thursday", "गुरुवार", "గురువారం"],
    ["friday", "शुक्रवार", "శుక్రవారం"],
    ["saturday", "शनिवार", "శనివారం"],
    ["sunday", "रविवार", "ఆదివారం"],
  ];
  const n = normalize(s);
  if (
    ["daily", "every day", "रोज", "प्रतिदिन", "రోజూ", "ప్రతిరోజు"].includes(n)
  )
    return all;
  if (["weekdays", "वार के दिन", "వారపు రోజులు"].includes(n))
    return all.slice(0, 5);
  const indices = names
    .map((variants, i) => (variants.some((v) => n.includes(v)) ? i : -1))
    .filter((i) => i >= 0);
  const range = s.match(/^(.+?)\s+(?:to|through|से|నుంచి|నుండి)\s+(.+)$/i);
  if (range) {
    const a = names.findIndex((v) => v.some((x) => normalize(range[1]) === x));
    const b = names.findIndex((v) =>
      v.some((x) => normalize(range[2]).replace(/ तक$| వరకు$/, "") === x),
    );
    if (a < 0 || b < 0) return undefined;
    return a <= b
      ? all.slice(a, b + 1)
      : [...all.slice(a), ...all.slice(0, b + 1)];
  }
  // Reject unfamiliar or exclusion wording rather than silently changing schedules.
  let rest = n;
  for (const variants of names)
    for (const name of variants) rest = rest.replace(name, " ");
  rest = rest.replace(/\b(?:and)\b|और|మరియు/g, " ").trim();
  return indices.length && !rest ? indices.map((i) => all[i]) : undefined;
}
function validDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export async function sendMessageToAgent(
  input: string,
  language: LanguageCode,
  worker: Worker,
): Promise<AgentResult> {
  const data = readDemo();
  if (data.activeId !== worker.id)
    throw new Error("Profile changed. Reopen Assistant.");
  const text = input.trim();
  const s = text.toLowerCase();
  const existing = [...pending.values()].find((p) => p.workerId === worker.id);
  if (existing) {
    const decision = detectDecision(text);
    return decision
      ? decide(existing.approval, decision, worker.id)
      : result(
          words(
            language,
            "Approve or reject the pending card first.",
            "पहले मंजूर या रद्द करें।",
            "ముందుగా ఆమోదించండి లేదా రద్దు చేయండి.",
          ),
          [existing.approval],
        );
  }
  if (
    detectDecision(text) === "reject" &&
    !(
      drafts.get(worker.id)?.missing === "confirm_household" &&
      !["cancel", "reject", "रद्द", "రద్దు"].includes(normalize(text))
    )
  ) {
    drafts.delete(worker.id);
    return result(
      words(
        language,
        "Cancelled. No records changed.",
        "रद्द। कोई रिकॉर्ड नहीं बदला।",
        "రద్దయింది. రికార్డులు మారలేదు.",
      ),
    );
  }
  if (
    /settle|closure|close contract|समझौता|ముగింపు|\b(?:don't|do not|not|yesterday|tomorrow)\b|नहीं|मत |कल |నిన్న|రేపు|వద్దు/.test(
      s,
    )
  )
    return result(examples(language));
  let draft = drafts.get(worker.id);
  if (!draft) {
    let kind: Kind | undefined;
    if (/add job|register.*job|new job|नया काम|काम जोड़|కొత్త పని/.test(s))
      kind = "job";
    else if (
      /^(?:show|what|how much|total|list|tell me|check|financial summary)\b/i.test(
        s,
      ) &&
      /advance|extra|salary|earning|balance|summary/.test(s)
    )
      kind = undefined;
    else if (/advance|अग्रिम|एडवांस|అడ్వాన్స్|ముందస్తు/.test(s))
      kind = "advance";
    else if (/extra|अतिरिक्त|అదనపు/.test(s)) kind = "extra";
    else if (/complete|finished|done|पूरा|పూర్తి/.test(s)) kind = "complete";
    else if (/attendance|present|हाजिरी|उपस्थित|హాజరు/.test(s))
      kind = "attendance";
    if (!kind) {
      if (/date|time|तारीख|समय|తేదీ|సమయం/.test(s))
        return result(
          new Intl.DateTimeFormat(language + "-IN", {
            dateStyle: "full",
            timeStyle: "short",
            timeZone: "Asia/Kolkata",
          }).format(new Date()),
        );
      const ws = await getWorkspace();
      if (
        /summary|balance|salary|earning|advance|extra|हिसाब|वेतन|कमाई|లెక్క|జీతం|ఆదాయం/.test(
          s,
        )
      )
        return result(
          words(
            language,
            "Monthly salary / Extras / Advances / Estimated balance",
            "मासिक वेतन / अतिरिक्त / अग्रिम / अनुमानित शेष",
            "నెల జీతం / అదనపు / అడ్వాన్స్ / అంచనా మిగులు",
          ) +
            `: ₹${ws.monthlySalary} / ₹${ws.totalExtra} / ₹${ws.totalAdvances} / ₹${ws.estimatedBalance}`,
        );
      if (/today|schedule|jobs|आज|काम|ఈరోజు|పని/.test(s))
        return result(
          ws.todayJobs.length
            ? ws.todayJobs
                .map(
                  (j) =>
                    `${j.start_time} — ${j.household_name}: ${j.tasks} (${ws.completedIds.has(j.id) ? "✓" : "—"})`,
                )
                .join("\n")
            : words(
                language,
                "No jobs scheduled today. Try add job.",
                "आज कोई काम नहीं। नया काम कहें।",
                "ఈరోజు పని లేదు. కొత్త పని అనండి.",
              ),
        );
      return result(examples(language));
    }
    draft = { kind };
    drafts.set(worker.id, draft);
  }
  const jobs = data.jobs.filter((j) => j.worker_id === worker.id && j.active);
  const ask = (field: string, en: string, hi: string, te: string) => {
    draft!.missing = field;
    return result(words(language, en, hi, te));
  };
  const amountKinds = ["job", "advance", "extra"];
  const list = jobs.map((j) => j.household_name).join(", ");
  const askHousehold = () =>
    ask(
      "household",
      `Which house is this for? ${list}.`,
      `कौन सा पंजीकृत घर? ${list}`,
      `ఏ నమోదైన ఇల్లు? ${list}`,
    );
  if (draft.kind !== "job" && !draft.jobId) {
    if (!jobs.length) {
      drafts.delete(worker.id);
      return result(
        words(
          language,
          "Register a household first.",
          "पहले नया काम जोड़ें।",
          "ముందుగా కొత్త పని నమోదు చేయండి.",
        ),
      );
    }
    if (draft.missing === "confirm_household") {
      const candidate = jobs.find((j) => j.id === draft!.candidateId);
      const yes =
        detectDecision(text) === "approve" ||
        [
          "yes it is",
          "yes that one",
          "correct",
          "हाँ वही",
          "అవును అదే",
        ].includes(normalize(text));
      if (yes && candidate) {
        draft.jobId = candidate.id;
        draft.household = candidate.household_name;
        draft.missing = undefined;
      } else if (detectDecision(text) === "reject") {
        draft.candidateId = undefined;
        return askHousehold();
      } else {
        draft.candidateId = undefined;
        draft.missing = "household";
      }
    }
    if (!draft.jobId) {
      const n = normalize(text);
      const matched = jobs.filter((j) =>
        ` ${n} `.includes(` ${normalize(j.household_name)} `),
      );
      if (matched.length > 1) return askHousehold();
      if (matched.length === 1) {
        draft.jobId = matched[0].id;
        draft.household = matched[0].household_name;
        if (!draft.missing && ["advance", "extra"].includes(draft.kind)) {
          const inline = numberIn(
            s.replace(matched[0].household_name.toLowerCase(), ""),
          );
          if (
            inline !== undefined &&
            inline > 0 &&
            inline <= 1000000 &&
            Math.abs(inline * 100 - Math.round(inline * 100)) < 0.000001
          )
            draft.amount = inline;
        }
      } else {
        let candidate: (typeof jobs)[number] | undefined;
        if (
          /previous work|previous job|last household|same house|पिछला काम|మునుపటి పని/.test(
            n,
          )
        )
          candidate =
            jobs.find((j) => j.id === lastHousehold.get(worker.id)) ??
            (jobs.length === 1 ? jobs[0] : undefined);
        else {
          const named =
            draft.missing === "household"
              ? text
              : text.match(/\b(?:from|at)\s+(.+)$/i)?.[1];
          if (named) {
            const ranked = jobs
              .map((j) => ({ j, score: similarity(named, j.household_name) }))
              .sort((a, b) => b.score - a.score);
            if (
              ranked[0]?.score >= 0.72 &&
              (!ranked[1] || ranked[0].score - ranked[1].score >= 0.12)
            )
              candidate = ranked[0].j;
          }
        }
        if (candidate) {
          draft.candidateId = candidate.id;
          return ask(
            "confirm_household",
            `Do you mean ${candidate.household_name}? Say yes or no.`,
            `क्या आपका मतलब ${candidate.household_name} है? हाँ या नहीं कहें।`,
            `మీ ఉద్దేశం ${candidate.household_name} అవునా? అవును లేదా కాదు అనండి.`,
          );
        }
        if (draft.missing === "household" || /\b(?:from|at)\s+/.test(n))
          return ask(
            "household",
            `I could not identify a registered household. Choose: ${list}. Or say cancel.`,
            `पंजीकृत घर नहीं मिला। चुनें: ${list}`,
            `నమోదైన ఇల్లు గుర్తించలేదు. ఎంచుకోండి: ${list}`,
          );
        return askHousehold();
      }
    }
  } else if (draft.kind === "job" && !draft.household) {
    if (draft.missing === "household" && text && !detectDecision(text))
      draft.household = text;
    else
      return ask(
        "household",
        "Whose house do you work at?",
        "आप किसके घर काम करते हैं?",
        "మీరు ఎవరి ఇంట్లో పని చేస్తారు?",
      );
  }
  if (amountKinds.includes(draft.kind) && draft.amount === undefined) {
    if (draft.missing === "amount") {
      const amount = numberIn(text, true);
      if (
        amount !== undefined &&
        Number.isFinite(amount) &&
        amount > 0 &&
        amount <= 1000000
      )
        draft.amount = amount;
    }
    if (draft.amount === undefined) {
      if (draft.kind === "job")
        return ask(
          "amount",
          "How much do you earn every month from this house?",
          "मासिक वेतन कितने रुपये है?",
          "నెల జీతం ఎన్ని రూపాయలు?",
        );
      if (draft.kind === "advance")
        return ask(
          "amount",
          "How much advance did you receive?",
          "कितना अग्रिम मिला?",
          "ఎంత అడ్వాన్స్ అందింది?",
        );
      return ask(
        "amount",
        "How much extra did you earn?",
        "कितनी अतिरिक्त कमाई हुई?",
        "ఎంత అదనపు సంపాదన వచ్చింది?",
      );
    }
  }
  if (draft.kind === "job") {
    if (
      jobs.some(
        (j) => normalize(j.household_name) === normalize(draft.household!),
      )
    ) {
      drafts.delete(worker.id);
      return result(
        words(
          language,
          "That household already exists. Request cancelled.",
          "यह घर पहले से मौजूद है। अनुरोध रद्द।",
          "ఆ ఇల్లు ఇప్పటికే ఉంది. అభ్యర్థన రద్దయింది.",
        ),
      );
    }
    if (draft.missing === "time") draft.time = parseTime(text);
    if (!draft.time)
      return ask(
        "time",
        "What time do you start working?",
        "आप कितने बजे काम शुरू करते हैं?",
        "మీరు ఎన్ని గంటలకు పని మొదలుపెడతారు?",
      );
    if (draft.missing === "tasks" && text && !detectDecision(text))
      draft.tasks = text;
    if (!draft.tasks)
      return ask(
        "tasks",
        "What work do you do at this house?",
        "क्या काम? जैसे सफाई।",
        "ఏ పని? ఉదా శుభ్రపరచడం.",
      );
    if (draft.missing === "days") draft.days = parseDays(s);
    if (!draft.days?.length)
      return ask(
        "days",
        "Which days of the week do you work there?",
        "कौन से दिन? रोज या सोमवार से शुक्रवार।",
        "ఏ రోజులు? ప్రతిరోజు లేదా సోమవారం నుంచి శుక్రవారం.",
      );
    if (draft.missing === "paymentDay") {
      const day = numberIn(spokenNumbers(text).replace(/(?:of )?(?:every|each) month|हर महीने|ప్రతి నెల/g, "").trim(), true);
      if (day !== undefined && Number.isInteger(day) && day >= 1 && day <= 31)
        draft.paymentDay = day;
    }
    if (draft.paymentDay === undefined)
      return ask(
        "paymentDay",
        "On which day of every month do you receive your salary?",
        "हर महीने किस तारीख को वेतन मिलता है?",
        "ప్రతి నెల ఏ తేదీన జీతం వస్తుంది?",
      );
    if (draft.missing === "startDate") {
      const date = ["today", "आज", "ఈరోజు"].includes(normalize(text))
        ? getIndiaDate()
        : parseStartDate(text);
      if (validDate(date)) draft.startDate = date;
    }
    if (!draft.startDate)
      return ask(
        "startDate",
        "From which date will you start working?",
        "आप किस तारीख से काम शुरू करेंगे?",
        "మీరు ఏ తేదీ నుంచి పని మొదలుపెడతారు?",
      );
  } else if (
    ["attendance", "complete"].includes(draft.kind) &&
    !getTodayJobs(jobs).some((j) => j.id === draft.jobId)
  ) {
    drafts.delete(worker.id);
    return result(
      words(
        language,
        "This household is not scheduled today. No changes.",
        "आज इस घर में काम नहीं है। कोई बदलाव नहीं।",
        "ఈరోజు ఈ ఇంటిలో పని లేదు. మార్పులు లేవు.",
      ),
    );
  }
  const fields =
    draft.kind === "job"
      ? {
          household_name: draft.household,
          monthly_salary: draft.amount,
          start_time: draft.time,
          tasks: draft.tasks,
          work_days: draft.days,
          start_date: draft.startDate,
          date_of_payment: draft.paymentDay,
        }
      : {
          household_name: draft.household,
          amount: draft.amount,
          work_date: getIndiaDate(),
          status: draft.kind === "attendance" ? "present" : draft.kind,
          completed: draft.kind === "complete" ? true : undefined,
        };
  const approval: ApprovalRequest = {
    type: "approval_request",
    id: newId(),
    name: draft.kind,
    display_name:
      words(language, "Review: ", "समीक्षा: ", "సమీక్ష: ") + draft.kind,
    arguments: JSON.stringify(fields),
    url: "local",
  };
  pending.set(approval.id, {
    workerId: worker.id,
    draft: { ...draft },
    approval,
    language,
    date: getIndiaDate(),
  });
  drafts.delete(worker.id);
  return result(
    words(
      language,
      "Would you like me to save these details?",
      "क्या मैं ये जानकारी सहेज दूँ?",
      "ఈ వివరాలను సేవ్ చేయమంటారా?",
    ),
    [approval],
  );
}
export function validApproval(a: ApprovalRequest, id: string) {
  const p = pending.get(a.id);
  return (
    !!p &&
    p.workerId === id &&
    p.approval.arguments === a.arguments &&
    readDemo().activeId === id
  );
}
export async function decide(
  a: ApprovalRequest,
  decision: ApprovalDecision,
  workerId: string,
): Promise<AgentResult> {
  if (!validApproval(a, workerId))
    throw new Error("Approval expired or profile changed.");
  const p = pending.get(a.id)!;
  if (decision === "reject") {
    pending.delete(a.id);
    return result(
      words(
        p.language,
        "Rejected. No records changed.",
        "रद्द। कोई रिकॉर्ड नहीं बदला।",
        "రద్దయింది. రికార్డులు మారలేదు.",
      ),
    );
  }
  if (decision !== "approve" || p.date !== getIndiaDate())
    throw new Error("Invalid or expired approval. Reject and try again.");
  const data = readDemo();
  const d = p.draft;
  if (d.kind === "job") {
    if (
      data.jobs.some(
        (j) =>
          j.worker_id === workerId &&
          normalize(j.household_name) === normalize(d.household!),
      )
    )
      throw new Error("Household already exists.");
    data.jobs.push({
      id: newId(),
      worker_id: workerId,
      household_name: d.household!,
      address: null,
      tasks: d.tasks!,
      start_time: d.time!,
      monthly_salary: d.amount!,
      date_of_payment: d.paymentDay!,
      active: true,
      work_days: d.days!,
      start_date: d.startDate!,
      end_date: null,
    });
  } else {
    const job = data.jobs.find(
      (j) => j.id === d.jobId && j.worker_id === workerId && j.active,
    );
    if (!job) throw new Error("Household unavailable.");
    if (d.kind === "advance")
      data.advances.push({
        id: newId(),
        job_id: job.id,
        amount: d.amount!,
        advance_date: p.date,
        notes: "Synthetic demo",
      });
    if (d.kind === "extra")
      data.extras.push({
        id: newId(),
        job_id: job.id,
        amount: d.amount!,
        work_date: p.date,
        description: "Synthetic demo",
      });
    if (d.kind === "attendance" || d.kind === "complete") {
      if (!getTodayJobs([job]).length)
        throw new Error("Job is not scheduled today.");
      const log = data.logs.find(
        (l) => l.job_id === job.id && l.work_date === p.date,
      );
      if (log) {
        log.status = "present";
        log.completed = log.completed || d.kind === "complete";
      } else
        data.logs.push({
          id: newId(),
          job_id: job.id,
          work_date: p.date,
          status: "present",
          completed: d.kind === "complete",
        });
    }
  }
  writeDemo(data);
  const savedJob =
    d.kind === "job"
      ? data.jobs.find(
          (j) => j.worker_id === workerId && j.household_name === d.household,
        )
      : data.jobs.find((j) => j.id === d.jobId && j.worker_id === workerId);
  if (savedJob) lastHousehold.set(workerId, savedJob.id);
  pending.delete(a.id);
  return result(
    words(
      p.language,
      "Approved and saved locally.",
      "मंजूर और स्थानीय रूप से सहेजा गया।",
      "ఆమోదించి స్థానికంగా సేవ్ చేశాము.",
    ),
  );
}
export async function startNewConversation(id: string) {
  drafts.delete(id);
  lastHousehold.delete(id);
  for (const [key, p] of pending) if (p.workerId === id) pending.delete(key);
}
