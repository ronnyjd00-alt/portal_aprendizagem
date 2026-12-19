export type EventName =
  | 'onboarding_start' | 'onboarding_step_view' | 'onboarding_step_done' | 'onboarding_done'
  | 'signup_prompt_view' | 'signup_choice' | 'demo_answer' | 'demo_continue'
  | 'home_view' | 'continue_click' | 'track_open' | 'waitlist_join' | 'theme_change'
  | 'locale_change' | 'landing_view' | 'landing_start';

const KEY = 'portal.events.v1';
const CAMPAIGN = 'portal.campaign.v1';
const CONSENT = 'portal.analytics.consent.v1';
const MAX = 500;
const GA_ID = import.meta.env?.VITE_GA_MEASUREMENT_ID ?? '';
type Campaign = Record<string,string>;
type GWindow = Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};
let tagStarted = false;
let pending: {name:EventName;fields:Record<string,unknown>}[] = [];

export function captureCampaign(search = location.search) {
  const params = new URLSearchParams(search);
  const campaign: Campaign = {};
  for(const key of ['utm_source','utm_medium','utm_campaign','utm_content']){
    const value = params.get(key);
    // Campaign labels only. Never store full URLs, search queries or arbitrary parameters.
    if(value && /^[a-zA-Z0-9_-]{1,80}$/.test(value)) campaign[key] = value;
  }
  try{ if(Object.keys(campaign).length)sessionStorage.setItem(CAMPAIGN,JSON.stringify(campaign)); }catch{/* optional */}
}
function getCampaign():Campaign {
  try{return JSON.parse(sessionStorage.getItem(CAMPAIGN)||'{}')}catch{return {}}
}
export const analyticsConfigured = () => /^G-[A-Z0-9]+$/.test(GA_ID);
export function analyticsConsent(){
  try{return localStorage.getItem(CONSENT)==='yes'}catch{return false}
}
function googleTag(){
  if(!analyticsConfigured() || !analyticsConsent())return null;
  const w = window as GWindow;
  if(!tagStarted){
    w.dataLayer = w.dataLayer || [];
    w.gtag = function(){w.dataLayer!.push(arguments)};
    w.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    w.gtag('js',new Date());
    w.gtag('config',GA_ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    const tag=document.createElement('script');
    tag.async=true;
    tag.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;
    document.head.append(tag);
    tagStarted=true;
  }
  return w.gtag;
}
export function setAnalyticsConsent(allow:boolean){
  try{localStorage.setItem(CONSENT,allow?'yes':'no')}catch{return}
  if(!allow){
    (window as GWindow).gtag?.('consent','update',{analytics_storage:'denied'});
    pending=[];
    return;
  }
  const gtag=googleTag();
  if(gtag){
    gtag('consent','update',{analytics_storage:'granted'});
    for(const ev of pending)gtag('event',ev.name,ev.fields);
  }
  pending=[];
}
// Only anonymous funnel events and known fields go to the analytics provider.
function sendFunnel(name:EventName, data:Record<string,unknown> = {}){
  if(!['landing_view','landing_start','demo_answer','demo_continue'].includes(name))return;
  const fields:Record<string,unknown>={...getCampaign()};
  for(const key of ['phase','ok','first','assisted','destination']){
    const value=data[key];
    if(typeof value==='boolean'||typeof value==='number'||typeof value==='string'&&/^[a-zA-Z0-9_-]{1,32}$/.test(value))fields[key]=value;
  }
  if(!analyticsConfigured())return;
  const gtag=googleTag();
  if(gtag)gtag('event',name,fields);
  else if(name==='landing_view')pending=[{name,fields}];
}
export function track(name: EventName, data?: Record<string, unknown>) {
  const ev={name,data,at:new Date().toISOString(),campaign:getCampaign()};
  if(import.meta.env?.DEV)console.info('[evento]',name,data??'');
  try{
    const list=JSON.parse(localStorage.getItem(KEY)??'[]') as unknown[];
    list.push(ev);
    localStorage.setItem(KEY,JSON.stringify(list.slice(-MAX)));
  }catch{/* optional */}
  sendFunnel(name,data);
}
