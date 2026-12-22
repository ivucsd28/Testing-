// Turns raw job titles into the filters people browse by. Pure functions, no I/O.

/** Checked in order: the first match wins. @type {[string, RegExp][]} */
const FUNCTIONS = [
  ["People and talent", /\b(recruit\w*|sourcer|talent|head of people|people (ops|operations|partner|team)|human resources|hr|hrbp)\b/i],
  ["Finance and legal", /\b(financ\w*|account(ant|ing)|controller|tax|treasury|audit\w*|legal|counsel|attorney|compliance|payroll|actuar\w*|underwrit\w*|billing analyst|fund)\b/i],
  ["Customer and support", /\b(customer|support|technical account manager|onboarding|implementation|client account|community)\b/i],
  ["Sales", /\b(sales|account (executive|manager|director)|business development|bdr|sdr|gtm|go.to.market|partner(ship)?s?|solutions? (architect(ure)?|engineer|consultant)|industry consultant|country launcher|pre-?sales|wholesaler|revenue|deal desk|renewals)\b/i],
  ["Marketing", /\b(marketing|marketer|growth|content|seo|brand|communications|social media|events?|developer (relations|advocate)|devrel|evangelist|copywriter|paid media|advertising)\b/i],
  ["Design", /\b(product designer|design(er| lead)?(?! engineer| verification| change)|ux|ui|creative|video editor|motion)\b/i],
  ["Data and AI", /\b(data (scien\w*|analy\w*|engineer\w*|platform)|machine learning|ml|ai|research(er)?|scientist|deep learning|perception|computer vision|analytics)\b/i],
  ["Hardware and robotics", /\b(hardware|mechanical|electrical|mechatronics|firmware|robot\w*|avionics|aero\w*|rf|antenna|manufactur\w*|technician|structur\w*|optical|optics|test engineer|harness|machinist|flight|assembl\w*|materials|propulsion|cnc)\b/i],
  ["Software engineering", /\b(engineer\w*|developer|software|sre|devops|infrastructure|full.?stack|backend|frontend|front-end|security|architect|cto|technical (lead|staff|writer)|mts|programmer|compute)\b/i],
  ["Product", /\b(product (manager|management|lead|owner|operations|marketing)|head of product|(director|vp),? (of )?product|pm|program manager|project manager|project coordinator)\b/i],
  ["Operations", /\b(operat\w*|supply chain|logistics|procurement|workplace|office|facilities|executive assistant|administrat\w*|chief of staff|manager|associate|analyst|strateg\w*|coordinator|specialist)\b/i],
];

export const FUNCTION_NAMES = [...FUNCTIONS.map(([name]) => name), "Other"];

export function jobFunction(title, team) {
  for (const [name, re] of FUNCTIONS) if (re.test(title)) return name;
  for (const [name, re] of FUNCTIONS) if (team && re.test(team)) return name;
  return "Other";
}

export const LEVEL_NAMES = ["Internship", "Early career", "Mid level or open", "Senior and lead"];

export function jobLevel(title, type, experience) {
  if (/\bintern(ship)?s?\b|\bco-?op\b/i.test(title) || type === "Internship") return "Internship";
  if (/\b(senior|sr\.?|staff|principal|lead|head|director|vp|vice president|chief|manager|counsel|architect|founding|president)\b/i.test(title)) {
    return /new grad/i.test(experience || "") && !/\b(senior|sr|staff|principal|head|director|vp|chief)\b/i.test(title) ? "Early career" : "Senior and lead";
  }
  if (/\b(junior|jr|new grad\w*|graduate|entry|early career|associate|apprentice|fellow)\b/i.test(title) || /new grad/i.test(experience || "")) return "Early career";
  return "Mid level or open";
}

export const isRemote = (location) => /\bremote\b|\banywhere\b/i.test(location || "");
export const isSanDiego = (location) => /san diego|la jolla|carlsbad|encinitas/i.test(location || "");
