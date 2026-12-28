// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  returnPractice:'Open the speaking mock test', upcomingReview:'Coming soon', askCharge:'Contact support about a charge',

  replyAddress:'Email for a reply', noteLabel:'Message', sendNote:'Send message', sendingNote:'Sending…', noteOk:'Message received. We’ll reply by email.', noteFailed:'Message not sent. Check your connection and try again.', noteInvalid:'Enter a valid email address and a message.', noteLimit:'Too many messages. Please try again later.',

  p1:'Where do you live?',p2:'What do you like most about your area?',p3:'Describe a place you enjoyed visiting. Say where it was, when you went, what you did there, and why you enjoyed the visit.',p4:'How can tourism affect the people who live in a popular destination?',p5:'What could cities do to make travel more sustainable?',
  s1:'What skill do you use most often?',s2:'Do you prefer learning by yourself or with other people? Why?',s3:'Describe a skill you would like to learn. Say what it is, why you want to learn it, how you would get started, and what might be difficult.',s4:'How has technology changed the way people learn new skills?',s5:'Should employers be responsible for helping workers learn throughout their careers?',
  intro:'Introduction and interview',longTurn:'Long turn',discussion:'Discussion',prepGuide:'Prepare for 1 minute, then speak for 1–2 minutes.',startPrep:'Start preparation',stopPrep:'End preparation',
  addFile:'Add recorded answer',replaceFile:'Replace second take with file',removeFile:'Remove file',
  playFirst:'Play answer',pauseFirst:'Pause answer',playSecond:'Play second take',pauseSecond:'Pause second take',seekFirst:'Seek first answer',seekSecond:'Seek second take',first:'Record first answer',second:'Record second take',replace:'Replace second take',stop:'Stop recording',processing:'Preparing playback…',permission:'Allow microphone access in your browser.',cancelMic:'Cancel microphone request',live:'Recording',timeUp:' — time to finish',badAudio:'No playable audio found. Try recording again or choose a WAV or MP3 file.',
  micDenied:'Microphone access blocked. Open this page directly and allow microphone access in browser and device settings, or choose an audio file.',
  noMic:'Microphone unavailable. Connect a microphone or close other apps using it, then retry or choose an audio file.',
  recorderUnavailable:'This browser cannot record audio here. Open the site over HTTPS in a current browser or choose an audio file.',
  launchFailed:'Recording could not start. Retry with another microphone or browser, or choose an audio file.',
  cantPlay:'Playback could not start. Press play to try again.',progress:'Speaking progress',part:'Part',setLabel:'Prompt set',places:'Places and travel',skills:'Skills and learning',previous:'Previous prompt',next:'Next prompt',restart:'First prompt',file:'Choose audio file',local:'Your recordings stay in this tab. Play them back before you leave.',
  sampleTitle:'Sample playback',trySample:'Try the recording',removeSample:'Clear sample',loadSample:'Preparing playback…',sampleFailure:'Could not open the sample. Check your connection and try again.',sampleSource:'Ashiel Mystery, chapter 2, read by Garth Comira',sampleCredit:'LibriSpeech, converted to WAV',sampleLicense:'CC BY 4.0',
  skip:'Skip to content', menu:'Menu',credit:'Built with ShipSite', practice:'Record an answer',questions:'Practice questions',
  // toolStart: "Start",
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
