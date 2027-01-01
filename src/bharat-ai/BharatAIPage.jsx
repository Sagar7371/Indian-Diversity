 import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bot, Camera, Check, Compass, Copy, ExternalLink, House, Languages, LoaderCircle, LogIn, MessageCircle, Mic, Send, Sparkles, Trophy, Trash2, X, Volume2, Pause, Play, Bookmark, BookmarkCheck, Pencil } from 'lucide-react';
import './bharatAI.css';
import './bharatAIThemes.css';
import { useCultureTheme } from '../components/useCultureTheme.js';
import { ThemeToggle } from '../components/ThemeExperience.jsx';
import { findDirectCultureTarget, foodDetails, normalizeCultureName } from './culturalLookup.js';
import { festivalRecords } from '../festivals/festivalData.js';
import { states } from '../stateData.js';
import { answerOfflineQuestion, compareOfflineCultures, createOfflineJourney, createOfflineQuiz, scoreOfflineQuiz } from './offlineCulture.js';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
const starterPrompts = ['Explore Rajasthan', 'Famous Indian festivals', 'Traditional Indian food', 'Tell me about folk dances', 'Compare two cultures', 'Plan a cultural trip'];
const routes = [
  ['/bharat-ai/chat','Ask Bharat AI',MessageCircle], ['/bharat-ai/image','Identify an image',Camera], ['/bharat-ai/quiz','Generate a quiz',Trophy], ['/bharat-ai/explain','Explain / translate',Languages], ['/bharat-ai/journey','My culture journey',Compass], ['/bharat-ai/compare','Compare cultures',ArrowRight], ['/bharat-ai/story','Tell me a story',Sparkles], ['/bharat-ai/recommendations','For you',Bot]
];

async function request(path, options = {}) {
  const token = localStorage.getItem('bharat-ai-token');
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type':'application/json' }), ...(token ? { Authorization:`Bearer ${token}` } : {}), ...options.headers };
  let response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try { response = await fetch(`${apiBase}/api/ai${path}`, { ...options, headers, signal: controller.signal }); }
    finally { clearTimeout(timeout); }
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Bharat AI is taking longer than expected. Please retry.');
    throw new Error('Bharat AI server se connection nahi ho raha. Ek terminal mein `npm run server` chalayein, phir retry karein.');
  }
  if (response.status === 204) return {};
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Unable to connect to Bharat AI right now. Please try again.');
  return data;
}

function Result({ value }) { return value ? <div className="bharatResult" aria-live="polite">{value}</div> : null; }
function ErrorNotice({ error, retry }) { return error ? <div className="bharatError" role="alert"><span>{error}</span>{retry && <button type="button" onClick={retry}>Retry</button>}</div> : null; }

function directCultureReply(target) {
  if (!target) return '';
  if (target.type === 'state') {
    const state = states.find((item) => normalizeCultureName(item.name) === normalizeCultureName(target.name));
    if (!state) return '';
    return { content:`${state.name} · ${state.region}\n\nLanguages: ${state.languages}\nFood: ${state.food}\nFestivals: ${state.festival}\nDance: ${state.dance}\nArt and craft: ${state.art}\nHeritage: ${state.heritage}\n\n${state.tradition}.` };
  }
  if (target.type === 'festival') {
    const festival = festivalRecords.find((item) => item.id === target.id);
    if (!festival) return '';
    const details = [festival.description || festival.shortDescription, festival.significance && `Why it matters: ${festival.significance}`, festival.traditions?.length && `Traditions: ${festival.traditions.join('; ')}`, festival.traditionalFoods?.length && `Foods: ${festival.traditionalFoods.join(', ')}`, festival.states?.length && `Observed in: ${festival.states.join(', ')}`].filter(Boolean);
    return { content:`${festival.name}\n\n${details.join('\n\n')}` };
  }
  if (target.type === 'food') {
    const food = foodDetails.find((item) => item.id === target.id);
    if (!food) return '';
    return { content:`${food.name} · ${food.region}\n\n${food.description}\n\nRegional context: ${food.background}\n\nIngredients and preparation: ${food.ingredients}\n\nFood traditions and recipes vary by region, community and household.`, imageUrl:food.imageUrl, imageCredit:food.imageCredit };
  }
  return '';
}

function googleSearchRequest(message, previousMessages = []) {
  const type = /\b(image|images|photo|photos|picture|pictures|visual)\b/i.test(message) ? 'image' : 'web';
  const genericFollowUp = /\b(another|more|one more|different)\b/i.test(message) && type === 'image';
  const previous = genericFollowUp
    ? [...previousMessages].reverse().find((item) => item.role === 'user' && !/^\s*(give me )?(another|more|one more|different)\s+(image|photo|picture)s?\s*$/i.test(item.content))?.content || ''
    : '';
  const source = previous || message;
  const query = source
    .replace(/\b(please|can you|could you|i want|give me|show me|find|search|google|web results|search results|image|images|photo|photos|picture|pictures|visual|of|for|about|another|more|one more|different)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim();
  return { query:query || source.trim(), type };
}

function isSimpleChatMessage(message) {
  const text = normalizeCultureName(message);
  const hindiText = String(message || '').trim().toLowerCase().replace(/[!?।,]+$/u, '').replace(/\s+/g, ' ');
  return /^(hi|hello|hey|namaste|namaskar|good morning|good afternoon|good evening|thanks|thank you|shukriya|dhanyavaad|help|what can you do|what do you do|who are you|what are you)( bharat ai)?$/.test(text)
    || /^(how are you|how are you doing|how('s| is) it going|how about you)$/.test(text)
    || /^(kaise ho|kaise hain|kaise hai|kese ho|kese hain|kaisa hai|kaisi ho|kaisa chal raha hai|kaise chal raha hai|kya haal hai|aap kaise ho|aap kaise hain|aap kaise hai|tum kaise ho|tum kaise hain|tum kaise ho aap)$/.test(text)
    || /^(नमस्ते|नमस्कार|हाय|हेलो|धन्यवाद|शुक्रिया)( भारत एआई)?$/u.test(hindiText)
    || /^(आप कैसे हैं|आप कैसे हो|तुम कैसे हो|कैसे हो|कैसी हो|क्या हाल है)$/u.test(hindiText)
    || /^(आप कौन हैं|आप कौन हो|तुम कौन हो|आप क्या कर सकते हैं|तुम क्या कर सकते हो)$/u.test(hindiText);
}

function localChatReply(message) {
  const text = normalizeCultureName(message);
  const hindiText = String(message || '').trim().toLowerCase().replace(/[!?।,]+$/u, '').replace(/\s+/g, ' ');
  const hindiScript = /[\u0900-\u097f]/.test(message);
  const hinglish = /\b(kya|hai|hain|batao|kaise|kaisa|kaisi|aap|tum|main|mera|mujhe|kripya|bhai|karo)\b/i.test(message);
  if (/^(how are you|how are you doing|how('s| is) it going|how about you)$/.test(text)) return 'I’m doing well, thanks for asking! 😊 How can I help you today?';
  if (/^(kaise ho|kaise hain|kaise hai|kese ho|kese hain|kaisa hai|kaisi ho|kaisa chal raha hai|kaise chal raha hai|kya haal hai|aap kaise ho|aap kaise hain|aap kaise hai|tum kaise ho|tum kaise hain|tum kaise ho aap)$/.test(text)) return 'Main badhiya hoon 😊 Aap batao, aaj kis baare mein help chahiye?';
  if (/^(आप कैसे हैं|आप कैसे हो|तुम कैसे हो|कैसे हो|कैसी हो|क्या हाल है)$/u.test(hindiText)) return 'मैं बढ़िया हूँ 😊 आप बताइए, आज किस बारे में मदद चाहिए?';
  if (/^(hi|hello|hey|namaste|namaskar|good morning|good afternoon|good evening)( bharat ai)?$/.test(text) || /^(नमस्ते|नमस्कार|हाय|हेलो)( भारत एआई)?$/u.test(hindiText)) {
    if (hindiScript) return 'नमस्ते! 🙏 मैं Bharat AI हूँ—भारत की संस्कृति के साथ सामान्य ज्ञान, कोडिंग, पढ़ाई और लेखन में भी मदद कर सकता हूँ। आप क्या जानना चाहेंगे?';
    if (hinglish) return 'Namaste! 🙏 Main Bharat AI hoon—India ki culture ke saath coding, studies, writing aur general questions mein bhi help kar sakta hoon. Kya poochhna chahoge?';
    return 'Namaste! 🙏 I’m Bharat AI, your cultural and knowledge assistant. I can help you explore India or answer general questions about coding, studies, writing and more. What would you like to know?';
  }
  if (/^(who are you|what are you)$/.test(text) || /^(आप कौन हैं|आप कौन हो|तुम कौन हो)$/u.test(hindiText)) return hindiScript ? 'मैं Bharat AI हूँ, Indian Diversity वेबसाइट का assistant। भारत की संस्कृति और heritage मेरी खासियत है, और मैं coding, पढ़ाई, लेखन तथा सामान्य सवालों में भी मदद कर सकता हूँ।' : hinglish ? 'Main Bharat AI hoon, Indian Diversity website ka assistant. India ki culture aur heritage mein meri khaas madad hai, aur main coding, studies, writing aur general questions mein bhi help kar sakta hoon.' : 'I’m Bharat AI, the assistant on Indian Diversity. I specialise in India’s cultures and heritage, and can also help with general knowledge, coding, studies and everyday questions.';
  if (/^(thanks|thank you|shukriya|dhanyavaad)$/.test(text) || /^(धन्यवाद|शुक्रिया)$/u.test(hindiText)) return hindiScript ? 'आपका स्वागत है! अब आप किस बारे में जानना चाहेंगे?' : hinglish ? 'Aapka swagat hai! Ab kis cheez ke baare mein jaanna chahenge?' : 'You’re welcome! What would you like to explore next?';
  if (/^(help|what can you do|what do you do)$/.test(text) || /^(आप क्या कर सकते हैं|तुम क्या कर सकते हो)$/u.test(hindiText)) return hindiScript ? 'भारत, राज्यों, त्योहारों, भोजन, भाषाओं, इतिहास और यात्रा के बारे में पूछें। मैं coding, पढ़ाई, लेखन, translation और दूसरे सामान्य विषयों में भी मदद कर सकता हूँ।' : hinglish ? 'India, states, festivals, food, languages, history aur travel ke baare mein poochho—or coding, padhai, writing, translation aur general topics par bhi.' : 'Ask me about India, its states, festivals, food, languages, history and travel—or ask general questions about programming, studies, writing, translation and more.';
  return 'Sorry, I’m having trouble connecting to the AI service right now. Please check the backend AI_API_KEY configuration and try again.';
}

function googleResultsUrl(query, type) {
  return `https://www.google.com/search?${type === 'image' ? 'tbm=isch&' : ''}q=${encodeURIComponent(query)}`;
}


function BharatDropdown({ name, value, defaultValue, onChange, options = [], ariaLabel }) {
  const normalized = options.map((item) => typeof item === 'string' ? { label:item, value:item } : item);
  const initial = value !== undefined ? value : (defaultValue !== undefined ? defaultValue : normalized[0]?.value ?? '');
  const [internalValue, setInternalValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selectedValue = value !== undefined ? value : internalValue;
  const selected = normalized.find((item) => String(item.value) === String(selectedValue)) || normalized[0];
  useEffect(() => {
    if (value === undefined) return;
    setInternalValue(value);
  }, [value]);
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeEscape = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeEscape);
    };
  }, [open]);
  const choose = (next) => {
    if (value === undefined) setInternalValue(next);
    onChange?.(next);
    setOpen(false);
  };
  return <div className={`bharatCustomDropdown${open ? ' isOpen' : ''}`} ref={rootRef}>
    {name && <input type="hidden" name={name} value={selectedValue}/>}
    <button type="button" className="bharatDropdownTrigger" aria-label={ariaLabel || selected?.label || 'Choose an option'} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
      <span>{selected?.label ?? selectedValue}</span><span className="bharatDropdownChevron" aria-hidden="true">⌄</span>
    </button>
    {open && <div className="bharatDropdownMenu" role="listbox" aria-label={ariaLabel || 'Options'}>
      {normalized.map((item) => <button type="button" role="option" aria-selected={String(item.value) === String(selectedValue)} className={`bharatDropdownOption${String(item.value) === String(selectedValue) ? ' isSelected' : ''}`} key={String(item.value)} onClick={() => choose(item.value)}>{item.label}</button>)}
    </div>}
  </div>;
}

export default function BharatAIPage({ embedded = false, compact = false, initialTool = 'chat', initialPrompt = '', onInitialPromptSent, onClose }) {
  const [theme, setTheme] = useCultureTheme();
  const location = useLocation(); const navigate = useNavigate(); const tool = location.pathname.split('/').filter(Boolean)[1] || 'chat';
  const [embeddedPath, setEmbeddedPath] = useState(`/bharat-ai/${initialTool}`);
  const currentPath = embedded ? embeddedPath : location.pathname;
  const currentTool = embedded ? (currentPath.split('/').filter(Boolean)[1] || 'chat') : tool;
  const aiNavigate = (path) => embedded ? setEmbeddedPath(path) : navigate(path);
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [result, setResult] = useState(null);
  const [messages, setMessages] = useState(() => { try { return JSON.parse(localStorage.getItem('bharat-ai-guest-chat') || '[]'); } catch { return []; } });
  const [conversationId, setConversationId] = useState(null); const [draft, setDraft] = useState(''); const [token, setToken] = useState(() => localStorage.getItem('bharat-ai-token') || '');
  const indianRegions = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];
  const detectedStates = draft.trim().length >= 2 ? indianRegions.filter((name) => name.toLowerCase().startsWith(draft.trim().toLowerCase()) || (draft.trim().length >= 3 && name.toLowerCase().includes(draft.trim().toLowerCase()))).slice(0, 5) : [];
  const detectedState = detectedStates.find((name) => name.toLowerCase() === draft.trim().toLowerCase()) || (detectedStates.length === 1 ? detectedStates[0] : '');
  const stateQuestionTemplates = ['What are the famous historical places in {state}?','What are the traditional foods of {state}?','Which festivals are celebrated in {state}?','Tell me about the folk dances and music of {state}.','What are the famous temples, forts and monuments in {state}?','What makes {state}’s culture unique?'];
  const stateSuggestions = detectedState ? stateQuestionTemplates.map((item) => item.replaceAll('{state}', detectedState)) : [];
  const [responseMode, setResponseMode] = useState('Culture'); const [responseLanguage, setResponseLanguage] = useState('Auto'); const [usageInfo, setUsageInfo] = useState(null); const [bookmarkedIds, setBookmarkedIds] = useState([]); const [savedAnswers, setSavedAnswers] = useState([]); const [showSavedAnswers, setShowSavedAnswers] = useState(false);
  const [failedChat, setFailedChat] = useState('');
  const [activeMessageMenu, setActiveMessageMenu] = useState(null); const [copiedMessage, setCopiedMessage] = useState(null);
  const [activeSpeechIndex, setActiveSpeechIndex] = useState(null);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [speechElapsed, setSpeechElapsed] = useState(0);
  useEffect(() => {
    if (activeSpeechIndex === null || speechPaused) return undefined;
    const timer = window.setInterval(() => setSpeechElapsed((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, [activeSpeechIndex, speechPaused]);
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  const startMessageSpeech = (message, index) => {
    if (!('speechSynthesis' in window)) { setError('Audio playback is not supported in this browser.'); return; }
    window.speechSynthesis.cancel();
    setSpeechElapsed(0);
    setSpeechPaused(false);
    setActiveSpeechIndex(index);
    const utterance = new SpeechSynthesisUtterance(message.content || '');
    utterance.lang = ({Hindi:'hi-IN',Hinglish:'hi-IN',Bengali:'bn-IN',Tamil:'ta-IN',Telugu:'te-IN',Marathi:'mr-IN',Gujarati:'gu-IN',Punjabi:'pa-IN',Malayalam:'ml-IN',Kannada:'kn-IN'})[responseLanguage] || 'en-IN';
    utterance.onend = () => { setActiveSpeechIndex((current) => current === index ? null : current); setSpeechPaused(false); };
    utterance.onerror = () => { setActiveSpeechIndex((current) => current === index ? null : current); setSpeechPaused(false); };
    window.speechSynthesis.speak(utterance);
  };
  const toggleMessageSpeech = (message, index) => {
    if (activeSpeechIndex !== index) { startMessageSpeech(message, index); return; }
    if (speechPaused) { window.speechSynthesis.resume(); setSpeechPaused(false); }
    else { window.speechSynthesis.pause(); setSpeechPaused(true); }
  };
  const [recentConversations, setRecentConversations] = useState([]); const [showRecent, setShowRecent] = useState(false);
  const [authOpen, setAuthOpen] = useState(false); const [authMode, setAuthMode] = useState('login'); const [authForm, setAuthForm] = useState({ name:'',email:'',password:'' }); const [authError, setAuthError] = useState('');
  const [image, setImage] = useState(null); const [imagePreview, setImagePreview] = useState(''); const [quiz, setQuiz] = useState(null); const [answers, setAnswers] = useState({}); const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null); const [nextDifficulty, setNextDifficulty] = useState('');
  const [journeySteps, setJourneySteps] = useState([]); const [journeyNext, setJourneyNext] = useState('');
  const bottomRef = useRef(null); const fileRef = useRef(null); const workspaceRef = useRef(null);
  const initialPromptSentRef = useRef(false);
  useEffect(() => { localStorage.setItem('bharat-ai-guest-chat', JSON.stringify(messages.slice(-30))); const list = bottomRef.current?.parentElement; if (list) list.scrollTo({ top:list.scrollHeight, behavior:'smooth' }); }, [messages]);
  useEffect(() => { setError(''); setResult(null); if (embedded && workspaceRef.current) workspaceRef.current.scrollTop = 0; }, [currentTool, embeddedPath, embedded]);
  useEffect(() => { if (!token) { setUsageInfo(null); return; } request('/usage').then(setUsageInfo).catch(() => {}); }, [token]);

  const run = async (work) => { setLoading(true); setError(''); setResult(null); try { return await work(); } catch (e) { setError(e.message || 'Unable to connect to Bharat AI right now. Please try again.'); return null; } finally { setLoading(false); } };
  const searchGoogle = async (message, history = messages) => {
    const search = googleSearchRequest(message, history);
    const response = await run(() => request('/search', { method:'POST', body:JSON.stringify(search) }));
    if (!response) {
      const target = findDirectCultureTarget(search.query, festivalRecords);
      const local = search.type === 'image' ? directCultureReply(target) : null;
      setError(''); setFailedChat('');
      setMessages((old) => [...old, { role:'assistant', content:local?.content || `I couldn’t load results inside chat. Open Google ${search.type === 'image' ? 'Images' : 'Search'} for “${search.query}” to see the latest results.`, ...(local?.imageUrl ? { imageUrl:local.imageUrl, imageCredit:local.imageCredit } : {}), googleUrl:googleResultsUrl(search.query, search.type), searchType:search.type, time:new Date().toISOString() }]);
      return;
    }
    setFailedChat('');
    const kind = search.type === 'image' ? 'Google Images' : 'Google Search';
    const local = !response.configured && search.type === 'image' ? directCultureReply(findDirectCultureTarget(search.query, festivalRecords)) : null;
    const content = response.configured
      ? (response.results.length ? `Here are a few ${kind} results for “${response.query}”. Open a result for more information.` : `Google did not return results for “${response.query}”. Try a different search.`)
      : `I found a${search.type === 'image' ? 'n image' : ' search'} for “${response.query}”. Open Google for more results.`;
    setError('');
    setMessages((old) => [...old, { role:'assistant', content:local?.content || content, ...(local?.imageUrl ? { imageUrl:local.imageUrl, imageCredit:local.imageCredit } : {}), googleUrl:response.googleUrl, searchType:search.type, searchResults:response.results, time:new Date().toISOString() }]);
  };
  const sendChat = async (text = draft) => {
    const message = text.trim(); if (loading) return; if (!message) { setError(''); setFailedChat(''); return; }
    const greeting = isSimpleChatMessage(message);
    if (greeting) {
      setDraft(''); setError(''); setFailedChat('');
      setMessages((old) => [...old, { role:'user', content:message, time:new Date().toISOString() }, { role:'assistant', content:localChatReply(message), time:new Date().toISOString() }]);
      return;
    }
    const wantsSearch = /\b(image|images|photo|photos|picture|pictures|visual|search results|google search|search for|look up online|find online)\b/i.test(message);
    if (wantsSearch) {
      setDraft(''); setError(''); setFailedChat('');
      const history = messages;
      setMessages((old) => [...old, { role:'user', content:message, time:new Date().toISOString() }]);
      await searchGoogle(message, history);
      return;
    }
    const directTarget = findDirectCultureTarget(message, festivalRecords);
    const directReply = directCultureReply(directTarget);
    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setDraft(''); setMessages((old) => [...old, { role:'user', content:message, clientMessageId, time:new Date().toISOString() }]);
    if (directReply?.content) {
      setFailedChat(''); setError('');
      setMessages((old) => [...old, { role:'assistant', ...directReply, time:new Date().toISOString() }]);
      return;
    }
    const offlineAnswer = answerOfflineQuestion(message);
    if (offlineAnswer) {
      setFailedChat(''); setError('');
      setMessages((old) => [...old, { role:'assistant', content:offlineAnswer, time:new Date().toISOString() }]);
      return;
    }
    setFailedChat(message);
    const history = messages.filter((item) => ['user','assistant'].includes(item.role) && item.content?.trim()).slice(-12).map(({ role, content }) => ({ role, content:content.slice(0,2000) }));
    const response = await run(() => request('/chat', { method:'POST', body:JSON.stringify({ message, messages:history, language:responseLanguage, mode:responseMode, ...(conversationId ? { conversationId } : {}) }) }));
    if (response) { setFailedChat(''); if (response.usage) setUsageInfo(response.usage); if (response.conversationId) setConversationId(response.conversationId); setMessages((old) => [...old.map((item)=>item.clientMessageId===clientMessageId?{...item,serverMessageId:response.userMessageId}:item), { role:'assistant', content:response.reply, related:response.related || [], citations:response.citations || [], serverMessageId:response.assistantMessageId, time:new Date().toISOString() }]); }
    else setFailedChat(message);
  };
  useEffect(() => {
    const prompt = initialPrompt.trim();
    if (!embedded || !prompt || initialPromptSentRef.current) return;
    initialPromptSentRef.current = true;
    sendChat(prompt);
    onInitialPromptSent?.();
  }, [embedded, initialPrompt]);
  const retryChat = async () => {
    if (!failedChat || loading) return;
    const greeting = isSimpleChatMessage(failedChat);
    if (greeting) { setError(''); setFailedChat(''); setMessages((old) => [...old, { role:'assistant', content:localChatReply(failedChat), time:new Date().toISOString() }]); return; }
    if (/\b(image|images|photo|photos|picture|pictures|visual|search results|google search|search for|look up online|find online)\b/i.test(failedChat)) {
      await searchGoogle(failedChat);
      return;
    }
    const directReply = directCultureReply(findDirectCultureTarget(failedChat, festivalRecords));
    if (directReply?.content) {
      setError(''); setFailedChat('');
      setMessages((old) => [...old, { role:'assistant', ...directReply, time:new Date().toISOString() }]);
      return;
    }
    const retryHistory=messages.slice(0,-1).filter((item)=>['user','assistant'].includes(item.role)&&item.content?.trim()).slice(-12).map(({role,content})=>({role,content:content.slice(0,2000)}));
    const response=await run(()=>request('/chat',{method:'POST',body:JSON.stringify({message:failedChat,messages:retryHistory,language:responseLanguage,mode:responseMode,...(conversationId?{conversationId}:{})})}));
    if(response){setFailedChat('');if(response.conversationId)setConversationId(response.conversationId);setMessages(old=>{const latestUserIndex=old.map((item)=>item.role).lastIndexOf('user');const updated=old.map((item,index)=>index===latestUserIndex&&item.content===failedChat?{...item,serverMessageId:response.userMessageId}:item);return [...updated,{role:'assistant',content:response.reply,related:response.related||[],serverMessageId:response.assistantMessageId,time:new Date().toISOString()}];});}
    else setFailedChat(failedChat);
  };
  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setError('Voice input is not supported in this browser. You can type your question instead.'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = ({ Hindi:'hi-IN', Hinglish:'hi-IN', Bengali:'bn-IN', Tamil:'ta-IN', Telugu:'te-IN', Marathi:'mr-IN', Gujarati:'gu-IN', Punjabi:'pa-IN', Malayalam:'ml-IN', Kannada:'kn-IN' })[responseLanguage] || 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => { setDraft((current) => `${current}${current ? ' ' : ''}${event.results[0][0].transcript}`); setError(''); };
    recognition.onerror = () => setError('Voice input could not hear you. Please try again or type your question.');
    recognition.start();
  };
  const submitEmbeddedPrompt = (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || loading) return;
    aiNavigate('/bharat-ai/chat');
    sendChat(message);
  };
  const newChat = () => { setMessages([]); setConversationId(null); setFailedChat(''); localStorage.removeItem('bharat-ai-guest-chat'); setError(''); };
  const copyMessage = async (content, index) => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(content || '');
      else { const field=document.createElement('textarea');field.value=content||'';document.body.appendChild(field);field.select();document.execCommand('copy');field.remove(); }
      setCopiedMessage(index); setTimeout(()=>setCopiedMessage(null),1600);
    } catch { setError('Could not copy this message. Please select and copy it manually.'); }
  };
  const deleteMessage = async (message, index) => {
    if (message.serverMessageId && conversationId && token) {
      try { await request(`/conversations/${conversationId}/messages/${message.serverMessageId}`,{method:'DELETE'}); }
      catch (e) { setError(e.message || 'Could not delete this message.'); return; }
    }
    setMessages((current)=>current.filter((_,messageIndex)=>messageIndex!==index));
    setActiveMessageMenu(null);setCopiedMessage(null);setError('');
  };
  const loadRecent = async () => { setShowRecent(value=>!value); if(!showRecent){const data=await run(()=>request('/conversations'));if(data)setRecentConversations(data.conversations||[]);} };
  const loadSavedAnswers = async () => { const opening=!showSavedAnswers; setShowSavedAnswers(opening); if(opening){const data=await run(()=>request('/bookmarks'));if(data)setSavedAnswers(data.bookmarks||[]);} };
  const openConversation = async (id) => { const data=await run(()=>request(`/conversations/${id}`));if(data){setConversationId(id);setMessages((data.conversation.messages||[]).map(message=>({...message,serverMessageId:message._id,time:message.createdAt})));setShowRecent(false);} };
  const renameConversation = async (item) => { const title=window.prompt('Rename conversation',item.title||'Cultural conversation'); if(!title?.trim())return; try{const data=await request(`/conversations/${item._id}`,{method:'PATCH',body:JSON.stringify({title:title.trim()})});setRecentConversations(rows=>rows.map(row=>row._id===item._id?{...row,...data.conversation}:row));}catch(e){setError(e.message||'Could not rename conversation.');} };

  const deleteConversation = async (id) => { try { await request(`/conversations/${id}`,{method:'DELETE'});setRecentConversations(rows=>rows.filter(row=>row._id!==id));if(conversationId===id)newChat(); } catch(e) {setError(e.message);} };
  const submitAuth = async (event) => { event.preventDefault(); setAuthError(''); try { const data = await request(`/auth/${authMode === 'register' ? 'register' : 'login'}`, { method:'POST', body:JSON.stringify(authForm) }); localStorage.setItem('bharat-ai-token',data.token); setToken(data.token); setAuthOpen(false); setAuthForm({ name:'',email:'',password:'' }); } catch (e) { setAuthError(e.message); } };

  const generateQuiz = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const generated=createOfflineQuiz(form.get('topic'),Number(form.get('count')),form.get('difficulty')); setQuiz(generated);setAnswers({});setQuizSubmitted(false);setQuizScore(null);setNextDifficulty('');setError(''); };
  const submitQuiz = async () => {
    if (!quiz) return;
    if (quiz.local) {
      const score = scoreOfflineQuiz(quiz, answers);
      setQuiz((current)=>({...current,questions:score.questions}));setQuizScore(score.score);setNextDifficulty(score.nextDifficulty);setQuizSubmitted(true);return;
    }
    const data=await run(()=>request('/quiz/submit',{method:'POST',body:JSON.stringify({quizId:quiz.quizId,answers:quiz.questions.map((_,i)=>answers[i]||'')})}));if(data){setQuiz(current=>({...current,questions:current.questions.map((question,index)=>({...question,...data.results[index]}))}));setQuizScore(data.score);setNextDifficulty(data.nextDifficulty);setQuizSubmitted(true);}
  };
  const analyzeImage = async (event) => { event.preventDefault(); if(!image) return; const form=new FormData(); form.append('image',image); const data=await run(()=>request('/analyze-image',{method:'POST',body:form})); if(data)setResult(data.identification); };
  const createJourney = async (event) => { event.preventDefault(); const interests=new FormData(event.currentTarget).get('interests');setJourneySteps(createOfflineJourney(interests));setJourneyNext('');setError(''); };
  const markExplored = async (step) => { if(token) { try { await request('/journey/explore',{method:'POST',body:JSON.stringify({state:step.state,category:step.category})}); } catch { /* Keep navigation available if activity sync is unavailable. */ } } else { try { const recent=JSON.parse(localStorage.getItem('bharat-ai-explored-states')||'[]'); localStorage.setItem('bharat-ai-explored-states',JSON.stringify([...new Set([...recent,step.state])])); } catch { /* Browser storage can be disabled. */ } } navigate(`/state/${encodeURIComponent(step.state)}`); };
  const getNextJourneyStep = async () => { const next=states.find((item)=>!journeySteps.some((step)=>step.state===item.name));setJourneyNext(next?`Next, explore ${next.name}: ${next.tradition}. Try ${next.food} and learn about ${next.festival}.`:'You have explored every state in this suggested path. Start a new journey with a different interest.');setError(''); };
  const compareCultures = (event) => { event.preventDefault();const form=new FormData(event.currentTarget);setResult(compareOfflineCultures(form.get('first'),form.get('second')));setError(''); };
  const textAction = (path, body, key) => async (event) => { event.preventDefault(); const form=new FormData(event.currentTarget); const payload=Object.fromEntries(form.entries()); const data=await run(()=>request(path,{method:'POST',body:JSON.stringify(payload)})); if(data)setResult(data[key]); };

  return <div className={`bharatPage bharatTheme-${theme}${embedded ? ' bharatEmbedded' : ''}${compact ? ' bharatCompact' : ''}`}>
    {!embedded && <header className="bharatNav"><Link to="/" className="bharatBrand"><span>✦</span><strong>BHARAT AI</strong><small>Your Intelligent Cultural Guide</small></Link><div className="bharatNavRight"><Link to="/" className="bharatNavLink"><House size={15}/> Home</Link><a href="#bharat-suggestions" className="bharatNavLink"><Compass size={15}/> Explore Culture</a><button className="bharatNavLink" type="button" onClick={loadRecent}><MessageCircle size={15}/> My Conversations</button><ThemeToggle theme={theme} setTheme={setTheme} /><button className="bharatBack" type="button" onClick={()=>{if(token){localStorage.removeItem('bharat-ai-token');setToken('');}else{setAuthOpen(true);setAuthMode('login');}}}>{token?'Sign out':<><LogIn size={15}/> Sign in</>}</button></div></header>}
    <main className="bharatMain">{!embedded && <><section className="bharatLuxuryHero"><div className="bharatLuxuryIntro"><span className="bharatEyebrow"><i/> BHARAT AI IS ONLINE</span><p className="bharatLuxuryKicker">ONE NATION. COUNTLESS STORIES.</p><h1>Discover India through the <em>Power of AI.</em></h1><p className="bharatLuxuryDescription">Your intelligent companion to India's extraordinary culture, history, heritage, festivals, languages, art and traditions. Ask anything about India and explore the stories that make our nation unique.</p><ul className="bharatLuxuryFacts"><li>Explore 28 States and 8 Union Territories</li><li>Discover thousands of years of heritage</li><li>Festivals, food, art and traditions</li><li>Ask in Hindi, English or Hinglish</li></ul><div className="bharatLuxuryActions"><a href="#bharat-workspace" className="bharatGoldButton">Start Exploring <ArrowRight size={16}/></a><a href="#bharat-question-library" className="bharatOutlineButton">Suggested Questions</a></div></div><aside className="bharatLuxuryAside"><div className="bharatAsideTop"><span className="bharatAsideOrb"><Bot size={24}/></span><div><strong>BHARAT AI</strong><small><i/> Online · Your Cultural Guide</small></div><span className="bharatAsideDots">•••</span></div><div className="bharatAsideWelcome"><span>✦ YOUR NEXT DISCOVERY</span><h2>Where will your curiosity take you?</h2><p>Choose a starting point. Your question will open in the live assistant below.</p></div><div className="bharatAsideActions"><button type="button" onClick={()=>sendChat('Give me an introduction to the culture and heritage of Rajasthan.')}>🏛️<span><strong>Explore a state</strong><small>Regions, heritage and traditions</small></span><ArrowRight size={16}/></button><button type="button" onClick={()=>sendChat('Explain the significance and regional traditions of major Indian festivals.')}>🪔<span><strong>Discover festivals</strong><small>Stories behind celebrations</small></span><ArrowRight size={16}/></button><button type="button" onClick={()=>sendChat('Introduce me to the major classical and folk art traditions of India.')}>🎨<span><strong>Explore art &amp; culture</strong><small>Dance, music, craft and more</small></span><ArrowRight size={16}/></button></div><button className="bharatAsideStart" type="button" onClick={()=>{document.getElementById('bharat-workspace')?.scrollIntoView({behavior:'smooth'});document.querySelector('.bharatComposer textarea')?.focus();}}>Begin a conversation <ArrowRight size={16}/></button><small className="bharatAsideNote">Your prompts are sent to the connected Bharat AI service.</small></aside></section>
      </>}
      <nav className="bharatTools" aria-label="Bharat AI tools">
        {embedded ? <>
          <button type="button" title="Home" aria-label="Home" className={currentTool==='home'?'active':''} onClick={()=>aiNavigate('/bharat-ai/home')}><House size={19}/><span>Home</span></button>
          <button type="button" title="Ask Bharat AI" aria-label="Ask Bharat AI" className={currentTool==='chat'?'active':''} onClick={()=>aiNavigate('/bharat-ai/chat')}><MessageCircle size={19}/><span>Ask Bharat AI</span></button>
          {routes.slice(1,2).map(([path,label,Icon])=><button key={path} type="button" title={label} aria-label={label} className={currentTool==='image'?'active':''} onClick={()=>aiNavigate(path)}><Icon size={19}/><span>{label}</span></button>)}
          {routes.slice(2,3).map(([path,label,Icon])=><button key={path} type="button" title={label} aria-label={label} className={currentTool==='quiz'?'active':''} onClick={()=>aiNavigate(path)}><Icon size={19}/><span>{label}</span></button>)}
          {[routes[3], routes[5], routes[4], routes[7]].map(([path,label,Icon])=><button key={path} type="button" title={label} aria-label={label} className={currentTool===path.split('/').pop()?'active':''} onClick={()=>aiNavigate(path)}><Icon size={19}/><span>{label}</span></button>)}
        </> : routes.map(([path,label,Icon])=><button key={path} title={label} aria-label={label} className={currentPath===path || (currentTool==='chat' && path==='/bharat-ai/chat')?'active':''} onClick={()=>aiNavigate(path)}><Icon size={17}/><span>{label}</span></button>)}
      </nav>
      {!embedded && <><div className="bharatSectionIntro" id="bharat-workspace"><span className="bharatEyebrow">YOUR CULTURAL COMPANION</span><h2>Start Your Cultural Journey</h2><p>Ask Bharat AI anything about India's incredible diversity.</p></div></>}
      <section className="bharatWorkspace" ref={workspaceRef}>
        {compact && currentTool!=='home' && <div className="bharatCompactSubnav"><button type="button" onClick={()=>aiNavigate('/bharat-ai/home')}><ArrowLeft size={13}/> Home</button><span>{routes.find(([path])=>path.split('/').pop()===currentTool)?.[1] || 'Bharat AI'}</span></div>}
        {embedded && currentTool==='home' && <div className="bharatCompactHome"><div className="bharatCompactWelcome"><span className="bharatCompactBot"><Bot size={21}/></span><h2>Namaste! 🙏</h2><strong>How can I help you today?</strong><p>Explore India’s culture, heritage and traditions.</p></div><div className="bharatCompactFeatureGrid"><button type="button" onClick={()=>aiNavigate('/bharat-ai/chat')}><MessageCircle/><span><b>Ask Bharat AI</b><small>Ask about Indian culture</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/image')}><Camera/><span><b>Identify an Image</b><small>Monuments, art &amp; objects</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/quiz')}><Trophy/><span><b>Generate a Quiz</b><small>History, festivals &amp; heritage</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/explain')}><Languages/><span><b>Explain / Translate</b><small>Indian languages &amp; culture</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/compare')}><ArrowRight/><span><b>Compare Cultures</b><small>Explore two Indian states</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/journey')}><Compass/><span><b>My Culture Journey</b><small>Build your discovery path</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/recommendations')}><Sparkles/><span><b>For You</b><small>Curated recommendations</small></span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/home')}><House/><span><b>Home</b><small>Welcome screen</small></span></button></div></div>}
        {currentTool==='food' && <FoodDetailPage foodId={currentPath.split('/').filter(Boolean)[2]} aiNavigate={aiNavigate} />}
        {currentTool==='chat' && <div className="bharatChat"><div className="bharatPanelHead"><div><span className="bharatEyebrow">CULTURAL &amp; KNOWLEDGE ASSISTANT</span><h2>Ask Bharat AI</h2>{usageInfo&&<small className="bharatUsageLine">{usageInfo.plan.toUpperCase()} · {usageInfo.remaining}/{usageInfo.quota} messages remaining this month</small>}</div><div className="bharatChatActions"><label className="bharatChatSetting">Mode<BharatDropdown value={responseMode} onChange={setResponseMode} options={['Culture','History','Study','Travel','General']} ariaLabel="Mode"/></label><label className="bharatChatSetting">Language<BharatDropdown value={responseLanguage} onChange={setResponseLanguage} options={['Auto','English','Hindi','Hinglish','Bengali','Tamil','Telugu','Marathi','Gujarati','Punjabi','Malayalam','Kannada']} ariaLabel="Language"/></label>{token&&<button type="button" className="bharatSecondary" onClick={loadRecent}>Recent chats</button>}{token&&<button type="button" className="bharatSecondary" onClick={loadSavedAnswers}>Saved answers</button>}<button type="button" className="bharatSecondary" onClick={newChat}><X size={15}/> New conversation</button></div></div>
          {showSavedAnswers&&<div className="bharatSavedAnswers">{savedAnswers.length?savedAnswers.map(item=><article key={item._id}><div><strong>{item.title||'Saved answer'}</strong><p>{item.content}</p></div><button type="button" aria-label="Delete saved answer" onClick={async()=>{try{await request(`/bookmarks/${item._id}`,{method:'DELETE'});setSavedAnswers(rows=>rows.filter(row=>row._id!==item._id));}catch(e){setError(e.message);}}}><Trash2 size={14}/></button></article>):<p>No saved answers yet. Use “Save answer” beneath an AI response.</p>}</div>}{showRecent&&<div className="bharatRecentList">{recentConversations.length?recentConversations.map(item=><div key={item._id}><button type="button" onClick={()=>openConversation(item._id)}>{item.title||'Cultural conversation'}<small>{new Date(item.updatedAt).toLocaleDateString()}</small></button><button type="button" aria-label="Rename conversation" onClick={()=>renameConversation(item)}><Pencil size={14}/></button><button type="button" aria-label="Delete conversation" onClick={()=>deleteConversation(item._id)}><Trash2 size={15}/></button></div>):<p>No saved conversations yet.</p>}</div>}
            {!messages.length ? (compact ? <div className="bharatCompactChatIntro"><span className="bharatCompactBot"><Bot size={18}/></span><div><b>Namaste! 🙏</b><p>Ask me about India’s culture, heritage and traditions.</p></div></div> : embedded ? <div className="bharatEmbeddedWelcome"><div className="bharatEmbeddedGreeting"><div className="bharatMessageBadge"><Bot size={18}/></div><div className="bharatEmbeddedGreetingBubble"><strong>Namaste! 🙏</strong><br/>I’m Bharat AI, your cultural and knowledge assistant. Ask about India or anything else—coding, studies, writing and more.</div></div><div className="bharatEmbeddedActions"><button type="button" onClick={()=>sendChat('Tell me about Indian states and regions')}>🏛️ <span>Explore a State</span></button><button type="button" onClick={()=>sendChat('Tell me about famous Indian festivals')}>🪷 <span>Festivals</span></button><button type="button" onClick={()=>sendChat('Tell me about traditional Indian food')}>🍛 <span>Food &amp; Cuisine</span></button><button type="button" onClick={()=>sendChat('Tell me about Indian dance and music traditions')}>💃 <span>Dance &amp; Music</span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/journey')}>🗺️ <span>Plan a Cultural Trip</span></button><button type="button" onClick={()=>aiNavigate('/bharat-ai/compare')}>⚖️ <span>Compare Cultures</span></button></div></div> : <div className="bharatWelcome"><div className="bharatBotIcon"><Bot/></div><h3>What would you like to explore?</h3><p>Ask about India, or bring any general question about coding, studies, writing, translations and more.</p><div className="bharatPromptGrid">{starterPrompts.map((prompt)=><button key={prompt} type="button" onClick={()=>sendChat(prompt)}>{prompt}<ArrowRight size={14}/></button>)}</div></div>) : <div className="bharatMessages">{messages.map((message,index)=><article key={`${message.time}-${index}`} className={`bharatMessage ${message.role}`}><div className="bharatMessageBadge">{message.role==='assistant'?'✦':'You'}</div><div className="bharatMessageBody" onClick={(event)=>{if(event.target.closest('a,button'))return;setActiveMessageMenu((active)=>active===index?null:index);}} aria-expanded={activeMessageMenu===index}><p>{message.content}</p>{message.imageUrl&&<figure className="bharatChatImage"><img src={message.imageUrl} alt="Litti chokha, a traditional Bihari dish" loading="lazy"/><figcaption>Photo: <a href={message.imageCredit?.url} target="_blank" rel="noreferrer">{message.imageCredit?.label || 'Wikimedia Commons'}</a></figcaption></figure>}{message.searchResults?.length>0&&<div className={message.searchType==='image'?'bharatSearchImages':'bharatSearchResults'}>{message.searchResults.map((item,resultIndex)=><a className="bharatSearchCard" key={`${item.link}-${resultIndex}`} href={item.searchType==='image'?item.contextLink:item.link} target="_blank" rel="noreferrer">{message.searchType==='image'&&item.imageUrl&&<img src={item.imageUrl} alt={item.title} loading="lazy"/>}<strong>{item.title}</strong>{item.snippet&&<span>{item.snippet}</span>}<small>{item.source}</small></a>)}</div>}{message.googleUrl&&<a className="bharatGoogleMore" href={message.googleUrl} target="_blank" rel="noreferrer">More information on Google →</a>}{message.role==='assistant'&&<div className="bharatMessageQuickActions"><button type="button" title={activeSpeechIndex===index?(speechPaused?'Resume reading':'Pause reading'):'Read aloud'} onClick={()=>toggleMessageSpeech(message,index)}>{activeSpeechIndex===index&&!speechPaused?<Pause size={13}/>:activeSpeechIndex===index&&speechPaused?<Play size={13}/>:<Volume2 size={13}/>} {activeSpeechIndex===index?(speechPaused?'Resume':'Pause'):'Listen'}</button>{activeSpeechIndex===index&&<span className="bharatSpeechTimer" aria-live="off">{Math.floor(speechElapsed/60)}:{String(speechElapsed%60).padStart(2,'0')} {speechPaused?'· paused':'· playing'}</span>}{token&&<button type="button" title="Save answer" onClick={async()=>{try{const saved=await request('/bookmarks',{method:'POST',body:JSON.stringify({content:message.content,title:(message.content||'').slice(0,80),...(conversationId?{conversationId}:{})})});setBookmarkedIds(old=>[...old,saved.bookmark._id]);setSavedAnswers(old=>[saved.bookmark,...old]);}catch(e){setError(e.message||'Could not save answer.');}}}><Bookmark size={13}/> Save answer</button>}</div>}{activeMessageMenu===index&&<div className="bharatMessageMenu" onClick={(event)=>event.stopPropagation()}><button type="button" onClick={()=>copyMessage(message.content,index)}><Copy size={14}/>{copiedMessage===index?'Copied':'Copy'}</button><button type="button" onClick={()=>deleteMessage(message,index)}><Trash2 size={14}/>Delete message</button></div>}<time>{new Date(message.time).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</time>{message.citations?.length>0&&<div className="bharatCitations"><strong>References</strong>{message.citations.map((source,sourceIndex)=><a key={source.url+sourceIndex} href={source.url} target="_blank" rel="noreferrer">{source.title||new URL(source.url).hostname}<ExternalLink size={11}/></a>)}</div>}{message.related?.length>0&&<div className="bharatRelated">Related: {message.related.map((item)=><button type="button" key={item} onClick={()=>sendChat(item)}>{item}</button>)}</div>}</div></article>)}{loading&&<div className="bharatTyping"><i/><i/><i/> Bharat AI is thinking</div>}<div ref={bottomRef}/></div>}
          {compact && detectedStates.length>0 && !detectedState && <div className="bharatStateAutocomplete" role="listbox" aria-label="Matching Indian states">{detectedStates.map((name)=><button type="button" key={name} onClick={()=>setDraft(name)}>{name}</button>)}</div>}{compact && stateSuggestions.length>0 && <div className="bharatStateSuggestions"><strong>Explore {detectedState}</strong>{stateSuggestions.map((question)=><button type="button" key={question} onClick={()=>sendChat(question)}>{question}<ArrowRight size={12}/></button>)}</div>}<ErrorNotice error={error} retry={failedChat?retryChat:null}/><form className="bharatComposer" onSubmit={(e)=>{e.preventDefault();sendChat();}}><textarea value={draft} onChange={e=>{setDraft(e.target.value);setError('');setFailedChat('');}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat();}}} placeholder="Ask something about India…" maxLength={2000} rows={2}/><button className="bharatVoiceButton" type="button" onClick={startVoiceInput} aria-label="Use voice input"><Mic size={17}/></button><button className="bharatSendButton" disabled={loading||!draft.trim()} aria-label="Send message"><Send size={18}/></button></form>{!compact && <small className="bharatHint">Enter to send · Shift + Enter for a new line · Guest conversations stay on this device</small>}
        </div>}

        {currentTool==='image' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">IMAGE UNDERSTANDING</span><h2>Identify this culture</h2></div></div><p className="bharatIntro">Upload a photo of a cultural object, textile, dish, dance, instrument or architecture. Results are possibilities, not definitive identifications.</p><form className="bharatForm" onSubmit={analyzeImage}><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];setImage(f||null);setImagePreview(f?URL.createObjectURL(f):'');}}/><small>JPG, PNG or WEBP · maximum 5 MB</small>{imagePreview&&<img className="bharatImagePreview" src={imagePreview} alt="Selected cultural image preview"/>}<button disabled={!image||loading}>{loading?<LoaderCircle className="spin"/>:<Camera size={17}/>} Analyze image</button></form><ErrorNotice error={error}/>{result&&<div className="bharatResult"><span className="bharatConfidence">{result.confidence} confidence</span><h3>{result.name}</h3><p><b>{result.category}</b> · {result.possibleRegions?.join(', ')}</p><p>{result.description}</p><p>{result.culturalSignificance}</p>{result.relatedStates?.length>0&&<p>Related states: {result.relatedStates.join(', ')}</p>}</div>}</div>}

        {currentTool==='quiz' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">LEARN BY PLAYING</span><h2>Generate a cultural quiz</h2></div></div><form className="bharatForm bharatQuizSetup" onSubmit={generateQuiz}><label>Topic<BharatDropdown name="topic" defaultValue="Rajasthan" options={['Rajasthan','Kerala','Indian Festivals','Indian Food','Folk Dances','Traditional Clothing','Indian Architecture','Languages','History']} ariaLabel="Topic"/></label><label>Difficulty<BharatDropdown name="difficulty" defaultValue="easy" options={[{label:'Easy',value:'easy'},{label:'Medium',value:'medium'},{label:'Hard',value:'hard'}]} ariaLabel="Difficulty"/></label><label>Questions<BharatDropdown name="count" defaultValue="5" options={['5','10','15']} ariaLabel="Number of questions"/></label><button disabled={loading}>{loading?<LoaderCircle className="spin"/>:<Sparkles size={17}/>} Generate quiz</button></form><ErrorNotice error={error}/>{quiz&&<div className="bharatQuiz">{quiz.questions.map((q,i)=><fieldset key={i}><legend><b>{i+1}.</b> {q.question}</legend>{q.options.map(option=><label key={option} className={quizSubmitted?(option===q.correctAnswer?'correct':answers[i]===option?'incorrect':''):''}><input type="radio" name={`q${i}`} checked={answers[i]===option} disabled={quizSubmitted} onChange={()=>setAnswers({...answers,[i]:option})}/>{option}{quizSubmitted&&option===q.correctAnswer&&<Check size={15}/>}</label>)}{quizSubmitted&&<p className="bharatExplanation">{q.explanation}</p>}</fieldset>)}{!quizSubmitted?<button className="bharatPrimary" disabled={Object.keys(answers).length!==quiz.questions.length||loading} onClick={submitQuiz}>{loading?'Scoring…':'Check answers'}</button>:<div className="bharatScore">You scored {quizScore} / {quiz.questions.length}. Next suggested difficulty: {nextDifficulty}. {quiz.local?'This offline score is shown on this device.':token?'Your score was saved.':'Sign in to save scores and track adaptive difficulty.'}</div>}</div>}</div>}

        {currentTool==='explain' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">CULTURAL EXPLAINER</span><h2>Explain this culture</h2></div></div><p className="bharatIntro">Get a culturally aware explanation in your chosen language. The goal is to preserve meaning, not translate word for word.</p><form className="bharatForm" onSubmit={textAction('/explain',{},'explanation')}><label>Content<textarea name="content" required maxLength={3000} placeholder="Paste a festival, custom, place or tradition…"/></label><div className="bharatInlineFields"><label>Language<BharatDropdown name="language" defaultValue="English" options={['English','Hindi','Hinglish','Bengali','Tamil','Telugu','Marathi','Gujarati','Punjabi','Malayalam','Kannada']} ariaLabel="Language"/></label><label>Audience<input name="audience" defaultValue="general reader"/></label></div><button disabled={loading}>{loading?<LoaderCircle className="spin"/>:<Languages size={17}/>} Explain</button></form><ErrorNotice error={error}/><Result value={result}/></div>}

        {currentTool==='journey' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">YOUR CULTURAL MENTOR</span><h2>Plan a discovery journey</h2></div></div><p className="bharatIntro">Share what you enjoy or what you have explored. Bharat AI will suggest varied paths across regions and traditions.</p><form className="bharatForm" onSubmit={createJourney}><label>What would you like to explore?<textarea name="interests" required maxLength={500} placeholder="I enjoy folk music and want to learn about North-East India…"/></label><button disabled={loading}>{loading?<LoaderCircle className="spin"/>:<Compass size={17}/>} Create my journey</button></form><ErrorNotice error={error}/>{journeySteps.length>0&&<><div className="bharatJourneyGrid">{journeySteps.map((step,index)=><article key={`${step.state}-${index}`}><span>STEP {index+1} · {step.category}</span><h3>{step.title}</h3><p>{step.reason}</p><button onClick={()=>markExplored(step)}>Explore {step.state} <ArrowRight size={14}/></button></article>)}</div><button className="bharatSecondary bharatJourneyNext" type="button" disabled={loading} onClick={getNextJourneyStep}>Suggest my next discovery <ArrowRight size={15}/></button><Result value={journeyNext}/></>}</div>}

        {currentTool==='compare' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">SIDE BY SIDE</span><h2>Compare cultures</h2></div></div><p className="bharatIntro">Compare states, festivals, foods, dances or traditions. Bharat AI focuses on context, similarities and differences without ranking cultures.</p><form className="bharatForm bharatInlineFields" onSubmit={compareCultures}><label>First culture<input name="first" required placeholder="Punjab"/></label><label>Second culture<input name="second" required placeholder="Kerala"/></label><button type="submit"><ArrowRight size={17}/> Compare</button></form><Result value={result}/></div>}

        {currentTool==='story' && <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">IMAGINED CULTURAL SCENE</span><h2>Tell me the story</h2></div></div><p className="bharatIntro">Create a short story inspired by a cultural subject, with imagined details distinguished from cultural facts.</p><form className="bharatForm bharatInlineFields" onSubmit={textAction('/story',{},'story')}><label>Subject<input name="subject" required placeholder="A visit to a Pattachitra workshop"/></label><label>Format<BharatDropdown name="format" defaultValue="short story" options={['short story','story for children','travel vignette']} ariaLabel="Story format"/></label><button disabled={loading}>{loading?<LoaderCircle className="spin"/>:<Sparkles size={17}/>} Create story</button></form><ErrorNotice error={error}/><Result value={result}/></div>}

        {currentTool==='recommendations' && <Recommendations run={run} token={token} embedded={embedded} onNavigateTool={aiNavigate}/ >}
      </section>
      <section className="bharatQuestionLibrary" id="bharat-question-library"><div className="bharatSectionIntro"><span className="bharatEyebrow">ASK SOMETHING CURIOUS</span><h2>Suggested Questions</h2><p>Choose a question and Bharat AI will send it to the live assistant.</p></div><div className="bharatQuestionGroups"><article><h3>HISTORY</h3>{['How old is the Indus Valley Civilization?','Tell me about the Mauryan Empire.','Who was Emperor Ashoka?','What is the history of the Taj Mahal?'].map((q)=><button key={q} type="button" onClick={()=>sendChat(q)}>{q}<ArrowRight size={14}/></button>)}</article><article><h3>FESTIVALS</h3>{['Why is Diwali celebrated?','What is the significance of Onam?','Tell me about Durga Puja.','How is Bihu celebrated?'].map((q)=><button key={q} type="button" onClick={()=>sendChat(q)}>{q}<ArrowRight size={14}/></button>)}</article><article><h3>FOOD</h3>{['Famous foods of Rajasthan?','What is the origin of Dosa?','Famous dishes of Uttar Pradesh?','What makes Indian cuisine diverse?'].map((q)=><button key={q} type="button" onClick={()=>sendChat(q)}>{q}<ArrowRight size={14}/></button>)}</article><article><h3>ART &amp; CULTURE</h3>{['Explain Bharatanatyam.','Difference between Kathak and Kathakali?','Famous Indian traditional paintings.','Tell me about Indian classical music.'].map((q)=><button key={q} type="button" onClick={()=>sendChat(q)}>{q}<ArrowRight size={14}/></button>)}</article><article><h3>LANGUAGES</h3>{['How many scheduled languages are in India?','Famous regional languages of India.','Teach me five phrases in Tamil.','Explain India’s linguistic diversity.'].map((q)=><button key={q} type="button" onClick={()=>sendChat(q)}>{q}<ArrowRight size={14}/></button>)}</article></div></section>
      <section className="bharatDiscoverSection" id="bharat-suggestions"><div className="bharatSectionIntro"><span className="bharatEyebrow">CURATED STARTING POINTS</span><h2>Let Bharat AI Take You Deeper</h2><p>Choose a theme to begin a new cultural discovery.</p></div><div className="bharatDiscoverGrid"><button type="button" onClick={()=>sendChat('Explore ancient India, its civilizations and archaeological heritage.')}>🏛️<strong>Discover Ancient India</strong><small>Civilizations, empires and knowledge</small></button><button type="button" onClick={()=>sendChat('Take me through the major festivals celebrated across India.')}>🪔<strong>Explore India's Festivals</strong><small>Rituals, seasons and celebrations</small></button><button type="button" onClick={()=>sendChat('Explain the regional diversity of Indian food and cuisine.')}>🍲<strong>Taste India's Flavours</strong><small>Regional cuisine and food traditions</small></button><button type="button" onClick={()=>sendChat('Take me on a journey through Indian history.')}>📜<strong>Travel Through History</strong><small>People, places and turning points</small></button><button type="button" onClick={()=>sendChat('Introduce me to traditional Indian art forms and crafts.')}>🎨<strong>Discover Traditional Art</strong><small>Paintings, textiles and crafts</small></button><button type="button" onClick={()=>sendChat('Tell me about influential historical personalities from India.')}>👑<strong>Meet Historical Icons</strong><small>Leaders, thinkers and artists</small></button></div></section><p className="bharatFootnote">Bharat AI uses an AI service and may be mistaken. Cultural practices vary across communities; verify details with reliable sources.</p>
    </main>
    {/* Embedded mode uses the chat composer inside the workspace; no second dock. */}
    {authOpen&&<div className="bharatOverlay" onClick={()=>setAuthOpen(false)}><section className="bharatAuthModal" onClick={e=>e.stopPropagation()}><button className="bharatClose" onClick={()=>setAuthOpen(false)} aria-label="Close"><X/></button><span className="bharatEyebrow">SAVE YOUR JOURNEY</span><h2>{authMode==='login'?'Sign in':'Create your account'}</h2><form className="bharatForm" onSubmit={submitAuth}>{authMode==='register'&&<label>Name<input required minLength="2" maxLength="80" value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})}/></label>}<label>Email<input required type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})}/></label><label>Password<input required type="password" minLength={authMode==='register'?10:1} value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})}/></label><button>{authMode==='register'?'Create account':'Sign in'}</button></form>{authError&&<p className="bharatError">{authError}</p>}<button className="bharatSwitchAuth" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?"Need an account? Register":"Already registered? Sign in"}</button></section></div>}
  </div>;
}

function Recommendations({ token, embedded = false, onNavigateTool }) {
  const [data,setData]=useState(null); const [error,setError]=useState(''); const navigate=useNavigate();
  const load=async()=>{setError('');try{const explored=JSON.parse(localStorage.getItem('bharat-ai-explored-states')||'[]');setData(await request(`/recommendations?explored=${encodeURIComponent(explored.join(','))}`));}catch(e){setError(e.message);}};
  const aiNavigate = onNavigateTool || navigate;
  const exploreState=async(name)=>{if(token){try{await request('/journey/explore',{method:'POST',body:JSON.stringify({state:name,category:'Recommendations'})});}catch{}}else{try{const explored=JSON.parse(localStorage.getItem('bharat-ai-explored-states')||'[]');localStorage.setItem('bharat-ai-explored-states',JSON.stringify([...new Set([...explored,name])]));}catch{}}navigate(`/state/${encodeURIComponent(name)}`);};
  useEffect(()=>{load();},[]);
  return <div className="bharatPanel"><div className="bharatPanelHead"><div><span className="bharatEyebrow">PERSONALIZED DISCOVERY</span><h2>Picked for you</h2></div><button className="bharatSecondary" onClick={load}>Refresh</button></div>{error&&<ErrorNotice error={error} retry={load}/ >}{data&&<><p className="bharatIntro">{data.reason}</p><div className="bharatRecommendationGrid">{data.states.map((name)=><article key={name}><span>State to explore</span><h3>{name}</h3><p>Discover local food, arts, festivals and traditions.</p><button onClick={()=>exploreState(name)}>Explore state <ArrowRight size={14}/></button></article>)}{data.festivals.map((item)=><article key={item.id}><span>{item.category}</span><h3>{item.name}</h3><p>{item.description}</p><Link to="/festivals">Explore festivals <ArrowRight size={14}/></Link></article>)}{[["Food",data.foods],["Dance",data.dances],["Places",data.places]].map(([title,items])=><article key={title}><span>Explore {title.toLowerCase()}</span><h3>{items[0]||title}</h3><p>{items.slice(1,4).join(' · ')||'Discover cultural traditions across India.'}</p><button onClick={()=>aiNavigate('/bharat-ai/chat')}>Ask about {title.toLowerCase()} <ArrowRight size={14}/></button></article>)}</div>{!token&&<p className="bharatHint">Sign in to save activity and improve recommendations over time.</p>}</>}</div>;
}

function FoodDetailPage({ foodId, aiNavigate: onNavigateTool }) {
  const navigate = useNavigate();
  const aiNavigate = onNavigateTool || navigate;
  const food = foodDetails.find((item) => item.id === decodeURIComponent(foodId || '') || normalizeCultureName(item.name) === normalizeCultureName(foodId?.replace(/-/g,' ')));
  if (!food) return <div className="bharatPanel"><h2>Food detail not found</h2><button className="bharatSecondary" onClick={()=>aiNavigate('/bharat-ai/chat')}>Back to Bharat AI chat</button></div>;
  return <article className="bharatFoodDetail"><button className="bharatSecondary" type="button" onClick={()=>aiNavigate('/bharat-ai/chat')}><ArrowLeft size={15}/> Bharat AI chat</button><span className="bharatEyebrow">FOOD TRADITION · {food.region.toUpperCase()}</span><h2>{food.name}</h2><p className="bharatFoodLead">{food.description}</p><section><h3>Regional context</h3><p>{food.background}</p></section><section><h3>About this food</h3><p>{food.ingredients}</p></section><p className="bharatFoodNote">Food traditions and recipes vary by region, community and household.</p></article>;
}
