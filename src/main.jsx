import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import indiaMap from '@svg-maps/india';
import { Search, Mic, ArrowRight, Menu, PanelRightOpen, Languages, Utensils, Crown, Music, Palette, Landmark, BookOpen, CalendarDays, Shuffle, X, ExternalLink, Building2, Users, Shield, Mail, Instagram, Moon, Sun, Trophy, Bot, Send, Sparkles, ShieldCheck } from 'lucide-react';
import './styles.css';
import './components/cultureNavbar.css';
import './components/cultureHome.css';
import './components/cultureReadability.css';
import './components/premiumSearch.css';
import './components/siteHoverOrbit.css';
import { useTypingGradient } from './components/useTypingGradient.js';
import HeritageNavigator from './components/HeritageNavigator.jsx';
import { useCultureTheme } from './components/useCultureTheme.js';
import { ThemeSuggestion, ThemeToggle } from './components/ThemeExperience.jsx';
import './components/themeExperience.css';
import { HeritageRegionMap, RegionExploreDialog, mapRegionChoices } from './components/HeritageRegionMap.jsx';
import './bharat-ai/bharatAIPopup.css';
import { states } from './stateData.js';
import { passportRegionId } from './premium/passport/regionLinks.js';
import JharkhandCultureSections from './features/JharkhandCultureSections.jsx';
import CardImage from './components/CardImage.jsx';
import NewlyAddedSection from './features/NewlyAddedSection.jsx';
import { BiharOverview, BiharCuisine, BiharDistrictExplorer, BiharPeople, BiharPlaces } from './features/bihar/BiharExplorer.jsx';
import { UttarPradeshOverview, UttarPradeshCuisine, UttarPradeshDistrictExplorer, UttarPradeshPeople, UttarPradeshPlaces } from './features/uttarPradesh/UttarPradeshExplorer.jsx';
import { UttarakhandOverview, UttarakhandCuisine, UttarakhandDistrictExplorer, UttarakhandPeople, UttarakhandPlaces } from './features/uttarakhand/UttarakhandExplorer.jsx';
import IndiaSplash, { InitialRouteCommit, useInitialSplash } from './components/IndiaSplash.jsx';
import { shouldRedirectHomeOnReload } from './utils/refreshNavigation.js';
const cmsApiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
async function syncManagedStates() {
  if (!cmsApiBase) return false;
  const response = await fetch(`${cmsApiBase}/api/content/states`);
  if (!response.ok) return false;
  const data = await response.json();
  if (!Array.isArray(data.items) || !data.items.length) return false;
  const managedStates = data.items.map((item) => ({
    name: item.name,
    region: item.region || '',
    languages: (item.languages || []).join(', '),
    dress: item.dress || '',
    food: (item.food || []).join(', '),
    festival: (item.festivals || []).join(', '),
    dance: (item.dances || []).join(', '),
    art: item.art || '',
    heritage: item.heritage || '',
    tradition: (item.traditions || []).join(' · ') || item.description || ''
  }));
  states.splice(0, states.length, ...managedStates);
  return true;
}

const TravelGuidePage = React.lazy(() => import('./travel/TravelGuidePage.jsx'));
const FestivalCalendarPage = React.lazy(() => import('./festivals/FestivalCalendarPage.jsx'));
const BharatAIPage = React.lazy(() => import('./bharat-ai/BharatAIPage.jsx'));
const AdminPortal = React.lazy(() => import('./admin/AdminPortal.jsx'));
const MuseumPage = React.lazy(() => import('./features/MuseumWorldPage.jsx'));
const TimelinePage = React.lazy(() => import('./features/ExperiencePages.jsx').then((module) => ({ default: module.TimelinePage })));
const AccountPage = React.lazy(() => import('./features/ExperiencePages.jsx').then((module) => ({ default: module.AccountPage })));
const MembershipLanding = React.lazy(() => import('./features/MembershipExperience.jsx').then((module) => ({ default: module.MembershipLanding })));
const MembershipAuth = React.lazy(() => import('./features/MembershipExperience.jsx').then((module) => ({ default: module.MembershipAuth })));
const MembershipReset = React.lazy(() => import('./features/MembershipExperience.jsx').then((module) => ({ default: module.MembershipReset })));
const MembershipCheckout = React.lazy(() => import('./features/MembershipExperience.jsx').then((module) => ({ default: module.MembershipCheckout })));
const MemberDashboard = React.lazy(() => import('./features/MembershipExperience.jsx').then((module) => ({ default: module.MemberDashboard })));

const politicalData = {
  lastVerified: '17 September 2026 · Re-check state office-holders before publication',
  primeMinister: {
    name: 'Narendra Modi',
    office: 'Prime Minister of India',
    since: '9 June 2024',
    image: 'https://s7d1.scene7.com/is/image/wbcollab/India_PM_Narendra_Modi-2?qlt=75&resMode=sharp2',
    source: 'https://www.pmindia.gov.in/en/pms-profile/'
  },
  president: {
    name: 'Droupadi Murmu',
    office: 'President of India',
    image: 'https://www.sarkaritel.com/wp-content/uploads/2025/07/presidentofindia-draupati-murmu-scaled-e1751860486871.jpg',
    source: 'https://www.presidentofindia.gov.in/'
  },
  biharPoliticians: [
    { name: 'Lalu Yadav', image: 'https://cf-images.assettype.com/TNIE/import/2017/8/13/original/Lalu-solo-PTI661.jpg?w=480&auto=format,compress&fit=max' },
    { name: 'Tejashwi Yadav', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfAXurZxhxfTqnS1CoWBHDltJoXs0_hfgGOkq2-WdNVg&s=10' },
    { name: 'Nitish Kumar (Ex CM)', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Shri_Nitish_Kumar_takes_oath_as_the_Chief_Minister_of_Bihar.jpg?width=480' },
    { name: 'Tej Pratap Yadav', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFOGYbTnguhAitRYWmk_CDGaMMRe-g_8A7QBmIgNz4SGO3mG8wqG2Ux3A&s=10' },
    { name: 'Pappu Yadav', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSocxwwLCh8b-oO1HhTz-6iXC0EXMXqVdub3UK1tzFh1SIhFcz0o9H14Sk&s=10' }
  ],
  states: [
    ['Andhra Pradesh', 'Amaravati', 'Chandrababu Naidu', 'TDP', 'South India', 'https://www.ap.gov.in/'],
    ['Arunachal Pradesh', 'Itanagar', 'Pema Khandu', 'BJP', 'North-East India', 'https://arunachalpradesh.gov.in/'],
    ['Assam', 'Dispur', 'Himanta Biswa Sarma', 'BJP', 'North-East India', 'https://assam.gov.in/'],
    ['Bihar', 'Patna', 'Samrat Choudhary', 'BJP', 'East India', 'https://betastate.bihar.gov.in/iprdwebsite/'],
    ['Chhattisgarh', 'Raipur', 'Vishnu Deo Sai', 'BJP', 'Central India', 'https://cgstate.gov.in/'],
    ['Goa', 'Panaji', 'Pramod Sawant', 'BJP', 'West India', 'https://www.goa.gov.in/'],
    ['Gujarat', 'Gandhinagar', 'Bhupendra Patel', 'BJP', 'West India', 'https://gujaratindia.gov.in/'],
    ['Haryana', 'Chandigarh', 'Nayab Singh Saini', 'BJP', 'North India', 'https://www.haryana.gov.in/'],
    ['Himachal Pradesh', 'Shimla', 'Sukhvinder Singh Sukhu', 'INC', 'Himalayan India', 'https://himachal.nic.in/'],
    ['Jharkhand', 'Ranchi', 'Hemant Soren', 'JMM', 'East India', 'https://www.jharkhand.gov.in/'],
    ['Karnataka', 'Bengaluru', 'Siddaramaiah', 'INC', 'South India', 'https://www.karnataka.gov.in/'],
    ['Kerala', 'Thiruvananthapuram', 'Pinarayi Vijayan', 'CPI(M)', 'South India', 'https://kerala.gov.in/'],
    ['Madhya Pradesh', 'Bhopal', 'Mohan Yadav', 'BJP', 'Central India', 'https://mp.gov.in/'],
    ['Maharashtra', 'Mumbai', 'Devendra Fadnavis', 'BJP', 'West India', 'https://www.maharashtra.gov.in/'],
    ['Manipur', 'Imphal', 'Yumnam Khemchand Singh', 'BJP', 'North-East India', 'https://manipur.gov.in/'],
    ['Meghalaya', 'Shillong', 'Conrad K. Sangma', 'NPP', 'North-East India', 'https://meghalaya.gov.in/'],
    ['Mizoram', 'Aizawl', 'Lalduhoma', 'ZPM', 'North-East India', 'https://mizoram.gov.in/'],
    ['Nagaland', 'Kohima', 'Neiphiu Rio', 'NDPP', 'North-East India', 'https://nagaland.gov.in/'],
    ['Odisha', 'Bhubaneswar', 'Mohan Charan Majhi', 'BJP', 'East India', 'https://odisha.gov.in/'],
    ['Punjab', 'Chandigarh', 'Bhagwant Mann', 'AAP', 'North India', 'https://punjab.gov.in/'],
    ['Rajasthan', 'Jaipur', 'Bhajan Lal Sharma', 'BJP', 'West India', 'https://rajasthan.gov.in/'],
    ['Sikkim', 'Gangtok', 'Prem Singh Tamang', 'SKM', 'Himalayan India', 'https://sikkim.gov.in/'],
    ['Tamil Nadu', 'Chennai', 'M. K. Stalin', 'DMK', 'South India', 'https://www.tn.gov.in/'],
    ['Telangana', 'Hyderabad', 'A. Revanth Reddy', 'INC', 'South India', 'https://www.telangana.gov.in/'],
    ['Tripura', 'Agartala', 'Manik Saha', 'BJP', 'North-East India', 'https://tripura.gov.in/'],
    ['Uttar Pradesh', 'Lucknow', 'Yogi Adityanath', 'BJP', 'North India', 'https://up.gov.in/'],
    ['Uttarakhand', 'Dehradun', 'Pushkar Singh Dhami', 'BJP', 'Himalayan India', 'https://uk.gov.in/'],
    ['West Bengal', 'Kolkata', 'Mamata Banerjee', 'AITC', 'East India', 'https://wb.gov.in/' ]
  ].map(([name, capital, chiefMinister, party, region, source]) => ({ name, capital, region, chiefMinister, party, source, governor: 'See official state profile', speaker: 'See official legislative assembly profile', opposition: 'See official legislative assembly profile' }))
};

const politicalParties = [
  ['Bharatiya Janata Party', 'National', 'https://www.bjp.org/'],
  ['Indian National Congress', 'National', 'https://inc.in/'],
  ['Aam Aadmi Party', 'National', 'https://aamaadmiparty.org/'],
  ['Communist Party of India (Marxist)', 'National', 'https://cpim.org/'],
  ['Dravida Munnetra Kazhagam', 'State', 'https://www.dmk.in/'],
  ['Rashtriya Janata Dal (RJD)', 'State', 'https://en.wikipedia.org/wiki/Rashtriya_Janata_Dal']
];

const sections = [
  ['Languages', 'Multilingual India', 'Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Punjabi, Malayalam, Kannada, Assamese and many more.'],
  ['Traditional Dresses', 'Textiles & identity', 'Regional clothing reflects climate, craft, history and local aesthetics; examples include Kanjeevaram, Phulkari, Bandhani and Pochampally.'],
  ['Cuisine', 'A taste of India', 'From litti chokha and dal baati to appam, pakhala and momos—food traditions vary within every region.'],
  ['Festivals', 'Celebrating together', 'Diwali, Eid, Christmas, Holi, Onam, Pongal, Bihu, Baisakhi, Durga Puja and many local festivals.'],
  ['Music & Dance', 'Rhythms of India', 'Classical traditions such as Bharatanatyam, Kathak, Odissi and Manipuri meet vibrant folk traditions.'],
  ['Art & Handicrafts', 'Living creativity', 'Madhubani, Warli, Pattachitra, Kalamkari, Phulkari, Gond, Chikankari and countless local crafts.'],
  ['Architecture', 'Heritage in stone', 'Temples, mosques, churches, stupas, forts, stepwells, palaces and living historic cities tell many stories.'],
  ['Knowledge', 'Ideas & traditions', 'Yoga, Ayurveda, meditation, classical literature, local ecological knowledge and traditional learning systems.']
];

const sportsPlayers = [
  { name: 'Sachin Tendulkar', sport: 'Cricket', achievement: 'First player to score a double century in ODI cricket; member of India’s 2011 World Cup-winning team.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=700&q=80' },
  { name: 'M. S. Dhoni', sport: 'Cricket', achievement: 'Captain of India’s 2007 T20 World Cup and 2011 ODI World Cup winning teams.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=700&q=80' },
  { name: 'Virat Kohli', sport: 'Cricket', achievement: 'India’s leading modern run scorer and Player of the Tournament at the 2014 and 2023 ODI World Cups.', image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=700&q=80' },
  { name: 'Neeraj Chopra', sport: 'Athletics', achievement: 'India’s first Olympic track-and-field gold medallist and World Champion in javelin throw.', image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=700&q=80' },
  { name: 'P. V. Sindhu', sport: 'Badminton', achievement: 'Olympic silver and bronze medallist, and World Champion in women’s singles badminton.', image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=700&q=80' },
  { name: 'Mary Kom', sport: 'Boxing', achievement: 'Six-time World Champion and Olympic bronze medallist who transformed Indian women’s boxing.', image: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=700&q=80' },
  { name: 'Abhinav Bindra', sport: 'Shooting', achievement: 'India’s first individual Olympic gold medallist, winning the 10m air rifle title in 2008.', image: 'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=700&q=80' },
  { name: 'Sakshi Malik', sport: 'Wrestling', achievement: 'India’s first female wrestler to win an Olympic medal, taking bronze at Rio 2016.', image: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=700&q=80' },
  { name: 'Viswanathan Anand', sport: 'Chess', achievement: 'Five-time World Chess Champion and India’s first undisputed chess world champion.', image: 'https://images.unsplash.com/photo-1586165368502-1BAD197a6461?auto=format&fit=crop&w=700&q=80' },
  { name: 'Hima Das', sport: 'Athletics', achievement: 'The first Indian track athlete to win a gold medal at an IAAF global competition.', image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=700&q=80' },
  { name: 'Dipa Karmakar', sport: 'Gymnastics', achievement: 'The first Indian female gymnast to compete at the Olympics and a pioneer of the Produnova vault.', image: 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=700&q=80' },
  { name: 'Avani Lekhara', sport: 'Para Shooting', achievement: 'The first Indian woman to win two Paralympic gold medals, in shooting at Tokyo 2020.', image: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=700&q=80' }
];

const cricketPlayers = [
  { name: 'Kapil Dev', role: 'All-rounder & former captain', achievement: 'Led India to its first Cricket World Cup title in 1983.', details: 'Kapil Dev was one of India’s finest fast-bowling all-rounders. His leadership, athleticism and unforgettable 175 against Zimbabwe helped create India’s first World Cup winning story.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80', highlights: '1983 World Cup captain; 434 Test wickets; 5,248 Test runs' },
  { name: 'Sunil Gavaskar', role: 'Opening batter', achievement: 'The first batter to reach 10,000 Test runs.', details: 'Sunil Gavaskar set a new standard for opening batters with his technique, concentration and courage against the fastest bowlers of his era.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80', highlights: 'First 10,000 Test runs; 34 Test centuries; 1983 World Cup winner' },
  { name: 'Sachin Tendulkar', role: 'Batter', achievement: 'First player to score a double century in ODI cricket and a member of the 2011 World Cup winning team.', details: 'Sachin Tendulkar’s international career lasted more than two decades. His consistency, technique and influence made him one of the most important figures in world cricket.', image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=900&q=80', highlights: '100 international centuries; 2011 World Cup winner; 200 Test matches' },
  { name: 'M. S. Dhoni', role: 'Wicketkeeper-batter & captain', achievement: 'Captain of India’s 2007 T20 World Cup and 2011 ODI World Cup winning teams.', details: 'M. S. Dhoni became known for calm decision-making, sharp wicketkeeping and finishing matches under pressure. He is the only captain to win the three major ICC limited-overs trophies.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80', highlights: '2007 T20 World Cup; 2011 ODI World Cup; 2013 Champions Trophy' },
  { name: 'Virat Kohli', role: 'Top-order batter', achievement: 'One of India’s leading modern run scorers and Player of the Tournament at the 2023 ODI World Cup.', details: 'Virat Kohli is celebrated for his fitness, intensity and consistency across formats. His chase batting and leadership helped define a new generation of Indian cricket.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80', highlights: '2023 ODI World Cup Player of the Tournament; 50 ODI centuries; former India captain' },
  { name: 'Rohit Sharma', role: 'Opening batter & former captain', achievement: 'Captain of India’s 2024 T20 World Cup winning team and holder of the highest ODI individual score.', details: 'Rohit Sharma combines timing, power and elegant stroke play. His leadership and attacking approach were central to India’s 2024 T20 World Cup campaign.', image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=900&q=80', highlights: '2024 T20 World Cup captain; 264 ODI runs in one innings; two-time T20 World Cup winner' },
  { name: 'Rahul Dravid', role: 'Batter & former coach', achievement: 'A member of India’s 2007 and 2011 World Cup squads and coach of the 2024 T20 World Cup winning team.', details: 'Rahul Dravid was known as “The Wall” for his patience and technique. As coach, he helped build the team culture that lifted the 2024 T20 World Cup.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80', highlights: '13,288 Test runs; 2018 U19 World Cup coach; 2024 T20 World Cup coach' },
  { name: 'Jasprit Bumrah', role: 'Fast bowler', achievement: 'Player of the Tournament in India’s 2024 T20 World Cup winning campaign.', details: 'Jasprit Bumrah changed the possibilities of Indian fast bowling with his unusual action, control and ability to perform in decisive moments.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80', highlights: '2024 T20 World Cup Player of the Tournament; elite all-format fast bowler' },
  { name: 'Anil Kumble', role: 'Leg-spinner & former captain', achievement: 'India’s leading Test wicket-taker and one of the most respected bowlers in cricket history.', details: 'Anil Kumble’s accuracy, patience and competitive spirit made him a match-winning spinner. He remains India’s most successful Test bowler.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80', highlights: '619 Test wickets; 10 wickets in one Test innings; 1996 World Cup squad' },
  { name: 'Mithali Raj', role: 'Batter & former captain', achievement: 'India’s former women’s cricket captain and one of the highest run scorers in women’s international cricket.', details: 'Mithali Raj led Indian women’s cricket for years with grace, discipline and remarkable consistency, inspiring a wider audience for the women’s game.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80', highlights: '7,000+ ODI runs; two-time ODI World Cup finalist; former India captain' },
  { name: 'Jhulan Goswami', role: 'Fast bowler', achievement: 'One of women’s cricket’s most successful fast bowlers and a World Cup finalist with India.', details: 'Jhulan Goswami brought pace, movement and longevity to women’s cricket. Her career helped establish fast bowling as a major strength for Indian women.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80', highlights: '2007 ICC Women’s Player of the Year; 2005 and 2017 World Cup finalist' },
  { name: 'Harmanpreet Kaur', role: 'All-rounder & captain', achievement: 'Known for her historic 171 not out in the 2017 Women’s World Cup semi-final.', details: 'Harmanpreet Kaur is one of India’s most powerful all-rounders. Her fearless batting has become a landmark in the growth of women’s cricket.', image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=900&q=80', highlights: '171* in 2017 World Cup; 2018 T20I captain; India women’s leader' }
];

const sportsDisciplines = [
  { name: 'Cricket', note: 'From local grounds to World Cup victories, cricket is played and followed across every region of India.', icon: '🏏' },
  { name: 'Hockey', note: 'India’s national sport legacy includes eight Olympic gold medals and a proud modern revival.', icon: '🏑' },
  { name: 'Badminton', note: 'Indian shuttlers have built a strong international presence through Olympic and world championship success.', icon: '🏸' },
  { name: 'Athletics', note: 'Javelin, sprinting and track-and-field champions have created new inspiration for young athletes.', icon: '🏃' },
  { name: 'Wrestling & Boxing', note: 'Indian grapplers and boxers combine traditional strength with world-class competitive training.', icon: '🥊' },
  { name: 'Chess & Shooting', note: 'India’s strategic and precision sports tradition now includes global champions and a new generation of stars.', icon: '♟' },
  { name: 'Football', note: 'Football culture thrives through national leagues, state competitions and passionate local communities.', icon: '⚽' },
  { name: 'Para-Sports', note: 'Indian para-athletes continue to break barriers and win medals on the world stage.', icon: '🏅' }
];

const winningMoments = [
  { year: '1983', title: 'First Cricket World Cup', text: 'Kapil Dev’s team defeated the West Indies at Lord’s, changing the place of cricket in India forever.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80' },
  { year: '2007', title: 'First T20 World Cup', text: 'M. S. Dhoni led a young Indian team to the inaugural ICC Men’s T20 World Cup title.', image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80' },
  { year: '2011', title: 'Home World Cup Triumph', text: 'India won the ODI World Cup on home soil, with Dhoni finishing the final with a famous six.', image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=900&q=80' },
  { year: '2016', title: 'Rio Wrestling Medal', text: 'Sakshi Malik became India’s first female wrestler to win an Olympic medal.', image: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=80' },
  { year: '2018', title: 'Asian Games Javelin Gold', text: 'Neeraj Chopra’s Asian Games victory marked the rise of a new athletics icon.', image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80' },
  { year: '2020', title: 'Historic Olympic Gold', text: 'Neeraj Chopra won India’s first Olympic athletics gold in the javelin throw at Tokyo.', image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80' },
  { year: '2022', title: 'Chess Olympiad Momentum', text: 'India’s young chess teams delivered strong performances and showed the depth of the country’s chess culture.', image: 'https://images.unsplash.com/photo-1586165368502-1BAD197a6461?auto=format&fit=crop&w=900&q=80' },
  { year: '2024', title: 'T20 World Cup Glory', text: 'India lifted the Men’s T20 World Cup after an unbeaten campaign and a dramatic final.', image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80' }
];

const regionProfiles = [
  { name: 'North India', states: 'Punjab, Haryana, Delhi, Uttar Pradesh, Uttarakhand, Himachal Pradesh, Rajasthan', languages: 'Hindi, Punjabi, Haryanvi, Kumaoni, Garhwali, Urdu', dress: 'Salwar Kameez, Ghagra, Turban, Pahari woolens', food: 'Chole Bhature, Paratha, Rajma, Dal Makhani, Chaat', festivals: 'Diwali, Holi, Baisakhi, Teej, Kullu Dussehra', dance: 'Kathak, Bhangra, Giddha, Nati', art: 'Phulkari, Kangra painting, Chikankari', heritage: 'Taj Mahal, Varanasi, Golden Temple, Qutub Minar' },
  { name: 'South India', states: 'Tamil Nadu, Karnataka, Kerala, Telangana, Andhra Pradesh', languages: 'Tamil, Telugu, Kannada, Malayalam, Tulu, Konkani', dress: 'Veshti, Kanjeevaram Saree, Mundu, Mysore silk', food: 'Dosa, Idli, Sambar, Appam, Biryani, Ragi Mudde', festivals: 'Onam, Pongal, Ugadi, Mysuru Dasara, Bonalu', dance: 'Bharatanatyam, Kathakali, Kuchipudi, Yakshagana', art: 'Mysore painting, bronze casting, mural art', heritage: 'Hampi, Meenakshi Temple, Belur, Srirangam' },
  { name: 'East India', states: 'West Bengal, Bihar, Odisha, Jharkhand', languages: 'Bengali, Odia, Maithili, Bhojpuri, Santali', dress: 'Sarees, Dhoti, Sambalpuri textiles, Gamcha', food: 'Macher Jhol, Rasgulla, Litti Chokha, Pakhala', festivals: 'Durga Puja, Rath Yatra, Chhath, Nuakhai', dance: 'Odissi, Chhau, Jhumur, Dandiya-inspired folk forms', art: 'Madhubani, Pattachitra, Kantha', heritage: 'Konark, Nalanda, Bishnupur, Bodh Gaya' },
  { name: 'West India', states: 'Gujarat, Maharashtra, Goa, Rajasthan', languages: 'Gujarati, Marathi, Konkani, Rajasthani', dress: 'Chaniya Choli, Nauvari Saree, Bandhani, Ghagra', food: 'Dhokla, Thepla, Pav Bhaji, Seafood, Dal Baati', festivals: 'Navratri, Ganesh Chaturthi, Shigmo, Teej', dance: 'Garba, Lavani, Dandiya, Ghoomar', art: 'Warli, Bandhani, Blue Pottery, Goa tile art', heritage: 'Ajanta, Ellora, Hampi, Rani ki Vav, Old Goa' },
  { name: 'Central India', states: 'Madhya Pradesh, Chhattisgarh', languages: 'Hindi, Chhattisgarhi, Bundeli, Gondi', dress: 'Maheshwari sarees, tribal attire, regional weaves', food: 'Poha, Bhutte ka Kees, Fara, Chila', festivals: 'Bastar Dussehra, Khajuraho Dance Festival', dance: 'Rai, Panthi, Matki, Gaur Maria dance', art: 'Gond art, bell metal craft, tribal painting', heritage: 'Sanchi, Khajuraho, Sirpur, Bastar' },
  { name: 'North-East India', states: 'Assam, Arunachal Pradesh, Meghalaya, Nagaland, Manipur, Mizoram, Tripura, Sikkim', languages: 'Assamese, Mizo, Khasi, Meitei, Nepali, Bodo, Naga languages', dress: 'Mekhela Chador, Puan, Phanek, Gho, traditional shawls', food: 'Khar, Momos, Thukpa, Eromba, Jadoh, Bamboo shoot dishes', festivals: 'Bihu, Hornbill, Losar, Wangala, Yaoshang', dance: 'Bihu, Manipuri Raas, Cheraw, Cham, Ponung', art: 'Bamboo weaving, cane craft, handloom, tribal beadwork', heritage: 'Tawang, Kaziranga, living root bridges, Kangla' },
  { name: 'Himalayan Region', states: 'Himachal Pradesh, Uttarakhand, Sikkim, Arunachal Pradesh', languages: 'Hindi, Pahari, Nepali, Lepcha, Bhutia, Sikkimese', dress: 'Woolen shawls, Bakhu, traditional mountain attire', food: 'Dham, Siddu, Kafuli, Thukpa, Momos', festivals: 'Kullu Dussehra, Losar, Nanda Devi Raj Jat', dance: 'Nati, Cham, folk mountain dances', art: 'Thangka, Aipan, Chamba Rumal', heritage: 'Kedarnath, Gangotri, Rumtek, monasteries' }
];

const languageCards = [
  { name: 'Hindi', script: 'देवनागरी', note: 'One of the most widely spoken languages in India and a major link language across states.' },
  { name: 'Bengali', script: 'বাংলা', note: 'The official language of West Bengal and part of the eastern cultural sphere.' },
  { name: 'Tamil', script: 'தமிழ்', note: 'A classical language with a long literary and temple tradition in South India.' },
  { name: 'Telugu', script: 'తెలుగు', note: 'A major South Indian language with rich literary, musical and folk traditions.' },
  { name: 'Marathi', script: 'मराठी', note: 'A vibrant language tied to Maharashtra’s literature, theatre and folk culture.' },
  { name: 'Gujarati', script: 'ગુજરાતી', note: 'Known for its literary heritage, business traditions and vibrant festivals.' },
  { name: 'Punjabi', script: 'ਪੰਜਾਬੀ', note: 'Strongly tied to music, agriculture, diaspora culture and folk traditions.' },
  { name: 'Malayalam', script: 'മലയാളം', note: 'Associated with Kerala’s literary heritage, performing arts and social reform.' },
  { name: 'Kannada', script: 'ಕನ್ನಡ', note: 'The language of Karnataka’s classical and regional artistic traditions.' },
  { name: 'Assamese', script: 'অসমীয়া', note: 'Essential to Assam’s cultural life, literature and festivals.' }
];

const dressCards = [
  { state: 'Punjab', name: 'Salwar Kameez & Turban', summary: 'Comfortable, elegant and symbolic of regional identity and community values.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSPeX4TAWdv-dodUA5kSi-GF1FYb6b28h6JbofLz6F9yy7CCZwGJqfG_1iT&s=10' },
  { state: 'Gujarat', name: 'Chaniya Choli & Kediyu', summary: 'Worn during festivals and celebrations, especially during Navratri and community gatherings.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcREul9buio9LX01BcJf2mTaUeya1AuM2GLZoJy_y_O-uQ&s=10' },
  { state: 'Rajasthan', name: 'Ghagra, Bandhani & Lehengas', summary: 'Reflecting the desert climate, royal heritage and rich textile crafts.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8P6ohwlKaRFNV_fx1j041gmbSChclCVVSJS_kwLt5kGb5qNiqKOQWCsI&s=10' },
  { state: 'West Bengal', name: 'Saree & Dhoti', summary: 'Traditional draping with strong connections to Bengali culture, rituals and family life.', image: 'https://images.unsplash.com/photo-1593030761757-71fae45b9345?auto=format&fit=crop&w=900&q=80' },
  { state: 'Maharashtra', name: 'Nauvari Saree & Dhoti', summary: 'A strong signature of Marathi tradition and regional craftsmanship.', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80' },
  { state: 'South India', name: 'Veshti & Kanjeevaram Saree', summary: 'Associated with temple traditions, weddings, classical dance and ritual life.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
  { state: 'Kashmir', name: 'Pheran & Shawls', summary: 'Designed for cold climates and woven traditions rooted in local aesthetics.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
  { state: 'North-East India', name: 'Regional Traditional Attire', summary: 'Highly diverse across communities, woven with local fibers, motifs and identity markers.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' }
];

const cuisineCards = [
  { name: 'Chole Bhature', region: 'North India', description: 'A beloved North Indian combination known for its rich taste and festive appeal.', background: 'Strongly linked with Punjabi and Delhi food culture.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQHU1fByG8YckA7rontk1UPdQ7a-1pGNStJ1YIEAwwZwixNh96YthNHaAN0&s=10' },
  { name: 'Dosa & Idli', region: 'South India', description: 'Popular breakfast foods with a deep connection to regional culinary traditions and fermentation practices.', background: 'A defining part of Karnataka, Tamil Nadu and Kerala cuisine.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTPrtAye7W25iT0_Tj2tcCN6Rs3TWj6mJ-Y3lVhMn9LyK1RDIBqy2sLOCHU&s=10' },
  { name: 'Macher Jhol', region: 'East India', description: 'A classic fish curry strongly associated with Bengali food traditions.', background: 'Known for its use of mustard, spices and local river fish.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRJAB8MznBrRaUjsjaigsBEE00m9PBrXxII4LfG6MaMUw&s' },
  { name: 'Dhokla', region: 'West India', description: 'A fluffy vegetarian snack celebrated for its lightness and taste.', background: 'Closely associated with Gujarati cuisine and street food culture.', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80' },
  { name: 'Momos', region: 'North-East India', description: 'A much-loved regional snack, often served with spicy chutneys and local flavor variations.', background: 'A common food tradition across Himalayan and North-Eastern communities.', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80' },
  { name: 'Thepla & Undhiyu', region: 'Gujarat', description: 'Recognized for their festive and family-centered food culture.', background: 'Often associated with travel, craft, and seasonal celebrations.', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80' }
];

const festivalCards = [
  { name: 'Diwali', region: 'Across India', season: 'October–November', significance: 'Festival of lights and the victory of light over darkness.', celebration: 'Lakshmi worship, lights, sweets, rangoli, family gatherings and fireworks.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjIUQ4T5fmPRArSBs_hYPnl4EG1UGPocUg6P595X2TWA&s=10' },
  { name: 'Holi', region: 'North and West India', season: 'March', significance: 'Festival of colours and spring celebration.', celebration: 'Playful colour throwing, music, community gatherings and sweets.', image: 'https://c4.wallpaperflare.com/wallpaper/204/211/713/color-colours-festival-hindu-wallpaper-preview.jpg' },
  { name: 'Onam', region: 'Kerala', season: 'August–September', significance: 'A harvest festival with strong community and family traditions.', celebration: 'Pookalam, sadya meals, boat races and cultural performances.', image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80' },
  { name: 'Pongal', region: 'Tamil Nadu', season: 'January', significance: 'A harvest festival celebrating abundance and gratitude.', celebration: 'Preparing pongal, decorating homes and symbolic festive rituals.', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80' },
  { name: 'Durga Puja', region: 'West Bengal', season: 'September–October', significance: 'A major festival honouring the divine feminine and artistic expression.', celebration: 'Idol worship, community gatherings, food and cultural programmes.', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' },
  { name: 'Bihu', region: 'Assam', season: 'April', significance: 'A spring festival marking agricultural cycles and seasonal renewal.', celebration: 'Dance, music, feasts and community festivities.', image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80' }
];

const musicCards = [
  { type: 'Classical', name: 'Bharatanatyam', note: 'A classical dance tradition of Tamil Nadu known for its precise gestures and storytelling.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
  { type: 'Classical', name: 'Kathak', note: 'A North Indian classical dance tradition associated with storytelling and rhythmic footwork.', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80' },
  { type: 'Classical', name: 'Kathakali', note: 'A vibrant Kerala tradition with expressive face makeup and dramatic movement.', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80' },
  { type: 'Classical', name: 'Odissi', note: 'A classical form from Odisha known for its sculptural posture and grace.', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80' },
  { type: 'Folk', name: 'Bhangra', note: 'Popular folk dance from Punjab, often associated with harvest and community joy.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
  { type: 'Folk', name: 'Garba', note: 'A festive dance tradition centred on devotion, rhythm and community participation.', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80' }
];

const artCards = [
  { name: 'Madhubani', state: 'Bihar', background: 'A traditional painting form known for bright colours and symbolic motifs.', note: 'Often done by women and rooted in folk storytelling.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_pemVYwt0prmTHB0ll7ahDBLGlLd7QY4i5G3oUOR3WBVAVZYVOtCJhJk&s=10' },
  { name: 'Warli', state: 'Maharashtra', background: 'A tribal art tradition using geometric patterns and scenes from daily life.', note: 'Strongly linked with village culture and natural surroundings.', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' },
  { name: 'Pattachitra', state: 'Odisha', background: 'Traditional painted cloth or scrolls depicting mythological narratives.', note: 'Known for storytelling and temple-linked visual traditions.', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80' },
  { name: 'Phulkari', state: 'Punjab', background: 'Decorative embroidery once associated with gifting and festive celebration.', note: 'A beautiful example of household craft and textile artistry.', image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80' },
  { name: 'Gond Art', state: 'Central India', background: 'A vibrant tribal art tradition with story-telling motifs and nature-based themes.', note: 'Popular in Madhya Pradesh and adjoining areas.', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' },
  { name: 'Chikankari', state: 'Uttar Pradesh', background: 'Delicate white-on-white embroidery traditionally associated with Lucknow.', note: 'A craft with rich cultural and urban heritage links.', image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80' }
];

const heritageCards = [
  { name: 'Taj Mahal', location: 'Agra, Uttar Pradesh', style: 'Mughal architecture', significance: 'A symbol of artistic, architectural and historical continuity in Indian heritage.', image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=900&q=80' },
  { name: 'Konark Sun Temple', location: 'Odisha', style: 'Kalinga temple architecture', significance: 'An iconic example of temple design and solar symbolism.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCW-DLomhLI6GSdgHTfcKLLBKnvAvVZzNFXk_Qm2Fztg&s=10' },
  { name: 'Golden Temple', location: 'Amritsar, Punjab', style: 'Sikh architecture', significance: 'A living spiritual and community landmark of faith and service.', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' },
  { name: 'Sanchi Stupa', location: 'Madhya Pradesh', style: 'Buddhist architecture', significance: 'One of the oldest and most important Buddhist monuments in India.', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSVJQqm91jtCFpiDhTCusEGJFgGmCdiphv35bE-jTW2XQ&s=10' },
  { name: 'Hampi', location: 'Karnataka', style: 'Vijayanagara architecture', significance: 'A major site reflecting the grandeur of the Deccan kingdoms.', image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=900&q=80' },
  { name: 'Meenakshi Temple', location: 'Madurai, Tamil Nadu', style: 'Dravidian temple architecture', significance: 'Notable for sculptural detail, rituals and urban temple culture.', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' }
];

const knowledgeCards = [
  {
    title: 'Yoga',
    description: 'Yoga brings together movement, breath and concentration. Its many schools connect physical discipline with self-awareness and contemplative practice.',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'Living practice of body, breath and attention',
    details: 'Yoga is not only a physical routine. In Indian traditions, it is a disciplined way of aligning breath, posture, attention and ethical living so the mind can settle and become more aware.',
    focus: 'Wellbeing, concentration and mindful living',
    keyPoints: [
      'Links breath, movement and meditation to develop discipline and calm.',
      'Includes many schools such as Hatha, Vinyasa, Kundalini and contemplative yoga traditions.',
      'Used widely for physical health, stress reduction and inner awareness in daily life.'
    ]
  },
  {
    title: 'Ayurveda',
    description: 'Ayurveda views wellbeing through balance, daily routines, food and observation of the body. It remains part of India’s living health and wellness heritage.',
    image: 'https://images.unsplash.com/photo-1552693673-1bf958298935?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'A health system rooted in balance and daily rhythm',
    details: 'Ayurveda is one of India’s traditional systems of healthcare. It examines balance between body, digestion, environment and habits, with emphasis on prevention, lifestyle and seasonal awareness.',
    focus: 'Personalized wellness and everyday balance',
    keyPoints: [
      'Focuses on digestion, sleep, food, routines and seasonal living.',
      'Uses herbs, oils, massage and lifestyle adjustments as part of a holistic approach.',
      'Still influences modern wellness practices and community health traditions across India.'
    ]
  },
  {
    title: 'Meditation',
    description: 'Meditative practices appear across Indian philosophical and spiritual traditions. They encourage attention, reflection and a calmer relationship with everyday experience.',
    image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'Practices for attention, calm and insight',
    details: 'Meditation in India is embedded in many traditions, from Buddhist mindfulness to Vedantic reflection and devotional contemplation. It is used to develop awareness, emotional balance and clarity.',
    focus: 'Reflection, mental calm and inner clarity',
    keyPoints: [
      'Encourages concentration through breath, sound, mantra, silence or mindful observation.',
      'Supported by centuries of practice in monastic, household and yogic settings.',
      'Often used to reduce stress, improve focus and cultivate compassion.'
    ]
  },
  {
    title: 'Traditional Education',
    description: 'Gurukuls, temple learning, manuscripts and oral teaching preserved knowledge across generations. Storytelling and practice often worked alongside formal study.',
    image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'Knowledge preserved through teachers, practice and memory',
    details: 'Traditional education in India often worked through apprenticeship, memorization, oral recitation and close teacher-student learning. Forms of knowledge were carried through families, temples, monasteries and community spaces.',
    focus: 'Teacher-led learning and living knowledge',
    keyPoints: [
      'Gurukuls and local schools emphasized character, discipline and practical wisdom.',
      'Manuscripts, poetry and oral traditions carried language, law and cultural memory.',
      'Learning often linked theory with ritual, craft, ethics and community responsibility.'
    ]
  },
  {
    title: 'Indian Philosophy',
    description: 'Vedanta, Samkhya, Nyaya, Buddhism and many other traditions asked deep questions about knowledge, ethics, reality and the self.',
    image: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'Ideas that shaped ethics, inquiry and self-understanding',
    details: 'Indian philosophy is deeply diverse. It includes debates about reality, perception, duty, consciousness and liberation. These traditions shaped literature, politics, law, ritual and everyday moral thinking.',
    focus: 'Reason, ethics and experiential wisdom',
    keyPoints: [
      'Explores questions of self, reality, action and liberation across many schools.',
      'Influenced ethics, public life, yoga, literature and spiritual practice.',
      'Its insights continue to shape debates about knowledge, society and human purpose.'
    ]
  },
  {
    title: 'Agricultural Knowledge',
    description: 'Farmers have developed local knowledge of seasons, soil, seed diversity and water. This ecological understanding continues to shape sustainable rural life.',
    image: 'https://images.unsplash.com/photo-1499529112087-3cb3b73cec95?auto=format&fit=crop&w=900&q=80',
    detailTitle: 'Ecological wisdom shaped by land, seasons and community practice',
    details: 'Agricultural knowledge in India is rooted in careful observation of rainfall, soil, crop cycles and ecosystem relationships. Communities have built sophisticated systems for water use, seed selection and crop planning over generations.',
    focus: 'Sustainability, resilience and local adaptation',
    keyPoints: [
      'Includes knowledge of seasonal timing, soil health and crop diversity.',
      'Often passed through family farming traditions and regional ecological practices.',
      'Remains crucial for climate adaptation and resilient local food systems.'
    ]
  }
];

const modernCards = [
  { title: 'Social Media & Digital Culture', description: 'Creators use reels, podcasts and online communities to share regional music, dance, recipes and languages with audiences far beyond their home state.', image: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80' },
  { title: 'Bollywood & Regional Cinema', description: 'Films carry stories, music and social ideas across the country. Regional cinema also gives local languages and communities a powerful public voice.', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80' },
  { title: 'Urbanization & Migration', description: 'People move for education, work and opportunity, creating new neighbourhoods where languages, food and festivals meet every day.', image: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=900&q=80' },
  { title: 'Fusion Cuisine', description: 'Chefs and families reinterpret regional recipes with new ingredients and techniques, allowing tradition to evolve without losing its memory.', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80' },
  { title: 'Modern Fashion', description: 'Handloom, embroidery and heritage textiles are entering contemporary clothing, connecting craft communities with new designers and audiences.', image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80' },
  { title: 'Digital Preservation', description: 'Museums, archives and community projects are recording oral histories, performances and endangered languages for future generations.', image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80' }
];

const galleryItems = [
  { name: 'Taj Mahal', category: 'Heritage', image: heritageCards[0].image },
  { name: 'Konark Sun Temple', category: 'Architecture', image: heritageCards[1].image },
  { name: 'Sanchi Stupa', category: 'Heritage', image: heritageCards[3].image },
  { name: 'Salwar Kameez & Turban', category: 'Traditional Dress', image: dressCards[0].image },
  { name: 'Chaniya Choli & Kediyu', category: 'Traditional Dress', image: dressCards[1].image },
  { name: 'Ghagra, Bandhani & Lehengas', category: 'Traditional Dress', image: dressCards[2].image },
  { name: 'Chole Bhature', category: 'Cuisine', image: cuisineCards[0].image },
  { name: 'Dosa & Idli', category: 'Cuisine', image: cuisineCards[1].image },
  { name: 'Macher Jhol', category: 'Cuisine', image: cuisineCards[2].image },
  { name: 'Diwali', category: 'Festival', image: festivalCards[0].image },
  { name: 'Holi', category: 'Festival', image: festivalCards[1].image },
  { name: 'Madhubani', category: 'Art & Craft', image: artCards[0].image }
];

const calendarItems = [
  { month: 'January', festival: 'Pongal', region: 'Tamil Nadu', description: 'Harvest and gratitude festival marked by festive food and rituals.' },
  { month: 'March', festival: 'Holi', region: 'North and West India', description: 'Festival of colours celebrating spring and community joy.' },
  { month: 'April', festival: 'Bihu', region: 'Assam', description: 'A spring festival of music, dance and agricultural celebration.' },
  { month: 'August–September', festival: 'Onam', region: 'Kerala', description: 'Harvest festival with feasts, flower carpets and boat races.' },
  { month: 'September–October', festival: 'Durga Puja', region: 'West Bengal', description: 'Artistic festival with worship, community gatherings and cultural programmes.' },
  { month: 'October–November', festival: 'Diwali', region: 'Across India', description: 'Festival of lights with prayers, sweets and celebration across communities.' }
];

const facts = [
  'India has 28 states and 8 Union Territories.',
  'Sattriya is a classical dance tradition associated with Assam.',
  'Pattachitra is a traditional painting tradition strongly associated with Odisha.',
  'Warli painting is associated with Maharashtra.',
  'The living root bridges of Meghalaya demonstrate remarkable local ecological knowledge.',
  'Pochampally is renowned for its ikat textile tradition in Telangana.',
  'Aipan is a traditional decorative art associated with Uttarakhand.',
  'Madhubani painting is strongly associated with Bihar.'
];

const quickNavItems = [
  ['Home', 'home'],
  ['Newly Added', 'newly-added'],
  ['Premium Membership', 'membership'],
  ['Virtual Museum', 'museum'],
  ['Cultural Timeline', 'timeline'],
  ['User Account', 'account'],
  ['States & Regions', 'states'],
  ['India Map', 'map'],
  ['Compare States', 'compare'],
  ['Languages', 'languages'],
  ['Traditional Dress', 'dresses'],
  ['Cuisine', 'cuisine'],
  ['Festivals', 'festivals'],
  ['Music & Dance', 'music'],
  ['Art & Handicrafts', 'art'],
  ['Architecture & Heritage', 'heritage'],
  ['Knowledge & Traditions', 'knowledge'],
  ['Modern India', 'modern'],
  ['Sports', 'sports'],
  ['Politics & Governance', 'politics'],
  ['Discover India', 'discover'],
  ['Cultural Quiz', 'quiz'],
  ['Cultural Gallery', 'gallery'],
  ['About the Project', 'about']
];

const homeIntroSections = [
  { title: 'Languages', label: 'Many voices, many scripts', description: 'Discover India through Hindi, Bengali, Tamil, Telugu, Punjabi, Malayalam and more.', target: 'languages', Icon: Languages },
  { title: 'Traditional Dress', label: 'Identity in cloth', description: 'Explore textiles, drapes and regional clothing shaped by craft, climate and history.', target: 'dresses', Icon: Crown },
  { title: 'Cuisine', label: 'A taste of every region', description: 'From litti chokha and dal baati to appam, pakhala and momos, food traditions tell local stories.', target: 'cuisine', Icon: Utensils },
  { title: 'Festivals', label: 'Celebrating together', description: 'Meet the lights, colours, harvests and community rituals that bring people together.', target: 'festivals', Icon: CalendarDays },
  { title: 'Music & Dance', label: 'Rhythms of India', description: 'Classical traditions and vibrant folk forms carry stories through movement and sound.', target: 'music', Icon: Music },
  { title: 'Art & Handicrafts', label: 'Living creativity', description: 'Madhubani, Warli, Pattachitra, Phulkari, Gond and countless local crafts await.', target: 'art', Icon: Palette },
  { title: 'Architecture', label: 'Heritage in stone', description: 'Temples, forts, mosques, churches, stupas and palaces reveal layered histories.', target: 'heritage', Icon: Landmark },
  { title: 'Knowledge', label: 'Ideas and traditions', description: 'Explore yoga, Ayurveda, meditation, philosophy and local ecological knowledge.', target: 'knowledge', Icon: BookOpen },
  { title: 'Sports', label: 'Passion and achievement', description: 'From cricket and hockey to badminton, athletics, chess and para-sports.', target: 'sports', Icon: Trophy },
  { title: 'Governance', label: 'How India works', description: 'Understand India’s Union and State governments, representatives and civic structure.', target: 'politics', Icon: Building2 }
];


const heritageCollections = {
  languages: { shortLabel: 'Languages', items: languageCards, kind: 'language' },
  dresses: { shortLabel: 'Dress', items: dressCards, kind: 'dress' },
  cuisine: { shortLabel: 'Food', items: cuisineCards, kind: 'cuisine' },
  festivals: { shortLabel: 'Festivals', items: festivalCards, kind: 'festival' },
  music: { shortLabel: 'Music & Dance', items: musicCards, kind: 'music' },
  art: { shortLabel: 'Art & Craft', items: artCards, kind: 'art' },
  heritage: { shortLabel: 'Architecture', items: heritageCards, kind: 'heritage' },
  knowledge: { shortLabel: 'Knowledge', items: knowledgeCards, kind: 'knowledge' },
};
const heritageThemes = homeIntroSections
  .filter(({ target }) => heritageCollections[target])
  .map(theme => ({ ...theme, ...heritageCollections[theme.target] }));

const viewForTarget = {
  home: 'home', 'newly-added': 'newly-added', states: 'states', languages: 'languages', sports: 'sports', politics: 'politics', about: 'about',
  dresses: 'languages', cuisine: 'languages', festivals: 'languages', music: 'languages', art: 'languages', heritage: 'languages',
  knowledge: 'languages', modern: 'home', map: 'home', compare: 'home', discover: 'home', quiz: 'home', gallery: 'home',
  museum: 'home', timeline: 'home', account: 'home'
};

function getGlobalSearchItems() {
  return [
    ...states.map((state) => ({ type: 'State', title: state.name, detail: `${state.region} · ${state.languages} · ${state.food}`, searchText: Object.values(state).join(' '), state })),
    ...politicalData.states.map((state) => ({ type: 'Governance', title: state.name, detail: `${state.capital} · Chief Minister: ${state.chiefMinister}`, searchText: Object.values(state).join(' '), target: 'politics' })),
    ...regionProfiles.map((regionProfile) => ({ type: 'Region', title: regionProfile.name, detail: `${regionProfile.states} · ${regionProfile.languages}`, searchText: Object.values(regionProfile).join(' '), target: 'states' })),
    ...languageCards.map((item) => ({ type: 'Language', title: item.name, detail: item.note, searchText: Object.values(item).join(' '), target: 'languages' })),
    ...dressCards.map((item) => ({ type: 'Dress', title: item.name, detail: `${item.state} · ${item.summary}`, searchText: Object.values(item).join(' '), target: 'dresses' })),
    ...cuisineCards.map((item) => ({ type: 'Cuisine', title: item.name, detail: `${item.region} · ${item.description}`, searchText: Object.values(item).join(' '), target: 'cuisine' })),
    ...festivalCards.map((item) => ({ type: 'Festival', title: item.name, detail: `${item.region} · ${item.significance}`, searchText: Object.values(item).join(' '), target: 'festivals' })),
    ...musicCards.map((item) => ({ type: 'Music & Dance', title: item.name, detail: `${item.type} · ${item.note}`, searchText: Object.values(item).join(' '), target: 'music' })),
    ...artCards.map((item) => ({ type: 'Art & Craft', title: item.name, detail: `${item.state} · ${item.background}`, searchText: Object.values(item).join(' '), target: 'art' })),
    ...heritageCards.map((item) => ({ type: 'Heritage', title: item.name, detail: `${item.location} · ${item.style}`, searchText: Object.values(item).join(' '), target: 'heritage' })),
    ...knowledgeCards.map((item) => ({ type: 'Knowledge', title: item.title, detail: item.description, searchText: Object.values(item).join(' '), target: 'knowledge' })),
    ...modernCards.map((item) => ({ type: 'Modern Culture', title: item.title, detail: item.description, searchText: Object.values(item).join(' '), target: 'modern' })),
    ...sportsPlayers.map((item) => ({ type: 'Sports', title: item.name, detail: `${item.sport} · ${item.achievement}`, searchText: Object.values(item).join(' '), target: 'sports' })),
    ...sportsDisciplines.map((item) => ({ type: 'Sports', title: item.name, detail: item.note, searchText: Object.values(item).join(' '), target: 'sports' })),
    ...winningMoments.map((item) => ({ type: 'Sports', title: item.title, detail: `${item.year} · ${item.text}`, searchText: Object.values(item).join(' '), target: 'sports' })),
    ...[['Population & Religious Diversity', 'population'], ['Weather & Climate Explorer', 'weather'], ['Agriculture & Farming Explorer', 'agriculture']].map(([title, explorer]) => ({ type: 'Section', title, detail: 'Newly Added explorer', searchText: title, target: 'newly-added', explorer })),
    ...quickNavItems.map(([title, target]) => ({ type: 'Section', title, detail: `Explore ${title.toLowerCase()}`, searchText: title, target }))
  ];
}

const stateImageOverrides = {
  'Andhra Pradesh': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Tirumala_090615.jpg/330px-Tirumala_090615.jpg?utm_source=en.wikipedia.org&utm_campaign=parser&utm_content=thumbnail',
  'Arunachal Pradesh': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRY140CSV2LTXfoeMVyM-96ulv6_KSkcvB9aYCTn0Rbx7ydryCrvLIU2aNX&s=10',
  Assam: 'https://www.ibef.org/assets/images/states/Assam-2.jpg',
  Bihar: 'https://media.istockphoto.com/id/1129899392/photo/big-statue-of-buddha-bodh-gaya-india-famous-buddhist-place-of-interest.jpg?s=612x612&w=0&k=20&c=CMr9OhGrBlvmAXZFgKlQsJ3XihxOdSDorkic7_zA0Nk=',
  Chhattisgarh: 'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/06/e1/07/70/bhoramdeo-temple.jpg?w=1200&h=1200&s=1',
  Goa: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRVf0XAAEV1-MxfzhPgbQ2LdywsPP7V0MwDdMr6A1yGDdsWHeiSh5XBsZM&s=10',
  Gujarat: 'https://worldmedianetwork.uk/wp-content/uploads/2020/08/GUJRAT-A-WESTERN-COAST-STATE-IN-INDIA.jpg',
  Haryana: 'https://i.ytimg.com/vi/hdRjI-Lix3M/maxresdefault.jpg',
  'Himachal Pradesh': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSrpdjG4wWjI_5_Yrya1aXs6lNLK7Pu2zAlbd9_OISzD6AUMJ8ccMM4E0Q&s=10',
  'Jammu and Kashmir': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT5qyToMoXZixd2UXEGZh5DEkZ7Bmkyzemxa0sRyRsD85neq8Xb5YZOlzU&s=10',
  Jharkhand: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCsw7Kx6A7PdiWLbv995i7Jq1AL8ym7pe_Mt58ado0HrvQ4sj-DCxVktI&s=10',
  Karnataka: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Virupaksha_Temple%2CHampi%2CKarnataka.jpg/1200px-Virupaksha_Temple%2CHampi%2CKarnataka.jpg',
  Kerala: 'https://static.toiimg.com/photo/63365869.cms',
  'Madhya Pradesh': 'https://s7ap1.scene7.com/is/image/incredibleindia/orchha-fort-orchaa1-mp-attr-hero?qlt=82&ts=1726675060379',
  Maharashtra: 'https://s7ap1.scene7.com/is/image/incredibleindia/gateway-of-india-mumbai-maharashtra-2-attr-hero?qlt=82&ts=1727355556744',
  Manipur: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUJKNiJ3rnYnHh9gbwJkMW6LT0vowxWC3bTNXGUljkup_4Js9JPebwq0sP&s=10',
  Meghalaya: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdM9GYKaf-JzqhDv0YT1UXyx4dUQW5ihRdWzYZX7AVtUJwReNiDTXsl68&s=10',
  Mizoram: 'https://s7ap1.scene7.com/is/image/incredibleindia/art-cheraw-dance-aizawl-mizoram?qlt=82&ts=1726674876108',
  Nagaland: 'https://hornbillfestival.com/wp-content/uploads/2025/11/pexels-anusree-gs-44418848-30952346-1024x833.jpg',
  Odisha: 'https://neelamtours.com/files/product/image1/92/thumb_Explore_Odissa.jpg',
  Punjab: 'https://cdn.britannica.com/53/176353-050-5B854179/Harmandir-Sahib-Amritsar-Punjab-India.jpg',
  Rajasthan: 'https://s7ap1.scene7.com/is/image/incredibleindia/hawa-mahal-jaipur-rajasthan-city-1-hero?qlt=82&ts=1742200253577',
  Sikkim: 'https://res.cloudinary.com/ddjuftfy2/image/upload/f_webp,c_fill,q_auto/memphis/large/1572162314_1.jpg',
  'Tamil Nadu': 'https://d1bv4heaa2n05k.cloudfront.net/user-images/1552557246960/shutterstock-1013396287_main_1552557260545.jpeg',
  Telangana: 'https://s7ap1.scene7.com/is/image/incredibleindia/2-charminar-hyderabad-telangana-state-hero?qlt=82&ts=1726653487606',
  Tripura: 'https://www.tourmyindia.com/socialimg/tripura-touris.jpg',
  'Uttar Pradesh': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTd62mMvJ2xVTPWrfoE1ya8bVsIeQ1IyQlf9vsb_VlKiUF9Jb0Lw6WVs18&s=10',
  Uttarakhand: 'https://clubmahindra.gumlet.io/blog/media/section_images/desktop-re-0c53b508b4227b5.jpg?w=376&dpr=2.6',
  'West Bengal': 'https://s7ap1.scene7.com/is/image/incredibleindia/1-howrah-bridge-kolkata-west-bengal-city-hero?qlt=82&ts=1742154912631'
};
const stateImageCredits = {
  Karnataka: { text:'Virupaksha Temple · Hawin Printo C · CC BY-SA 4.0', url:'https://commons.wikimedia.org/wiki/File:Virupaksha_Temple,Hampi,Karnataka.jpg' },
  Maharashtra: { text:'Gateway of India · Incredible India', url:'https://www.incredibleindia.gov.in/en/maharashtra/mumbai/the-gateway-of-india' }
};

function getStateImagePlaceholder(name) {
  const hue = [...name].reduce((total, character) => total + character.charCodeAt(0), 0) % 40;
  const safeName = name.replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' })[character]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="hsl(${190 + hue},45%,35%)"/><stop offset="1" stop-color="hsl(${275 + hue},38%,28%)"/></linearGradient></defs><rect width="1200" height="700" fill="url(#bg)"/><circle cx="960" cy="165" r="115" fill="#ffd989" opacity=".72"/><path d="M0 510 260 300l190 170 210-245 290 285 250-180v370H0z" fill="#ffffff" opacity=".13"/><text x="70" y="590" fill="white" font-family="Arial,sans-serif" font-size="62" font-weight="700">${safeName}</text><text x="74" y="635" fill="#ffe5b0" font-family="Arial,sans-serif" font-size="22" letter-spacing="5">INDIAN CULTURE PROFILE</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getStateImage(name, index) {
  if (stateImageOverrides[name]) return stateImageOverrides[name];
  return getStateImagePlaceholder(name);
}

const mapColors = ['#f59e8b', '#8dd3c7', '#80b1d3', '#bebada', '#fb8072', '#b3de69', '#fccde5', '#bc80bd', '#ffed6f', '#a6d854'];
const featureDetailsByState = {
  Bihar: {
    'Traditional dress': {
      title: 'Bihar Saree and Dhoti-Kurta',
      image: 'https://images.unsplash.com/photo-1593030761757-71fae45b9345?auto=format&fit=crop&w=1100&q=85',
      summary: 'Practical regional clothing shaped by climate, ceremony and handloom traditions.',
      process: 'Cotton and silk fabrics are woven, dyed and draped for daily life, festivals and weddings. The saree and dhoti-kurta remain common traditional forms, often styled with local textiles and jewellery.',
      speciality: 'Clothing carries family customs and regional identity, while handloom work keeps weaving knowledge alive across communities.'
    },
    Festivals: {
      title: 'Chhath Puja',
      image: 'https://images.unsplash.com/photo-1602524814455-0aa0d0c4baa3?auto=format&fit=crop&w=1100&q=85',
      summary: 'A disciplined four-day festival dedicated to the Sun and gratitude for life, harvest and wellbeing.',
      process: 'Families prepare prasad, observe ritual cleanliness, fast and gather at rivers or ponds for evening and morning offerings to the setting and rising Sun.',
      speciality: 'The strong connection between family, community, water bodies and the Sun makes Chhath one of Bihar’s most distinctive living traditions.'
    },
    'Art & craft': {
      title: 'Madhubani Painting',
      image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1100&q=85',
      summary: 'A vibrant folk painting tradition from the Mithila region, filled with symbolic lines, figures and patterns.',
      process: 'Artists prepare a surface, sketch symbolic forms and fill them with natural or bright colours. Borders, repeated motifs and fine line work give each painting its visual rhythm.',
      speciality: 'Madhubani connects domestic art, mythology, nature and storytelling, and has grown from wall and floor painting into a respected contemporary craft.'
    },
    Heritage: {
      title: 'Bihar Heritage',
      sectionLabel: 'BIHAR · HERITAGE',
      summary: 'Two different heritage destinations that connect Bihar with Buddhist learning, pilgrimage and ancient knowledge networks.',
      items: [
        {
          title: 'Nalanda',
          image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTd442S9KryZZY3xYrOfpWYiNYQjLQ4bpu6NR0dBkZu1RZ1oeTPoIz7d3k&s=10',
          summary: 'The ruins of Nalanda preserve the memory of one of the ancient world’s great centres of learning.',
          process: 'Visitors walk through monastery courtyards, lecture spaces and archaeological remains that reveal how students and scholars lived and studied here.',
          speciality: 'Nalanda represents Bihar’s deep connection with scholarship, Buddhist philosophy, international exchange and ancient architecture.'
        },
        {
          title: 'Bodh Gaya',
          image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ2js6c0ZqDvjz9tdV4qf76nnAZY-xkXcI8lA6pX2H2Hw&s=10',
          summary: 'A major Buddhist pilgrimage destination associated with the Buddha’s enlightenment.',
          process: 'Pilgrims visit the Mahabodhi Temple complex, meditate near the sacred Bodhi Tree and take part in prayer, chanting and quiet reflection.',
          speciality: 'Bodh Gaya brings together spiritual practice, living pilgrimage and heritage architecture visited by people from Buddhist communities around the world.'
        }
      ]
    }
  }
};

function StateDetailPage() {
  const [theme, setTheme] = useCultureTheme();
  const { stateName } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [, setCmsRevision] = useState(0);
  useEffect(() => {
    let active = true;
    syncManagedStates().then((updated) => { if (active && updated) setCmsRevision((value) => value + 1); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const [activeFoodImage, setActiveFoodImage] = useState(null);
  const featureDetailRef = useRef(null);
  const state = states.find((item) => item.name === decodeURIComponent(stateName || ''));

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [stateName]);

  const returnToPrevious = () => {
    const origin = location.state?.returnTo;
    if (origin) {
      navigate('/', { replace: true, state: { activeView: origin.activeView, target: origin.target, scrollY: origin.scrollY } });
    } else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  useEffect(() => {
    if (selectedFeature) {
      featureDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedFeature]);

  if (!state) {
    return (
      <div className={`app theme-${theme} detailPage`}>
        <main className="detailNotFound">
          <div className="eyebrow dark">CULTURAL PROFILE</div>
          <h1>State profile not found</h1>
          <button className="primary" type="button" onClick={() => navigate('/')}>
            Back to explore <ArrowRight size={16} />
          </button>
        </main>
      </div>
    );
  }

  const isBihar = state.name === 'Bihar';
  const isUttarPradesh = state.name === 'Uttar Pradesh';
  const isUttarakhand = state.name === 'Uttarakhand';
  const detailedCuisineId = isBihar ? 'bihar-cuisine' : isUttarPradesh ? 'up-cuisine' : isUttarakhand ? 'uk-cuisine' : null;
  const stateFeatureDetails = featureDetailsByState[state.name] || {};
  const categoryItems = [
    { title: 'Languages', value: state.languages, description: 'Discover the languages and voices that shape everyday life, literature and community identity.', keyword: `${state.name} people language culture`, icon: Languages },
    { title: 'Traditional Dress', value: state.dress, description: 'Explore regional textiles, clothing traditions and the craftsmanship behind them.', keyword: `${state.name} traditional dress textile`, icon: Crown, featureKey: 'Traditional dress' },
    { title: 'Cuisine', value: state.food, description: 'Taste the ingredients, recipes and food traditions associated with the region.', keyword: `${state.name} traditional food cuisine`, icon: Utensils, featureKey: 'Food' },
    { title: 'Festivals', value: state.festival, description: 'Experience seasonal celebrations, rituals and gatherings across the state.', keyword: `${state.name} traditional festival celebration`, icon: CalendarDays, featureKey: 'Festivals' },
    { title: 'Music & Dance', value: state.dance, description: 'Meet the performing traditions, rhythms and storytelling that bring communities together.', keyword: `${state.name} folk dance performance`, icon: Music },
    { title: 'Art & Handicrafts', value: state.art, description: 'See the regional art forms, materials and hand skills passed between generations.', keyword: `${state.name} traditional handicrafts art`, icon: Palette, featureKey: 'Art & craft' },
    { title: 'Architecture', value: state.heritage, description: 'Explore sacred, historic and vernacular structures that reflect the state’s past.', keyword: `${state.name} heritage architecture monument`, icon: Landmark, featureKey: 'Heritage' },
    { title: 'Knowledge', value: state.tradition, description: 'Learn about local ecological knowledge, oral histories and living cultural practices.', keyword: `${state.name} traditional community culture`, icon: BookOpen }
  ];
  const places = String(state.heritage || '').split(',').map((name) => name.trim()).filter(Boolean);
  const foods = String(state.food || '').split(',').map((name) => name.trim()).filter(Boolean);

  return (
    <div className={`app theme-${theme} detailPage`}>
      <main className="stateDetailMain">
        <div className="stateDetailToolbar">
          <button className="detailBackLink" type="button" onClick={returnToPrevious}>
            <ArrowRight className="backIcon" size={16} /> Back to explorer
          </button>
          <button className="detailThemeButton" type="button" aria-pressed={theme === 'dark'}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
        <section className="stateDetailHero">
          <img src={getStateImage(state.name, state.name.length)} alt={`${state.name} cultural landscape`} onError={(event)=>{event.currentTarget.onerror=null;event.currentTarget.src=getStateImagePlaceholder(state.name);}} />
          {stateImageCredits[state.name]&&<a className="stateImageCredit" href={stateImageCredits[state.name].url} target="_blank" rel="noreferrer">Photo: {stateImageCredits[state.name].text}</a>}
          <div className="stateDetailHeroText">
            <div className="eyebrow">{state.region} · INDIA</div>
            <h1>{state.name}</h1>
            <p>{state.tradition}</p>
            <button className="stateHeroExplore" type="button" onClick={() => document.getElementById('state-culture')?.scrollIntoView({behavior:'smooth'})}>Explore the culture <ArrowRight size={16}/></button>
            {passportRegionId(state.name)&&<button className="stateHeroExplore" type="button" onClick={()=>navigate('/member?section=premium&experience=passport&record='+passportRegionId(state.name))}>Mark as visited · Premium <ArrowRight size={16}/></button>}
          </div>
        </section>

        <section className="detailContent stateEditorialContent">
          {isBihar && <BiharOverview/>}
          {isUttarPradesh && <UttarPradeshOverview/>}
          {isUttarakhand && <UttarakhandOverview/>}
          <section className="stateOverview" aria-labelledby="state-overview-title">
            <div className="stateSectionKicker">A PLACE OF MANY STORIES</div>
            <h2 id="state-overview-title">Discover {state.name}</h2>
            <p className="stateOverviewLead">{state.tradition}. From its regional landscape to its living customs, {state.name} carries a distinctive cultural identity shaped by generations of communities.</p>
            <div className="stateFactsGrid">
              <article><span>Region</span><strong>{state.region}</strong></article>
              <article><span>Languages</span><strong>{state.languages}</strong></article>
              <article><span>Signature cuisine</span><strong>{detailedCuisineId ? <a href={'#'+detailedCuisineId}>Explore regional specialities</a> : state.food}</strong></article>
              <article><span>Celebrations</span><strong>{state.festival}</strong></article>
            </div>
          </section>

          <section className="stateCultureSection" id="state-culture" aria-labelledby="state-culture-title">
            <div className="stateSectionHeading">
              <div><div className="stateSectionKicker">THE LIVING CULTURE</div><h2 id="state-culture-title">Explore the Culture</h2><p>Eight ways to experience the traditions and creative spirit of {state.name}.</p></div>
              <span className="stateSectionCount">08 CULTURAL LENSES</span>
            </div>
            <div className="stateCultureGrid">
              {categoryItems.map(({title,value,description,keyword,icon:Icon,featureKey}) => (
                <button className="stateCultureCard" type="button" key={title} onClick={() => { if(detailedCuisineId && featureKey === 'Food') { setSelectedFeature(null); document.getElementById(detailedCuisineId)?.scrollIntoView({behavior:'smooth',block:'start'}); return; } setSelectedFeature(stateFeatureDetails[featureKey] || {title,summary:`${value}. ${description}`,process:description,speciality:`A distinctive part of the cultural identity of ${state.name}.`,image:{searchKeyword:keyword}}); }}>
                  <span className="stateCultureImage"><CardImage keyword={keyword} title={title} stateName={state.name} alt={`${title} of ${state.name}`}/><span className="stateCultureIcon"><Icon size={18}/></span></span>
                  <span className="stateCultureCopy"><strong>{title}</strong><small>{description}</small><span className="stateCultureLink">Explore <ArrowRight size={15}/></span></span>
                </button>
              ))}
            </div>
          </section>

          {isBihar ? <BiharPlaces/> : isUttarPradesh ? <UttarPradeshPlaces/> : isUttarakhand ? <UttarakhandPlaces/> : <section className="statePlacesSection" aria-labelledby="state-places-title">
            <div className="stateSectionHeading"><div><div className="stateSectionKicker">LANDMARKS & HERITAGE</div><h2 id="state-places-title">Explore Famous Places</h2><p>Places connected to the history, faith and identity of {state.name}.</p></div></div>
            <div className="statePlacesGrid">
              {places.map((place,index) => <article className="statePlaceCard" key={place}><CardImage keyword={`${place} ${state.name} India landmark`} title={place} stateName={state.name} alt={`${place}, ${state.name}`}/><div><span>DESTINATION 0{index+1}</span><h3>{place}</h3><p>A notable heritage destination in {state.name}, reflecting the region’s distinctive history and cultural landscape.</p></div></article>)}
            </div>
          </section>

          }
          {isBihar ? <BiharCuisine/> : isUttarPradesh ? <UttarPradeshCuisine/> : isUttarakhand ? <UttarakhandCuisine/> : <section className="stateExperiencesSection" aria-labelledby="state-experiences-title">
            <div className="stateSectionHeading"><div><div className="stateSectionKicker">TASTE & TRADITION</div><h2 id="state-experiences-title">Food & Local Experiences</h2><p>Discover flavours and everyday traditions that make {state.name} memorable.</p></div></div>
            <div className="stateExperiencesGrid">
              {foods.map((food,index) => <article className="stateExperienceCard" key={food}><CardImage keyword={`${food} traditional dish ${state.name} India`} title={food} stateName={state.name} alt={food}/><div><span>LOCAL FLAVOUR 0{index+1}</span><h3>{food}</h3><p>A regional speciality associated with the food culture of {state.name}.</p></div></article>)}
              <article className="stateExperienceNote"><span className="stateExperienceNoteIcon"><BookOpen size={22}/></span><div className="stateSectionKicker">BEYOND THE PLATE</div><h3>Living traditions</h3><p>{state.tradition}</p><strong>{state.festival}</strong></article>
            </div>
          </section>}
          {isBihar && <><BiharDistrictExplorer/><BiharPeople/></>}
          {isUttarPradesh && <><UttarPradeshDistrictExplorer/><UttarPradeshPeople/></>}
          {isUttarakhand && <><UttarakhandDistrictExplorer/><UttarakhandPeople/></>}
          {selectedFeature && (
            <article ref={featureDetailRef} className={selectedFeature.items ? 'featureDetailPanel foodFeaturePanel' : 'featureDetailPanel'}>
              {selectedFeature.items ? (
                <div className="foodFeatureSections">
                  <div className="eyebrow dark">{selectedFeature.sectionLabel || `${state.name.toUpperCase()} · FEATURED CULTURE`}</div>
                  <h3>{selectedFeature.title}</h3>
                  <p className="featureDetailSummary">{selectedFeature.summary || 'Explore these distinct cultural features, each with its own history and importance.'}</p>
                  {selectedFeature.items.map((item, index) => (
                    <section className={activeFoodImage === item.title ? 'foodFeatureSection isActive' : 'foodFeatureSection'} key={item.title}>
                      <button
                        className={activeFoodImage === item.title ? 'foodPhotoButton isClicked' : 'foodPhotoButton'}
                        type="button"
                        onClick={() => setActiveFoodImage((current) => current === item.title ? null : item.title)}
                        aria-label={`Highlight ${item.title} photo`}
                      >
                        <CardImage className="featureDetailImage" keyword={item.image?.searchKeyword} title={item.title} stateName={state.name} alt={item.title} />
                      </button>
                      <div>
                        <span className="foodSectionNumber">0{index + 1}</span>
                        <h4>{item.title}</h4>
                        <p>{item.summary}</p>
                        <b>How it is made</b>
                        <p>{item.process}</p>
                        <b>What makes it special</b>
                        <p>{item.speciality}</p>
                      </div>
                    </section>
                  ))}
                  <button className="detailCloseButton" type="button" onClick={() => setSelectedFeature(null)}>Close details <X size={15} /></button>
                </div>
              ) : (
                <>
                  <div className={selectedFeature.images ? 'featureDetailGallery' : 'featureDetailGallery singleImage'}>
                    {(selectedFeature.images || [[selectedFeature.image, selectedFeature.title]]).map(([image, caption]) => (
                      <figure key={image}>
                        <CardImage className="featureDetailGalleryImage" keyword={caption} title={caption} stateName={state.name} alt={caption} />
                        <figcaption>{caption}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="featureDetailBody">
                    <div className="eyebrow dark">{state.name.toUpperCase()} · FEATURED CULTURE</div>
                    <h3>{selectedFeature.title}</h3>
                    <p className="featureDetailSummary">{selectedFeature.summary}</p>
                    <div className="featureDetailColumns">
                      <div><b>How it is made / celebrated</b><p>{selectedFeature.process}</p></div>
                      <div><b>What makes it special</b><p>{selectedFeature.speciality}</p></div>
                    </div>
                    <button className="detailCloseButton" type="button" onClick={() => setSelectedFeature(null)}>Close details <X size={15} /></button>
                  </div>
                </>
              )}
            </article>
          )}
          <div className="detailPageNote">
            <BookOpen size={22} />
            <div><strong>Keep exploring</strong><p>Culture changes across communities and districts. Use this profile as a starting point, then compare {state.name} with another state.</p></div>
          </div>
          <button className="primary detailExploreButton" type="button" onClick={() => navigate('/#compare')}>
            Compare states <ArrowRight size={16} />
          </button>
        </section>
      </main>
    </div>
  );
}

function BackButton({ onBack }) {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    let hideTimer;
    const showButton = () => {
      setIsVisible(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setIsVisible(false), 5000);
    };

    showButton();
    window.addEventListener('scroll', showButton, { passive: true });
    window.addEventListener('wheel', showButton, { passive: true });
    window.addEventListener('touchmove', showButton, { passive: true });
    window.addEventListener('pointermove', showButton, { passive: true });

    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener('scroll', showButton);
      window.removeEventListener('wheel', showButton);
      window.removeEventListener('touchmove', showButton);
      window.removeEventListener('pointermove', showButton);
    };
  }, []);

  const goBack = () => {
    if (onBack) onBack();
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <button className={`fixedBackButton${isVisible ? '' : ' isHidden'}`} type="button" onClick={goBack} aria-label="Go back" title="Go back">
      <ArrowRight className="backButtonArrow" size={17} />
      <span>Back</span>
    </button>
  );
}

function BackToTopButton() {
  return (
    <button className="backTopButton fixedBackTop" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top" title="Back to top">
      ↑
    </button>
  );
}

function DiversityMarquee({ placement }) {
  return (
    <div className={`heroMarquee ${placement}`} role="img" aria-label="Indian Diversity">
      <div className="heroMarqueeTrack" aria-hidden="true">
        {[0, 1].map((groupIndex) => (
          <div className="heroMarqueeGroup" key={groupIndex}>
            {Array.from({ length: 6 }, (_, itemIndex) => (
              <span className="heroMarqueeItem" key={itemIndex}>INDIAN DIVERSITY <span>·</span></span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const culturalGalleryItems = [
  { state: 'Rajasthan', alt: 'Hawa Mahal and heritage architecture in Rajasthan' },
  { state: 'Kerala', alt: 'Kerala landscape and backwater traditions' },
  { state: 'Punjab', alt: 'Golden Temple in Amritsar, Punjab' },
  { state: 'West Bengal', alt: 'Culture and landmarks of West Bengal' },
  { state: 'Tamil Nadu', alt: 'Temple architecture and traditions of Tamil Nadu' },
  { state: 'Jammu and Kashmir', label: 'Kashmir', alt: 'Mountain landscape of Jammu and Kashmir' },
  { state: 'Assam', alt: 'Landscape and cultural traditions of Assam' },
  { state: 'Gujarat', alt: 'Heritage and folk traditions of Gujarat' },
  { state: 'Maharashtra', alt: 'Cultural landmarks of Maharashtra' },
  { state: 'Odisha', alt: 'Temple heritage of Odisha' },
  { state: 'Himachal Pradesh', alt: 'Himalayan landscape in Himachal Pradesh' },
  { state: 'Goa', alt: 'Coastal landscape and heritage of Goa' }
];

function CulturalImageGallery() {
  const renderGalleryGroup = (isDuplicate = false) => (
    <div className="culturalGalleryGroup" aria-hidden={isDuplicate || undefined}>
      {culturalGalleryItems.map((item, index) => (
        <article className="culturalGalleryCard" key={item.state}>
          <img
            src={getStateImage(item.state, index)}
            alt={isDuplicate ? '' : item.alt}
            loading="lazy"
            decoding="async"
            draggable="false"
            onError={(event) => {
              const fallback = getStateImagePlaceholder(item.state);
              if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback;
            }}
          />
          <span className="culturalGalleryLabel">{item.label || item.state}</span>
        </article>
      ))}
    </div>
  );

  return (
    <section className="culturalGallerySection" aria-labelledby="cultural-gallery-title">
      <div className="culturalGalleryHeading">
        <span className="culturalGalleryOrnament" aria-hidden="true">✣</span>
        <h2 id="cultural-gallery-title">Explore India's Diversity</h2>
        <p>A glimpse into the cultures, traditions and landscapes that make India unique.</p>
      </div>
      <div className="culturalGalleryViewport" role="group" aria-label="Cultural images from across India" tabIndex="0">
        <div className="culturalGalleryTrack">
          {renderGalleryGroup()}
          {renderGalleryGroup(true)}
        </div>
      </div>
    </section>
  );
}

const aiInsightQuestions = [
  'Famous festivals in Rajasthan',
  'Traditional food of Kerala',
  'Languages spoken in India',
  'Best time to visit Kashmir',
  'Classical dance forms of India',
  'UNESCO sites in India'
];

function AIInsightsSection({ onAsk }) {
  const [question, setQuestion] = useState('');
  const submitQuestion = (event) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt) return;
    onAsk(prompt);
    setQuestion('');
  };

  return (
    <section className="aiInsightsSection" aria-labelledby="ai-insights-title">
      <div className="aiInsightsIntro">
        <span className="aiInsightsEyebrow">AI / INSIGHTS</span>
        <h2 id="ai-insights-title">Ask Bharat AI</h2>
        <p>Your guide to India's culture, traditions, festivals and history.</p>
      </div>
      <div className="aiInsightsAsk">
        <div className="aiInsightsBot" aria-hidden="true"><span className="aiInsightsBotGlow" /><Bot size={58} strokeWidth={1.35} /></div>
        <div className="aiInsightsComposerWrap">
          <span className="aiInsightsLabel">A little more curious?</span>
          <form className="aiInsightsComposer" onSubmit={submitQuestion}>
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              aria-label="Ask Bharat AI a question"
              placeholder="Ask anything about India..."
              maxLength={2000}
            />
            <button type="submit" disabled={!question.trim()} aria-label="Send question to Bharat AI"><Send size={17} /></button>
          </form>
          <small>Answers from your Bharat AI cultural guide</small>
        </div>
      </div>
      <div className="aiInsightsPopular">
        <h3>Popular Questions</h3>
        <div className="aiInsightsChips">
          {aiInsightQuestions.map((prompt) => (
            <button key={prompt} type="button" onClick={() => onAsk(prompt)}>{prompt}</button>
          ))}
        </div>
      </div>
    </section>
  );
}

function RefreshHomeRedirect() {
  const navigate = useNavigate();
  const [shouldRedirect] = useState(() => {
    const navigation = window.performance?.getEntriesByType?.('navigation')?.[0];
    return shouldRedirectHomeOnReload(navigation?.type, window.location.pathname);
  });

  useEffect(() => {
    if (shouldRedirect) navigate('/', { replace: true });
  }, [navigate, shouldRedirect]);

  return shouldRedirect ? null : null;
}

function App() {
  const location = useLocation();
  const [navScrolled, setNavScrolled] = useState(() => window.scrollY > 0);
  const [, setCmsRevision] = useState(0);
  useEffect(() => {
    let active = true;
    syncManagedStates().then((updated) => { if (active && updated) setCmsRevision((value) => value + 1); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const [navSearch, setNavSearch] = useState('');
  const desktopGradient = useTypingGradient();
  const mobileGradient = useTypingGradient();
  const { pause: pauseDesktopGradient } = desktopGradient;
  const { pause: pauseMobileGradient } = mobileGradient;
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopSearchHovered, setDesktopSearchHovered] = useState(false);
  const [desktopSearchActive, setDesktopSearchActive] = useState(false);
  const desktopSearchOpen = desktopSearchHovered || desktopSearchActive;
  const [desktopPlaceholder, setDesktopPlaceholder] = useState('');
  const [showAllIntroCards, setShowAllIntroCards] = useState(false);
  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const desktopSearchButtonRef = useRef(null);
  const desktopSearchHoverTimer = useRef(null);
  const desktopSearchFocusFrame = useRef(null);
  const mobileSearchButtonRef = useRef(null);
  const cultureMenuButtonRef = useRef(null);
  const cultureMenuRef = useRef(null);
  // Hover is a preview: never steal focus from a different control. Clicking
  // or focusing the search fields engages search until the user leaves focus.
  const enterDesktopSearch = (event) => {
    if (event.pointerType !== 'mouse' || !window.matchMedia?.('(min-width: 800px) and (any-hover: hover) and (any-pointer: fine)').matches) return;
    window.clearTimeout(desktopSearchHoverTimer.current);
    setDesktopSearchHovered(true);
  };
  const leaveDesktopSearch = (event) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(desktopSearchHoverTimer.current);
    // A brief grace period lets the pointer cross into the dropdown/results.
    desktopSearchHoverTimer.current = window.setTimeout(() => setDesktopSearchHovered(false), 110);
  };
  const engageDesktopSearch = () => {
    desktopGradient.activity();
    setDesktopSearchActive(true);
    cancelAnimationFrame(desktopSearchFocusFrame.current);
    desktopSearchFocusFrame.current = requestAnimationFrame(() => desktopSearchRef.current?.focus());
  };
  const closeDesktopSearch = () => {
    pauseDesktopGradient();
    window.clearTimeout(desktopSearchHoverTimer.current);
    cancelAnimationFrame(desktopSearchFocusFrame.current);
    setDesktopSearchHovered(false);
    setDesktopSearchActive(false);
    setNavSearch('');
    desktopSearchButtonRef.current?.focus();
  };
  useEffect(() => {
    const desktop = window.matchMedia?.('(min-width: 800px)');
    const reset = () => {
      pauseDesktopGradient();
      pauseMobileGradient();
      if (!desktop?.matches) {
        window.clearTimeout(desktopSearchHoverTimer.current);
        cancelAnimationFrame(desktopSearchFocusFrame.current);
        setDesktopSearchHovered(false);
        setDesktopSearchActive(false);
      }
    };
    desktop?.addEventListener?.('change', reset);
    return () => {
      desktop?.removeEventListener?.('change', reset);
      window.clearTimeout(desktopSearchHoverTimer.current);
      cancelAnimationFrame(desktopSearchFocusFrame.current);
    };
  }, [pauseDesktopGradient, pauseMobileGradient]);
  useEffect(() => {
    if (!mobileSearchOpen) {
      pauseMobileGradient();
      return undefined;
    }
    const frame = requestAnimationFrame(() => mobileSearchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [mobileSearchOpen, pauseMobileGradient]);
  useEffect(() => {
    if (!desktopSearchOpen) {
      pauseDesktopGradient();
      setDesktopPlaceholder('');
      return undefined;
    }
    const text = 'Search anything...';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDesktopPlaceholder(text);
      return undefined;
    }
    let index = 0;
    setDesktopPlaceholder('');
    const timer = window.setInterval(() => {
      index += 1;
      setDesktopPlaceholder(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, 55);
    return () => window.clearInterval(timer);
  }, [desktopSearchOpen, pauseDesktopGradient]);
  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { window.alert('Voice search is not supported in this browser.'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => setNavSearch(event.results?.[0]?.[0]?.transcript || '');
    recognition.start();
  };
  const [stateSearch, setStateSearch] = useState('');
  const [region, setRegion] = useState('All');
  const [selected, setSelected] = useState(null);
  const [activeView, setActiveView] = useState(location.state?.activeView || 'home');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [factIndex, setFactIndex] = useState(0);
  const [compareA, setCompareA] = useState('Punjab');
  const [compareB, setCompareB] = useState('Kerala');
  const [mapFocus, setMapFocus] = useState('Punjab');
  const [hoveredMapLabel, setHoveredMapLabel] = useState(null);
  const [theme, setTheme] = useCultureTheme();
  const [mapExploreNames, setMapExploreNames] = useState(null);
  const mapExploreTrigger = useRef(null);
  const [cricketOpen, setCricketOpen] = useState(false);
  const [selectedCricketer, setSelectedCricketer] = useState(null);
  const [selectedKnowledgeItem, setSelectedKnowledgeItem] = useState(null);
  const [selectedDetailItem, setSelectedDetailItem] = useState(null);
  const [showAllStates, setShowAllStates] = useState(false);
  const [politicalSearch, setPoliticalSearch] = useState('');
  const [politicalRegion, setPoliticalRegion] = useState('All');
  const [selectedPoliticalState, setSelectedPoliticalState] = useState(null);
  const [showAllPoliticalStates, setShowAllPoliticalStates] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactStatus, setContactStatus] = useState('');
  const [cultureMenuOpen, setCultureMenuOpen] = useState(false);
  const [bubbleEffect, setBubbleEffect] = useState({ target: null, run: 0 });
  const bubbleNavTimer = useRef(null);
  const sectionHistoryRef = useRef([]);
  const activeSectionRef = useRef(location.state?.target || 'home');
  const navigate = useNavigate();
  const [showPremiumPromo, setShowPremiumPromo] = useState(false);
  const [showThemeSuggestion, setShowThemeSuggestion] = useState(false);
  const themeSuggestionTimer = useRef(null);
  const suggestionShown = useRef(false);
  const closeThemeSuggestion = () => {
    window.clearTimeout(themeSuggestionTimer.current);
    setShowThemeSuggestion(false);
  };
  // Cancel delayed suggestions on route change or unmount, and dismiss when
  // the visitor already switches mode via the normal toggle.
  useEffect(() => {
    closeThemeSuggestion();
    return () => window.clearTimeout(themeSuggestionTimer.current);
  }, [location.pathname, activeView, theme]);

  useEffect(() => {
    if (location.pathname !== '/') {
      setShowPremiumPromo(false);
      return undefined;
    }
    // Show the Premium invitation automatically on every fresh website load,
    // just after the 3.2s branded splash screen. Do not require a click and
    // do not suppress it because it was dismissed in an earlier visit.
    const timer = window.setTimeout(() => setShowPremiumPromo(true), 3400);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const dismissPremiumPromo = (suggestTheme = true) => {
    try {
      sessionStorage.setItem('indian-diversity-premium-promo-dismissed', '1');
    } catch {
      // Dismissal still applies for the current render.
    }
    setShowPremiumPromo(false);
    if (suggestTheme !== false && !suggestionShown.current && activeView === 'home' && location.pathname === '/') {
      suggestionShown.current = true;
      window.clearTimeout(themeSuggestionTimer.current);
      themeSuggestionTimer.current = window.setTimeout(() => setShowThemeSuggestion(true), 450);
    }
  };

  useEffect(() => {
    const updateNavbar = () => setNavScrolled(window.scrollY > 0);
    window.addEventListener('scroll', updateNavbar, { passive: true });
    updateNavbar();
    return () => window.removeEventListener('scroll', updateNavbar);
  }, []);

  useEffect(() => {
    const view = location.state?.activeView;
    const target = location.state?.target;
    if (view) setActiveView(view);
    if (target) {
      activeSectionRef.current = target;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (typeof location.state?.scrollY === 'number') window.scrollTo({ top: location.state.scrollY, behavior: 'smooth' });
        else document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
      }));
    }
  }, [location.state]);

  useEffect(() => () => window.clearTimeout(bubbleNavTimer.current), []);

  useEffect(() => {
    if (!cultureMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previousFocus = cultureMenuButtonRef.current || document.activeElement;
    const frame = requestAnimationFrame(() => cultureMenuRef.current?.querySelector('button')?.focus());
    const handleDrawerKeys = (event) => {
      if (event.key === 'Escape') setCultureMenuOpen(false);
      if (event.key !== 'Tab') return;
      const buttons = [...(cultureMenuRef.current?.querySelectorAll('button:not([disabled])') || [])];
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || !cultureMenuRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !cultureMenuRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleDrawerKeys);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleDrawerKeys);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [cultureMenuOpen]);

  const regions = ['All', 'North India', 'South India', 'East India', 'West India', 'Central India', 'North-East India', 'Himalayan India'];

  const filteredStates = useMemo(() => {
    return states.filter((state) => {
      const matchRegion = region === 'All' || state.region === region;
      const text = Object.values(state).join(' ').toLowerCase();
      const matchSearch = text.includes(stateSearch.toLowerCase());
      return matchRegion && matchSearch;
    });
  }, [stateSearch, region]);

  const activeMapState = states.find((state) => state.name === mapFocus) || states[0];
  const activePoliticalState = politicalData.states.find((state) => state.name === activeMapState.name) || politicalData.states[0];
  const leftState = states.find((state) => state.name === compareA) || states[0];
  const rightState = states.find((state) => state.name === compareB) || states[1];
  const visibleStates = showAllStates || stateSearch || region !== 'All' ? filteredStates : filteredStates.slice(0, 4);
  const politicalStates = politicalData.states.filter((state) => {
    const searchText = Object.values(state).join(' ').toLowerCase();
    return (politicalRegion === 'All' || state.region === politicalRegion) && searchText.includes(politicalSearch.toLowerCase());
  });
  const visiblePoliticalStates = showAllPoliticalStates || politicalSearch || politicalRegion !== 'All' ? politicalStates : politicalStates.slice(0, 4);

  const globalSearchItems = useMemo(() => getGlobalSearchItems(), []);

  const getDetailCardData = (item, kind) => {
    const title = item.name || item.title || item.location || 'Cultural tradition';
    const focusMap = {
      language: `Language heritage • ${item.script || 'regional script'}`,
      dress: `Regional identity • ${item.state || 'traditional dress'}`,
      cuisine: `Food culture • ${item.region || 'regional cuisine'}`,
      festival: `Celebration • ${item.region || 'community festival'}`,
      music: `Performance tradition • ${item.type || 'music & dance'}`,
      art: `Craft tradition • ${item.state || 'art form'}`,
      heritage: `Heritage site • ${item.location || 'historic landmark'}`,
      modern: `Contemporary life • ${item.title || 'modern culture'}`
    };

    const detailsMap = {
      language: item.note || 'This language carries identity, memory and community history through everyday speech, literature and ritual life.',
      dress: item.summary || 'This form of dress reflects local climate, craft traditions and cultural identity across generations.',
      cuisine: item.description || item.background || 'This food tradition helps preserve agricultural knowledge, ritual memory and social connection.',
      festival: item.significance || item.celebration || 'This festival marks a seasonal, devotional or communal rhythm that binds communities together.',
      music: item.note || 'This performance tradition keeps stories, values and social memory alive through rhythm, movement and collective participation.',
      art: item.background || item.note || 'This craft tradition links community memory, symbolism and making practices across generations.',
      heritage: item.significance || 'This heritage site reflects the architecture, faith and historical memory of a region and its people.',
      modern: item.description || 'This modern cultural practice shows how traditions continue to evolve while staying rooted in identity and community.'
    };

    const keyPoints = {
      language: [
        `Script: ${item.script || 'regional script'}`,
        `Cultural context: ${item.note || 'Important in everyday life and cultural identity.'}`,
        'Language preserves memory, stories, social relationships and regional identity.'
      ],
      dress: [
        `Region: ${item.state || 'regional tradition'}`,
        `Meaning: ${item.summary || 'Clothing reflects heritage and local aesthetics.'}`,
        'Traditional dress remains a living expression of craft, climate and community memory.'
      ],
      cuisine: [
        `Region: ${item.region || 'regional cuisine'}`,
        `Flavor profile: ${item.description || 'Distinctive dish with local identity.'}`,
        `Heritage: ${item.background || 'A food tradition shaped by culture, ingredients and rituals.'}`
      ],
      festival: [
        `Region: ${item.region || 'community celebration'}`,
        `Season: ${item.season || 'seasonal timing'}`,
        `Celebration: ${item.celebration || item.significance || 'Shared ritual and community gathering.'}`
      ],
      music: [
        `Form: ${item.type || 'traditional performance'}`,
        `Identity: ${item.note || 'A musical tradition rooted in culture, movement and memory.'}`,
        'Music and dance continue to preserve stories, values and social belonging.'
      ],
      art: [
        `Region: ${item.state || 'traditional craft region'}`,
        `Practice: ${item.background || 'Handmade visual tradition rooted in local culture.'}`,
        `Legacy: ${item.note || 'Craft continues to shape identity, rituals and everyday life.'}`
      ],
      heritage: [
        `Location: ${item.location || 'historic site'}`,
        `Style: ${item.style || 'architectural tradition'}`,
        `Why it matters: ${item.significance || 'A landmark reflecting faith, craft and historical continuity.'}`
      ],
      modern: [
        `Theme: ${item.title || 'modern transformation'}`,
        `Context: ${item.description || 'Contemporary culture shaped by media, migration and exchange.'}`,
        'Modern practices show how traditions adapt while retaining their emotional and social meaning.'
      ]
    };

    return {
      title,
      details: detailsMap[kind] || 'This tradition reflects the wider cultural identity and social memory of the region.',
      focus: focusMap[kind] || 'Cultural heritage',
      keyPoints: keyPoints[kind] || ['This practice remains important to community identity and continuity.']
    };
  };

  const globalResults = useMemo(() => {
    const query = navSearch.trim().toLowerCase();
    if (!query) return [];
    return globalSearchItems
      .filter((item) => item.searchText.toLowerCase().includes(query))
      .slice(0, 8);
  }, [globalSearchItems, navSearch]);

  const compareFields = [
    { key: 'region', label: 'Region' },
    { key: 'languages', label: 'Language' },
    { key: 'food', label: 'Dish / Food' },
    { key: 'dress', label: 'Traditional Dress' },
    { key: 'festival', label: 'Festival' },
    { key: 'dance', label: 'Dance' },
    { key: 'art', label: 'Art / Craft' },
    { key: 'heritage', label: 'Heritage' },
    { key: 'tradition', label: 'Cultural Tradition' }
  ];

  const openState = (state) => {
    setMapFocus(state.name);
    navigate(`/state/${encodeURIComponent(state.name)}`, {
      state: { returnTo: { activeView, target: activeSectionRef.current, scrollY: window.scrollY } }
    });
  };

  const askMapExplore = (names, trigger) => {
    mapExploreTrigger.current = trigger;
    setHoveredMapLabel(null);
    setMapExploreNames(names);
  };
  const dismissMapExplore = () => {
    setMapExploreNames(null);
    requestAnimationFrame(() => mapExploreTrigger.current?.focus?.({ preventScroll: true }));
  };
  const confirmMapExplore = (name) => {
    setMapExploreNames(null);
    const state = states.find((item) => item.name === name);
    if (state) openState(state);
    else navigate(`/travel-guide?destination=${encodeURIComponent(name + ', India')}`);
  };

  const showMapHoverPopup = (event, stateName, useElementCenter = false) => {
    const panel = event.currentTarget.closest('.indiaMapPanel');
    if (!panel) return;
    const panelBounds = panel.getBoundingClientRect();
    const targetBounds = event.currentTarget.getBoundingClientRect();
    const clientX = useElementCenter ? targetBounds.left + targetBounds.width / 2 : event.clientX;
    const clientY = useElementCenter ? targetBounds.top + targetBounds.height / 2 : event.clientY;
    const popupWidth = Math.min(190, panelBounds.width - 24);
    const popupHeight = 44;
    const left = Math.max(12, Math.min(clientX - panelBounds.left + 14, panelBounds.width - popupWidth - 12));
    const top = Math.max(12, Math.min(clientY - panelBounds.top - popupHeight / 2, panelBounds.height - popupHeight - 12));
    setHoveredMapLabel({ name: stateName, left, top });
  };

  const navScroll = (id, { remember = true, restoreScrollY } = {}) => {
    if (['museum', 'timeline', 'account', 'membership'].includes(id)) {
      setCultureMenuOpen(false);
      setMobileMenu(false);
      navigate(`/${id}`);
      return;
    }
    if (bubbleNavTimer.current !== null) {
      window.clearTimeout(bubbleNavTimer.current);
      bubbleNavTimer.current = null;
      setBubbleEffect((current) => ({ ...current, target: null }));
    }
    if (activeSectionRef.current !== id) {
      if (remember) {
        sectionHistoryRef.current.push({ id: activeSectionRef.current, scrollY: window.scrollY });
        if (sectionHistoryRef.current.length > 30) sectionHistoryRef.current.shift();
      }
      activeSectionRef.current = id;
    }
    setActiveView(viewForTarget[id] || id);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (typeof restoreScrollY === 'number') window.scrollTo({ top: restoreScrollY, behavior: 'smooth' });
      else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }));
    setMobileMenu(false);
    setCultureMenuOpen(false);
  };

  const goBackToPreviousSection = () => {
    const previous = sectionHistoryRef.current.pop();
    navScroll(previous?.id || 'home', { remember: false, restoreScrollY: previous?.scrollY ?? 0 });
  };

  const handleIntroExplore = (event, target) => {
    event.stopPropagation();
    window.clearTimeout(bubbleNavTimer.current);
    setBubbleEffect((current) => ({ target, run: current.run + 1 }));
    bubbleNavTimer.current = window.setTimeout(() => {
      bubbleNavTimer.current = null;
      setBubbleEffect((current) => ({ ...current, target: null }));
      navScroll(target);
    }, 700);
  };

  const openTravelGuide = () => {
    setMobileMenu(false);
    setCultureMenuOpen(false);
    navigate('/travel-guide');
  };

  const openSearchPage = () => {
    const query = navSearch.trim();
    if (!query) return;
    pauseDesktopGradient();
    pauseMobileGradient();
    setNavSearch('');
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className={`${theme === 'dark' ? 'app theme-dark' : 'app theme-light'} ${activeView !== 'home' ? 'hasBackButton' : 'cultureHome'}`}>
      {showPremiumPromo && (
        <div className="premiumPromoBackdrop" role="presentation" onClick={dismissPremiumPromo}>
          <section className="premiumPromoDialog" role="dialog" aria-modal="true" aria-labelledby="premiumPromoTitle" onClick={(event) => event.stopPropagation()}>
            <button className="premiumPromoClose" type="button" onClick={dismissPremiumPromo} aria-label="Close premium offer"><X size={19} /></button>
            <div className="premiumPromoGlow" aria-hidden="true" />
            <div className="premiumPromoCrown"><Crown size={27} strokeWidth={1.8} /></div>
            <span className="premiumPromoEyebrow"><Sparkles size={13} /> UNLOCK THE EXTRAORDINARY</span>
            <h2 id="premiumPromoTitle">Experience India <em>Beyond the Ordinary.</em></h2>
            <p>Go deeper with exclusive cultural journeys, premium experiences and your own member space.</p>
            <div className="premiumPromoPerks">
              <span><ShieldCheck size={15} /> Exclusive experiences</span>
              <span><Trophy size={15} /> Premium member benefits</span>
              <span><Sparkles size={15} /> More ways to explore</span>
            </div>
            <button className="premiumPromoCTA" type="button" onClick={() => { dismissPremiumPromo(false); navigate('/membership'); }}>
              Explore Premium <ArrowRight size={17} />
            </button>
            <button className="premiumPromoLater" type="button" onClick={dismissPremiumPromo}>Maybe later</button>
            <small>Already a member? Sign in from the Premium page.</small>
          </section>
        </div>
      )}
      {showThemeSuggestion && !showPremiumPromo && !cultureMenuOpen && !desktopSearchOpen && !mobileSearchOpen && activeView === 'home' && (
        <ThemeSuggestion theme={theme} onClose={closeThemeSuggestion}
          onSwitch={() => { closeThemeSuggestion(); setTheme(current => current === 'dark' ? 'light' : 'dark'); }} />
      )}
      <header className={`cultureNavbar${navScrolled ? ' isScrolled' : ''}${desktopSearchOpen ? ' isSearchOpen' : ''}`}>
        <button className="cultureNavbarBrand" type="button" onClick={() => navScroll('home')} aria-label="Indian Diversity home">
          <span className="cultureNavbarMark" aria-hidden="true">✦</span>
          <span className="cultureNavbarBrandName">INDIAN DIVERSITY</span>
        </button>

        <nav className={`cultureNavbarLinks${mobileMenu ? ' isOpen' : ''}`} aria-label="Main navigation">
          {[['home', 'Home'], ['states', 'Explore States'], ['about', 'About']].map(([id, label]) => (
            <button key={id} className="cultureNavbarLink" type="button" aria-current={activeView === id ? 'page' : undefined} onClick={() => navScroll(id)}>
              {label}
            </button>
          ))}
          <button className="cultureNavbarLink" type="button" onClick={openTravelGuide}>
            Travel Guide
          </button>
        </nav>

        <div className="cultureNavbarActions">
          <div
            className={`cultureNavbarSearchSlot${desktopSearchOpen ? ' isExpanded' : ''}`}
            onPointerEnter={enterDesktopSearch}
            onPointerLeave={leaveDesktopSearch}
            onFocusCapture={(event) => { if (event.target !== desktopSearchButtonRef.current) setDesktopSearchActive(true); }}
            onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDesktopSearchActive(false); }}
            onKeyDown={(event) => { if (event.key === 'Escape' && desktopSearchOpen) { event.preventDefault(); closeDesktopSearch(); } }}
          >
            <div ref={desktopGradient.ref} className={`cultureNavbarSearch premiumSearch ${desktopSearchOpen ? 'isExpanded' : 'isCollapsed'}${desktopSearchOpen && navSearch.trim() ? ' hasResults' : ''}`}>
              <span className="premiumSearchAura" aria-hidden="true" />
              <div id="culture-desktop-search" className="cultureNavbarSearchFields">
                <input
                  ref={desktopSearchRef}
                  value={navSearch}
                  onChange={(e) => { setNavSearch(e.target.value); desktopGradient.activity(); }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') openSearchPage();
                  }}
                  placeholder={desktopPlaceholder}
                  onFocus={desktopGradient.activity} onClick={desktopGradient.activity} onBlur={pauseDesktopGradient}
                  aria-label="Search Indian culture"
                />
                <button className="cultureNavbarSearchTool" type="button" onClick={startVoiceSearch} aria-label="Search by voice" title="Voice search"><Mic size={18} strokeWidth={1.8}/></button>
                <button
                  className="cultureNavbarSearchTool"
                  type="button"
                  onClick={closeDesktopSearch}
                  aria-label="Close search"
                  title="Close search"
                >
                  <X size={18} strokeWidth={1.8} />
                </button>
                <button className="premiumSearchSubmit premiumSearchCompactSubmit" type="button" onClick={openSearchPage} aria-label="Submit search" title="Search">
                  <ArrowRight size={19} strokeWidth={2.6} />
                </button>
              </div>
              <button
                ref={desktopSearchButtonRef}
                className="cultureNavbarIcon cultureNavbarSearchButton"
                type="button"
                onClick={() => desktopSearchActive && navSearch.trim() ? openSearchPage() : engageDesktopSearch()}
                aria-label={desktopSearchActive && navSearch.trim() ? 'Search' : 'Open search'}
                aria-expanded={desktopSearchOpen}
                aria-controls="culture-desktop-search"
                title={desktopSearchActive && navSearch.trim() ? 'Search' : 'Open search'}
              >
                <Search className="premiumSearchTriggerIcon" size={19} strokeWidth={1.8} />
                <ArrowRight className="premiumSearchSubmitIcon" size={19} strokeWidth={2.6} />
              </button>
              {desktopSearchOpen && navSearch.trim() && (
                <div className="cultureNavbarSearchResults">
                  {globalResults.length > 0 ? globalResults.map((result) => (
                    <button key={`${result.type}-${result.title}`} type="button" onClick={openSearchPage}>
                      <span className="cultureNavbarResultType">{result.type}</span>
                      <strong>{result.title}</strong>
                      <small>{result.detail}</small>
                    </button>
                  )) : <div className="cultureNavbarSearchEmpty">No matching culture found</div>}
                  {globalResults.length > 0 && <button className="cultureNavbarSearchAll" type="button" onClick={openSearchPage}>View all results <ArrowRight size={15} /></button>}
                </div>
              )}
            </div>
          </div>
          <button ref={mobileSearchButtonRef} className="cultureNavbarIcon cultureNavbarMobileSearch" type="button" onClick={() => setMobileSearchOpen((open) => !open)} aria-label={mobileSearchOpen ? 'Close search' : 'Open search'} aria-expanded={mobileSearchOpen} aria-controls="culture-mobile-search" title="Search culture"><Search size={19} strokeWidth={1.8}/></button>
          <button
            className="cultureNavbarPremium"
            type="button"
            onClick={() => {
              setMobileMenu(false);
              setCultureMenuOpen(false);
              setShowPremiumPromo(false);
              window.location.assign('/membership');
            }}
            aria-label="Open premium membership"
            title="Premium membership"
          >
            <Crown size={21} strokeWidth={1.8} aria-hidden="true" />
            <span className="cultureNavbarPremiumLabel" aria-hidden="true">Premium</span>
          </button>
          <button
            className="cultureNavbarIcon cultureNavbarTheme"
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={theme === 'dark'}
          >
            <span className="cultureNavbarThemeThumb" aria-hidden="true"/>
            <span className="cultureNavbarThemeOption cultureNavbarThemeSun" aria-hidden="true"><Sun size={17} strokeWidth={2}/></span>
            <span className="cultureNavbarThemeOption cultureNavbarThemeMoon" aria-hidden="true"><Moon size={16} strokeWidth={2}/></span>
          </button>
          <button ref={cultureMenuButtonRef} className="cultureNavbarIcon cultureNavbarMenu" type="button" onClick={() => setCultureMenuOpen((open) => !open)} aria-label={cultureMenuOpen ? "Close all sections" : "Open all sections"} aria-expanded={cultureMenuOpen} aria-controls="culture-drawer">
            <Menu size={21} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <div id="culture-mobile-search" className={`cultureNavbarMobilePanel ${mobileSearchOpen ? 'isOpen' : 'isClosed'}`} aria-hidden={!mobileSearchOpen}>
        <form ref={mobileGradient.ref} className="cultureNavbarMobileForm premiumSearch" onSubmit={(event) => { event.preventDefault(); openSearchPage(); setMobileSearchOpen(false); }}>
          <span className="premiumSearchAura" aria-hidden="true" />
          <input ref={mobileSearchRef} value={navSearch} onChange={(event) => { setNavSearch(event.target.value); mobileGradient.activity(); }} placeholder="Search anything..." onFocus={mobileGradient.activity} onClick={mobileGradient.activity} onBlur={pauseMobileGradient} onKeyDown={(event) => { if (event.key === 'Escape') { setMobileSearchOpen(false); setNavSearch(''); mobileSearchButtonRef.current?.focus(); } }} aria-label="Search Indian culture"/>
          <button className="cultureNavbarSearchTool" type="button" onClick={startVoiceSearch} aria-label="Search by voice"><Mic size={19} strokeWidth={1.8}/></button>
          <button className="cultureNavbarSearchTool" type="button" onClick={() => { setMobileSearchOpen(false); setNavSearch(''); mobileSearchButtonRef.current?.focus(); }} aria-label="Close search"><X size={18} strokeWidth={1.8}/></button>
          <button className="premiumSearchSubmit" type="submit" aria-label="Submit search" title="Search"><ArrowRight size={19} strokeWidth={2.6}/></button>
        </form>
        {navSearch.trim() && <div className="cultureNavbarSearchResults">{globalResults.length ? globalResults.map((result) => <button key={`${result.type}-${result.title}`} type="button" onClick={() => { openSearchPage(); setMobileSearchOpen(false); }}><span className="cultureNavbarResultType">{result.type}</span><strong>{result.title}</strong><small>{result.detail}</small></button>) : <div className="cultureNavbarSearchEmpty">No matching culture found</div>}{globalResults.length > 0 && <button className="cultureNavbarSearchAll" type="button" onClick={() => { openSearchPage(); setMobileSearchOpen(false); }}>View all results <ArrowRight size={15}/></button>}</div>}
      </div>

      {cultureMenuOpen && (
        <div className="cultureNavbarDrawerLayer" onClick={() => setCultureMenuOpen(false)}>
          <aside id="culture-drawer" ref={cultureMenuRef} className="cultureNavbarDrawer" role="dialog" aria-modal="true" aria-labelledby="culture-drawer-title" onClick={(event) => event.stopPropagation()}>
            <div className="cultureNavbarDrawerHeader">
              <h2 id="culture-drawer-title">Culture menu</h2>
              <button className="cultureNavbarIcon" type="button" onClick={() => setCultureMenuOpen(false)} aria-label="Close culture navigation"><X size={20} strokeWidth={1.8} /></button>
            </div>
            <nav className="cultureNavbarDrawerLinks" aria-label="Explore culture sections">
              {[...quickNavItems.slice(0, 7), ['Travel Guide', 'travel-guide'], ...quickNavItems.slice(7)].map(([label, target]) => (
                <button key={target} type="button" aria-current={target === 'newly-added' && activeView === target ? 'page' : undefined} onClick={() => target === 'travel-guide' ? openTravelGuide() : navScroll(target)}>
                  <strong>{label}</strong>
                  <ArrowRight size={17} strokeWidth={1.8} />
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <main>
        {activeView === 'newly-added' && <NewlyAddedSection initialExplorer={location.state?.explorer} />}
        {activeView === 'home' && (
          <>
            <section
              id="home"
              className="hero"
              role="img"
              aria-label="India, in many voices. One country, many cultural worlds, shown through a map, heritage sites, dance, landscapes, and statistics about India's states, languages, and festivals."
            >
              <div className="cultureHeroDust" aria-hidden="true" />
              <div className="heroCtaCluster">
                <button className="primary heroExploreButton" type="button" onClick={() => navScroll('states')}>
                  Explore States <ArrowRight className="heroExploreArrow" />
                </button>
                <span className="heroCtaPointer" aria-hidden="true"><ArrowRight size={28} /></span>
              </div>
            </section>
            <DiversityMarquee placement="heroBottomMarquee" />

            <section className="intro voicesHero" aria-labelledby="voices-title">
              <div className="voicesHeroContent">
                <div className="eyebrow voicesEyebrow">INDIA, IN MANY VOICES</div>
                <h2 id="voices-title">One country, many <span>cultural worlds.</span></h2>
                <p>
                  India's cultural landscape is shaped by many languages, communities, landscapes, histories and artistic traditions.
                  Explore the traditions, stories and identities that make India extraordinarily diverse.
                </p>
                <div className="voicesHeroActions">
                  <button className="voicesButton voicesButtonPrimary" type="button" onClick={() => navScroll('states')}>
                    Explore Cultures <ArrowRight size={17} aria-hidden="true" />
                  </button>
                  <button className="voicesButton voicesButtonSecondary" type="button" onClick={() => window.dispatchEvent(new Event('bharat-ai:open'))}>
                    Ask Bharat AI <span aria-hidden="true">✦</span>
                  </button>
                </div>
              </div>

              <div className="voicesHeroVisual">
                <div className="voicesVisualHalo" aria-hidden="true" />
                <div className="voicesVisualMandala" aria-hidden="true" />
                <HeritageRegionMap onExplore={askMapExplore} />
                <span className="voicesMotif voicesMotifTemple" aria-hidden="true"><Landmark size={25} /></span>
                <span className="voicesMotif voicesMotifDance" aria-hidden="true"><Music size={23} /></span>
                <span className="voicesMotif voicesMotifTextile" aria-hidden="true"><Palette size={22} /></span>
                <span className="voicesVisualCaption">Hover or tap a region to explore</span>
              </div>

              <div className="voicesStats" aria-label="India at a glance">
                <div className="voicesStat"><Landmark aria-hidden="true" /><span><strong>28</strong><small>States</small></span></div>
                <div className="voicesStat"><Building2 aria-hidden="true" /><span><strong>8</strong><small>Union Territories</small></span></div>
                <div className="voicesStat"><Languages aria-hidden="true" /><span><strong>700+</strong><small>Languages &amp; Dialects</small></span></div>
                <div className="voicesStat"><CalendarDays aria-hidden="true" /><span><strong>2000+</strong><small>Major Festivals</small></span></div>
              </div>
            </section>

            <CulturalImageGallery />

            <section id="map" className="section mapSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">INTERACTIVE INDIA MAP</div>
                  <h2>Hover and click each state</h2>
                  <p>Move the cursor over a state to highlight it. Click a region and confirm to explore its cultural details.</p>
                </div>
              </div>

              <div className="mapLayout">
                <div className="indiaMapPanel">
                  <svg className="indiaMapSvg" viewBox={indiaMap.viewBox} role="group" aria-label="Interactive map of India">
                    <title>Click a state boundary to open its cultural profile</title>
                    {indiaMap.locations.map((location, index) => {
                      const stateInfo = states.find((state) => state.name === location.name);
                      if (!stateInfo) return null;
                      const isActive = mapFocus === stateInfo.name;
                      return (
                        <path
                          key={location.id}
                          d={location.path}
                          className={isActive ? 'stateBoundary active' : 'stateBoundary'}
                          style={{ '--state-color': mapColors[index % mapColors.length] }}
                          onMouseEnter={(event) => {
                            setMapFocus(stateInfo.name);
                            showMapHoverPopup(event, stateInfo.name);
                          }}
                          onMouseMove={(event) => showMapHoverPopup(event, stateInfo.name)}
                          onMouseLeave={() => setHoveredMapLabel(null)}
                          onFocus={(event) => {
                            setMapFocus(stateInfo.name);
                            showMapHoverPopup(event, stateInfo.name, true);
                          }}
                          onBlur={() => setHoveredMapLabel(null)}
                          onClick={(event) => askMapExplore(mapRegionChoices(location), event.currentTarget)}
                          aria-label={`Open ${stateInfo.name} details`}
                          role="button"
                          tabIndex="0"
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); askMapExplore(mapRegionChoices(location), event.currentTarget); }
                          }}
                        />
                      );
                    })}
                  </svg>
                  {hoveredMapLabel && <div className="mapHoverPopup" style={{ left: hoveredMapLabel.left, top: hoveredMapLabel.top }} role="status">{hoveredMapLabel.name}</div>}
                </div>

                <aside className="mapDetail">
                  <div className="eyebrow dark">STATE FOCUS</div>
                  <h3>{activeMapState.name}</h3>
                  <p className="mapIntro">{activeMapState.tradition}</p>
                  <div className="detailGrid compact">
                    <div><b>Region</b><span>{activeMapState.region}</span></div>
                    <div><b>Languages</b><span>{activeMapState.languages}</span></div>
                    <div><b>Food</b><span>{activeMapState.food}</span></div>
                    <div><b>Dress</b><span>{activeMapState.dress}</span></div>
                    <div><b>Festival</b><span>{activeMapState.festival}</span></div>
                    <div><b>Dance</b><span>{activeMapState.dance}</span></div>
                  </div>
                  <div className="mapPoliticsSummary"><b>Politics</b><span>Chief Minister: {activePoliticalState.chiefMinister}</span><span>Capital: {activePoliticalState.capital}</span><button type="button" onClick={() => setSelectedPoliticalState(activePoliticalState)}>Open politics details <ArrowRight size={14} /></button></div>
                  <button className="primary" onClick={() => openState(activeMapState)}>
                    Open full details
                  </button>
                  {passportRegionId(activeMapState.name)&&<button type="button" className="primary" onClick={()=>navigate('/member?section=premium&experience=passport&record='+passportRegionId(activeMapState.name))}>Mark as visited · Premium</button>}
                </aside>
              </div>
            </section>

            <section className="section homeIntroSections">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">A CULTURAL PREVIEW</div>
                  <h2>Explore every side of India</h2>
                  <p>Start with an introduction, then open any card to continue into its full cultural page.</p>
                </div>
              </div>
              <div className="homeIntroGrid">
                {homeIntroSections.slice(0, showAllIntroCards ? homeIntroSections.length : 4).map(({ title, label, description, target, Icon }) => (
                  <article className="homeIntroCard" key={title} role="button" tabIndex={0} onClick={() => navScroll(target)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') navScroll(target); }}>
                    <div className="homeIntroIcon"><Icon size={23} /></div>
                    <div className="homeIntroCopy">
                      <h3>{title}</h3>
                      <h4>{label}</h4>
                      <p>{description}</p>
                    </div>
                    <button className={`homeIntroButton${bubbleEffect.target === target ? ' is-bursting' : ''}`} type="button" onClick={(event) => handleIntroExplore(event, target)}>
                      Explore <ArrowRight size={15} />
                      {bubbleEffect.target === target && (
                        <span className="homeIntroBubbles" key={bubbleEffect.run} aria-hidden="true">
                          {Array.from({ length: 8 }, (_, bubbleIndex) => <span className="homeIntroBubble" key={bubbleIndex} />)}
                        </span>
                      )}
                    </button>
                  </article>
                ))}
              </div>
              <div className="homeIntroMoreWrap">
                <button
                  className="homeIntroMore"
                  type="button"
                  onClick={() => setShowAllIntroCards((current) => !current)}
                  aria-expanded={showAllIntroCards}
                >
                  {showAllIntroCards ? 'Show less' : 'View more'}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="section exploreHub">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">EXPLORE INDIA</div>
                  <h2>Choose what you want to discover</h2>
                </div>
              </div>
              <div className="exploreHubGrid">
                {[
                  ['states', 'Explore States'],
                  ['languages', 'Languages'],
                  ['sports', 'Sports'],
                  ['politics', 'Governance'],
                  ['about', 'About'],
                  ['map', 'State Map']
                ].map(([id, label]) => (
                  <button key={id} type="button" className="exploreHubCard" onClick={() => navScroll(id)}>
                    <span>{label}</span>
                    <ArrowRight size={16} />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {activeView === 'languages' && (
          <>
            <section className="section regionSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">GEOGRAPHICAL & REGIONAL DIVERSITY</div>
                  <h2>India's regional landscapes</h2>
                  <p>Every region carries a distinct blend of climate, language, food, dress, heritage and culture.</p>
                </div>
              </div>

              <div className="regionGrid">
                {regionProfiles.map((region) => (
                  <article key={region.name} className="regionCard">
                    <span className="siteOrbitLayer" aria-hidden="true" />
                    <h3>{region.name}</h3>
                    <p><b>Major states:</b> {region.states}</p>
                    <p><b>Languages:</b> {region.languages}</p>
                    <p><b>Dress:</b> {region.dress}</p>
                    <p><b>Food:</b> {region.food}</p>
                    <p><b>Festivals:</b> {region.festivals}</p>
                    <p><b>Dance/Music:</b> {region.dance}</p>
                    <p><b>Art:</b> {region.art}</p>
                    <p><b>Heritage:</b> {region.heritage}</p>
                  </article>
                ))}
              </div>
            </section>

            <section id="languages" className="section languageSection">
              <div className="languageShowcaseHead">
                <div className="languageShowcaseIntro">
                  <div className="eyebrow dark">LANGUAGES & SCRIPTS</div>
                  <h2>Many scripts.<br /><span>One living map.</span></h2>
                  <p>India's languages carry memory through everyday speech, literature, music and oral traditions.</p>
                </div>
                <div className="languageCount"><strong>{languageCards.length}</strong><span>featured<br />language worlds</span></div>
              </div>

              <div className="languageRail">
                {languageCards.map((item) => (
                  <article key={item.name} className="languageTile">
                    <div className="scriptBadge">{item.script}</div>
                    <div className="languageTileBody"><span>Language {String(languageCards.indexOf(item) + 1).padStart(2, '0')}</span><h3>{item.name}</h3><p>{item.note}</p></div>
                    <button type="button" className="viewMoreDetailsButton languageTileAction" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(item, 'language')); }}>
                      View more details <ArrowRight size={14} />
                    </button>
                  </article>
                ))}
              </div>
            </section>

            <section id="dresses" className="section dressSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">TRADITIONAL DRESSES</div>
                  <h2>Regional identity in cloth</h2>
                  <p>Fabrics, drapes and garments vary with climate, heritage, craft and local meaning.</p>
                </div>
              </div>

              <div className="cardGrid">
                {dressCards.map((dress) => (
                  <article key={dress.state} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={dress.image?.searchKeyword} title={dress.name} stateName={dress.state} alt={dress.name} />
                    <div className="featureText">
                      <span>{dress.state}</span>
                      <h3>{dress.name}</h3>
                      <p>{dress.summary}</p>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(dress, 'dress')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="cuisine" className="section cuisineSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">INDIAN CUISINE</div>
                  <h2>A taste of every region</h2>
                  <p>Food traditions reflect local agriculture, climate, rituals and social life.</p>
                </div>
              </div>

              <div className="cardGrid">
                {cuisineCards.map((food) => (
                  <article key={food.name} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={food.image?.searchKeyword} title={food.name} stateName={food.region} alt={food.name} />
                    <div className="featureText">
                      <span>{food.region}</span>
                      <h3>{food.name}</h3>
                      <p>{food.description}</p>
                      <small>{food.background}</small>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(food, 'cuisine')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="festivals" className="section festivalSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">FESTIVALS</div>
                  <h2>Celebrations across communities</h2>
                  <p>Festivals bring communities together and also reflect local rituals and seasonal rhythms.</p>
                  <button className="festivalCalendarEntryCta" type="button" onClick={() => navigate('/festivals')}>
                    Open the Festival Calendar <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              <div className="cardGrid">
                {festivalCards.map((festival) => (
                  <article key={festival.name} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={festival.image?.searchKeyword} title={festival.name} stateName={festival.region} alt={festival.name} />
                    <div className="featureText">
                      <span>{festival.region}</span>
                      <h3>{festival.name}</h3>
                      <p><b>Season:</b> {festival.season}</p>
                      <p>{festival.significance}</p>
                      <small>{festival.celebration}</small>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(festival, 'festival')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="music" className="section musicSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">MUSIC & DANCE</div>
                  <h2>Rhythm, art and identity</h2>
                  <p>India's classical and folk traditions continue to inspire performance, memory and community culture.</p>
                </div>
              </div>

              <div className="cardGrid">
                {musicCards.map((item) => (
                  <article key={item.name} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={item.image?.searchKeyword} title={item.name} stateName={item.state || item.region || item.type || 'India'} alt={item.name} />
                    <div className="featureText">
                      <span>{item.type}</span>
                      <h3>{item.name}</h3>
                      <p>{item.note}</p>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(item, 'music')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="art" className="section artSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">ART & HANDICRAFTS</div>
                  <h2>Living traditions of making</h2>
                  <p>Traditional art forms preserve memory, symbolism and community identity in visible form.</p>
                </div>
              </div>

              <div className="cardGrid">
                {artCards.map((art) => (
                  <article key={art.name} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={art.image?.searchKeyword} title={art.name} stateName={art.state} alt={art.name} />
                    <div className="featureText">
                      <span>{art.state}</span>
                      <h3>{art.name}</h3>
                      <p>{art.background}</p>
                      <small>{art.note}</small>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(art, 'art')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="heritage" className="section heritageSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">ARCHITECTURE & HERITAGE</div>
                  <h2>Stone, memory and identity</h2>
                  <p>India’s architectural heritage reflects centuries of faith, trade, empire, artistry and local craft.</p>
                </div>
              </div>

              <div className="cardGrid">
                {heritageCards.map((site) => (
                  <article key={site.name} className="featureCard">
                    <CardImage className="featureCardMedia" keyword={site.image?.searchKeyword} title={site.name} stateName={site.location} alt={site.name} />
                    <div className="featureText">
                      <span>{site.location}</span>
                      <h3>{site.name}</h3>
                      <p><b>{site.style}</b></p>
                      <small>{site.significance}</small>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(site, 'heritage')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="knowledge" className="section knowledgeSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">INDIAN KNOWLEDGE & TRADITIONS</div>
                  <h2>Knowledge systems and lived wisdom</h2>
                  <p>India’s intellectual heritage includes language, philosophy, medicine, education and ecological understanding.</p>
                </div>
              </div>

              <div className="knowledgeGrid">
                {knowledgeCards.map((item) => (
                  <article key={item.title} className="miniCard knowledgeFeatureCard">
                    <CardImage className="featureCardMedia" keyword={item.image?.searchKeyword} title={item.title} stateName={item.state || item.region || 'India'} alt={item.title} />
                    <div className="knowledgeCardBody">
                      <span>Living knowledge</span>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedKnowledgeItem(item); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section id="modern" className="section modernSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">MODERN INDIA</div>
                  <h2>Cultural evolution in contemporary life</h2>
                  <p>Indian culture continues to evolve through migration, media, education, digital exchange and inter-state connection.</p>
                </div>
              </div>

              <div className="knowledgeGrid">
                {modernCards.map((item) => (
                  <article key={item.title} className="miniCard knowledgeFeatureCard">
                    <CardImage className="featureCardMedia" keyword={item.image?.searchKeyword} title={item.title} stateName={item.state || item.region || 'India'} alt={item.title} />
                    <div className="knowledgeCardBody">
                      <span>Contemporary India</span>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      <button type="button" className="viewMoreDetailsButton" onClick={(event) => { event.preventDefault(); setSelectedDetailItem(getDetailCardData(item, 'modern')); }}>
                        View more details <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {activeView === 'states' && (
          <>
            <section id="states" className="section statesSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">EXPLORE ALL STATES</div>
                  <h2>28 States & Their Diversity</h2>
                  <p>Click any state to open a detailed cultural profile.</p>
                </div>
                <div className="count">
                  {visibleStates.length}
                  <small> states shown</small>
                </div>
              </div>

              <div className="toolbar">
                <div className="filterRow">
                  {regions.map((r) => (
                    <button key={r} className={region === r ? 'active' : ''} onClick={() => setRegion(r)}>
                      {r}
                    </button>
                  ))}
                </div>

                <div className="searchWide">
                  <Search size={18} />
                  <input value={stateSearch} onChange={(e) => setStateSearch(e.target.value)} placeholder="Search state, language, food, art..." />
                </div>
              </div>

              <div className="stateGrid">
                {visibleStates.map((state, index) => (
                  <article className="stateCard" key={state.name} onClick={() => openState(state)}>
                    <div className="stateImg">
                      <img src={getStateImage(state.name, index)} alt={`${state.name} cultural landscape`} onError={(event)=>{event.currentTarget.onerror=null;event.currentTarget.src=getStateImagePlaceholder(state.name);}} />
                      <span>{state.region}</span>
                      {stateImageCredits[state.name]&&<a className="stateImageCredit cardImageCredit" href={stateImageCredits[state.name].url} target="_blank" rel="noreferrer" onClick={(event)=>event.stopPropagation()}>Photo: {stateImageCredits[state.name].text}</a>}
                    </div>
                    <div className="stateBody">
                      <h3>{state.name}</h3>
                      <p>{state.languages}</p>
                      <div className="chips">
                        <b>{state.food.split(',')[0]}</b>
                        <b>{state.dance.split(',')[0]}</b>
                        <b>{state.art.split(',')[0]}</b>
                      </div>
                      <button>
                        Explore culture <ArrowRight size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {filteredStates.length > 4 && (
                <div className="statesMoreWrap">
                  <button className="statesMoreButton" type="button" onClick={() => setShowAllStates((current) => !current)}>
                    {showAllStates ? 'Show fewer states' : `View all ${filteredStates.length} states`}
                    <ArrowRight className={showAllStates ? 'rotateArrow' : ''} size={16} />
                  </button>
                </div>
              )}
            </section>

            <section id="compare" className="section compareSection">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">STATE COMPARISON</div>
                  <h2>Compare any two states</h2>
                  <p>See the differences in food, dress, festivals, language and art side by side.</p>
                </div>
              </div>

              <div className="compareControls">
                <label>
                  State 1
                  <select value={compareA} onChange={(e) => setCompareA(e.target.value)}>
                    {states.map((state) => (
                      <option key={state.name} value={state.name}>{state.name}</option>
                    ))}
                  </select>
                </label>

                <button
                  className="swapBtn"
                  onClick={() => {
                    const temp = compareA;
                    setCompareA(compareB);
                    setCompareB(temp);
                  }}
                >
                  Swap
                </button>

                <label>
                  State 2
                  <select value={compareB} onChange={(e) => setCompareB(e.target.value)}>
                    {states.map((state) => (
                      <option key={state.name} value={state.name}>{state.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="compareTable">
                <div className="compareHeader compareRow">
                  <div className="compareCell label">Category</div>
                  <div className="compareCell stateName">{leftState.name}</div>
                  <div className="compareCell stateName">{rightState.name}</div>
                </div>

                {compareFields.map((field) => (
                  <div key={field.key} className="compareRow">
                    <div className="compareCell label">{field.label}</div>
                    <div className="compareCell">{leftState[field.key]}</div>
                    <div className="compareCell">{rightState[field.key]}</div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeView === 'sports' && (
          <section id="sports" className="section sportsSection">
            <div className="sectionHead">
              <div>
                <div className="eyebrow dark">INDIA IN SPORT</div>
                <h2>Champions, disciplines and winning moments</h2>
                <p>Explore the sports that bring India together and the athletes whose discipline, courage and achievements have inspired generations.</p>
              </div>
            </div>

            <div className="sportsSubsection">
              <div className="subsectionHeading">
                <span>01</span>
                <div>
                  <h3>Indian sports & disciplines</h3>
                  <p>From cricket and hockey to chess, athletics and para-sports, Indian sporting culture is broad, regional and constantly evolving.</p>
                </div>
              </div>
              <div className="sportsDisciplineGrid">
                {sportsDisciplines.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={item.name === 'Cricket' ? 'disciplineCard disciplineCardButton activeDiscipline' : 'disciplineCard disciplineCardButton'}
                    onClick={() => item.name === 'Cricket' && setCricketOpen((current) => !current)}
                  >
                    <div className="disciplineIcon" aria-hidden="true">{item.icon}</div>
                    <div>
                      <h4>{item.name}</h4>
                      <p>{item.note}</p>
                      {item.name === 'Cricket' && <span className="disciplineAction">{cricketOpen ? 'Hide cricket roster' : 'Open player roster'} <ArrowRight size={14} /></span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className={cricketOpen ? 'sportsSubsection championsSubsection cricketRoster isOpen' : 'sportsSubsection championsSubsection cricketRoster'}>
              <div className="subsectionHeading">
                <span>02</span>
                <div>
                  <h3>{cricketOpen ? 'Indian cricket player roster' : 'Indian champions'}</h3>
                  <p>{cricketOpen ? 'Select any player to open a fuller profile with career context and major milestones.' : 'Meet athletes from different sports and generations, with their landmark achievements in a quick, visual format.'}</p>
                </div>
              </div>
              <div className="sportsPlayerGrid">
                {(cricketOpen ? cricketPlayers : sportsPlayers).map((player) => (
                  <article key={player.name} className="sportsPlayerCard">
                    <CardImage className="sportsCardMedia" keyword={player.image?.searchKeyword} title={player.name} stateName={player.state || player.sport || 'India'} alt={player.name} />
                    <div className="sportsPlayerBody">
                      <span>{player.sport}</span>
                      <h4>{player.name}</h4>
                      <p>{player.achievement}</p>
                      {cricketOpen && <button type="button" className="playerDetailsButton" onClick={() => setSelectedCricketer(player)}>View details <ArrowRight size={14} /></button>}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="sportsSubsection winningSubsection">
              <div className="subsectionHeading">
                <span>03</span>
                <div>
                  <h3>Winning moments</h3>
                  <p>A visual timeline of landmark victories that have shaped India’s sporting memory.</p>
                </div>
              </div>
              <div className="winningMomentGrid">
                {winningMoments.map((moment) => (
                  <article key={moment.year + moment.title} className="winningMomentCard">
                    <CardImage className="sportsCardMedia" keyword={moment.image?.searchKeyword} title={moment.title} stateName="India" alt={moment.title} />
                    <div>
                      <strong>{moment.year}</strong>
                      <h4>{moment.title}</h4>
                      <p>{moment.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeView === 'politics' && (
          <section id="politics" className="section politicsSection">
            <div className="politicsHero">
              <div>
                <div className="eyebrow dark">CIVIC LEARNING</div>
                <h2>Politics & Governance of India 🇮🇳</h2>
                <p className="politicsLead">Understanding India's democratic institutions, elected representatives and state governments.</p>
                <p>Explore India's Union Government and the governments of all 28 states through factual information about constitutional offices and public representatives.</p>
              </div>
              <div className="politicsStats">
                <div><Shield size={20} /><strong>Prime Minister</strong><span>Union executive</span></div>
                <div><Building2 size={20} /><strong>28 States</strong><span>State governments</span></div>
                <div><Landmark size={20} /><strong>8 UTs</strong><span>Union Territories</span></div>
              </div>
            </div>

            <div className="unionOfficeGrid">
              <article className="primeMinisterCard">
                <div className="officePhoto"><img src={politicalData.primeMinister.image} alt={politicalData.primeMinister.name} /></div>
                <div className="officeBody">
                  <span className="politicsLabel">UNION GOVERNMENT</span>
                  <h3>Prime Minister of India</h3>
                  <h4>{politicalData.primeMinister.name}</h4>
                  <p><b>Office:</b> {politicalData.primeMinister.office}</p>
                  <p><b>In office since:</b> {politicalData.primeMinister.since}</p>
                  <a href={politicalData.primeMinister.source} target="_blank" rel="noreferrer">Official profile <ExternalLink size={14} /></a>
                </div>
              </article>
              <article className="unionInfoCard">
                <div className="presidentInfo">
                  <img src={politicalData.president.image} alt={politicalData.president.name} loading="lazy" referrerPolicy="no-referrer" />
                  <div>
                    <span className="politicsLabel">CONSTITUTIONAL OFFICE</span>
                    <h3>President of India</h3>
                    <p className="unionName">{politicalData.president.name}</p>
                    <p>The President is the constitutional Head of State. The official profile and current information are maintained by the President's Secretariat.</p>
                    <a href={politicalData.president.source} target="_blank" rel="noreferrer">President of India <ExternalLink size={14} /></a>
                  </div>
                </div>
              </article>
            </div>

            <div className="politicsSectionHead">
              <div>
                <div className="eyebrow dark">STATE GOVERNMENTS</div>
                <h3>Chief Ministers of India's 28 States</h3>
                <p>Search a state, office-holder or party. Select a card for the state’s politics and culture overview.</p>
              </div>
              <small>Political information last verified: {politicalData.lastVerified}</small>
            </div>

            <div className="politicsToolbar">
              <div className="politicsSearch"><Search size={17} /><input value={politicalSearch} onChange={(e) => setPoliticalSearch(e.target.value)} placeholder="Search states, Chief Ministers or public representatives..." /></div>
              <div className="politicsFilters">
                {['All', 'North India', 'South India', 'East India', 'West India', 'Central India', 'North-East India', 'Himalayan India'].map((item) => (
                  <button key={item} className={politicalRegion === item ? 'active' : ''} onClick={() => setPoliticalRegion(item)}>{item}</button>
                ))}
              </div>
            </div>

            <div className="politicalStateGrid">
              {visiblePoliticalStates.map((politicalState) => (
                <article key={politicalState.name} className="politicalStateCard" onClick={() => setSelectedPoliticalState(politicalState)}>
                  <div className="politicalCardTop"><span>{politicalState.region}</span><span>{politicalState.capital}</span></div>
                  <h4>{politicalState.name}</h4>
                  <p className="cmName">{politicalState.chiefMinister}</p>
                  <p className="officeMuted">Chief Minister · {politicalState.party}</p>
                  <div className="politicalCardFooter">View public representatives <ArrowRight size={15} /></div>
                </article>
              ))}
            </div>

            {politicalStates.length > 4 && (
              <div className="statesMoreWrap politicsMoreWrap">
                <button className="statesMoreButton" type="button" onClick={() => setShowAllPoliticalStates((current) => !current)}>
                  {showAllPoliticalStates ? 'Show fewer states' : `View all ${politicalStates.length} states`}
                  <ArrowRight className={showAllPoliticalStates ? 'rotateArrow' : ''} size={16} />
                </button>
              </div>
            )}

            <section className="biharPoliticians" aria-labelledby="bihar-politicians-title">
              <div className="politicsSectionHead compactHead">
                <div>
                  <div className="eyebrow dark">BIHAR · PUBLIC FIGURES</div>
                  <h3 id="bihar-politicians-title">Bihar Political Leaders</h3>
                  <p>Some well-known political figures associated with Bihar.</p>
                </div>
              </div>
              <div className="biharPoliticianGrid">
                {politicalData.biharPoliticians.map((politician) => (
                  <article className="biharPoliticianCard" key={politician.name}>
                    <img src={politician.image} alt={politician.name} loading="lazy" referrerPolicy="no-referrer" />
                    <h4>{politician.name}</h4>
                  </article>
                ))}
              </div>
            </section>

            <div className="governanceLearning">
              <div className="politicsSectionHead compactHead"><div><div className="eyebrow dark">CIVIC STRUCTURE</div><h3>How India's Democracy Works</h3></div></div>
              <div className="democracyFlow">
                {['Citizens', 'Elections', 'Elected Representatives', 'Legislatures', 'Government', 'Public Administration'].map((item, index) => <div key={item} className="democracyStep"><span>{String(index + 1).padStart(2, '0')}</span><strong>{item}</strong>{index < 5 && <ArrowRight size={16} />}</div>)}
              </div>
              <p className="governanceNote">India has a Union Government and State Governments. Parliament legislates at the Union level, while State Legislative Assemblies make laws within the constitutional division of responsibilities. The President and Governors are constitutional heads; the Prime Minister and Chief Ministers lead their respective elected governments.</p>
            </div>

            <div className="governmentCompareWrap">
              <h3>Union Government vs State Government</h3>
              <div className="governmentCompare"><div className="compareGovRow compareGovHeader"><b>Feature</b><b>Union Government</b><b>State Government</b></div><div className="compareGovRow"><span>Head of State</span><span>President</span><span>Governor</span></div><div className="compareGovRow"><span>Head of Government</span><span>Prime Minister</span><span>Chief Minister</span></div><div className="compareGovRow"><span>Legislature</span><span>Parliament</span><span>State Legislature</span></div><div className="compareGovRow"><span>Main legislative bodies</span><span>Lok Sabha & Rajya Sabha</span><span>Legislative Assembly; Council where applicable</span></div><div className="compareGovRow"><span>Jurisdiction</span><span>Union subjects and shared constitutional responsibilities</span><span>State subjects and shared constitutional responsibilities</span></div></div>
            </div>

            <div className="unionCabinetAndParties">
              <article className="unionCabinetCard"><div className="eyebrow dark">UNION GOVERNMENT</div><h3>Union Government of India</h3><p>The Union executive includes the President, Prime Minister and Council of Ministers. Portfolios and office-holders can change, so use the official Cabinet Secretariat and PM India pages for the current list.</p><a href="https://cabsec.gov.in/" target="_blank" rel="noreferrer">View current Union Council of Ministers <ExternalLink size={14} /></a></article>
              <article className="partyPanel"><div className="eyebrow dark">NEUTRAL OVERVIEW</div><h3>Political Parties</h3><p>India has national and state-level political parties. This list is informational and does not rank or recommend any party.</p><div className="partyGrid">{politicalParties.map(([name, category, source]) => <a key={name} href={source} target="_blank" rel="noreferrer"><strong>{name}</strong><span>{category} party <ExternalLink size={12} /></span></a>)}</div></article>
            </div>

            <div className="politicalSources"><h3>Sources & References</h3><p>Office-holder information may change following elections, appointments or other constitutional processes. Please refer to the linked official sources for the latest information.</p><div><a href="https://www.pmindia.gov.in/en/" target="_blank" rel="noreferrer">PM India <ExternalLink size={13} /></a><a href="https://www.presidentofindia.gov.in/" target="_blank" rel="noreferrer">President of India <ExternalLink size={13} /></a><a href="https://www.india.gov.in/" target="_blank" rel="noreferrer">National Portal of India <ExternalLink size={13} /></a><a href="https://sansad.in/" target="_blank" rel="noreferrer">Parliament of India <ExternalLink size={13} /></a></div></div>
          </section>
        )}

        {activeView === 'about' && (
          <>
            <section id="discover" className="section discover">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">CULTURAL LAYERS</div>
                  <h2>Explore India's Diversity</h2>
                </div>
              </div>

              <div className="featureGrid">
                {sections.map(([title, sub, desc], i) => (
                  <article className="feature" key={title}>
                    <div className="featureIcon">
                      {[
                        <Languages key="lang" />,
                        <Crown key="crown" />,
                        <Utensils key="utensils" />,
                        <CalendarDays key="calendar" />,
                        <Music key="music" />,
                        <Palette key="palette" />,
                        <Landmark key="landmark" />,
                        <BookOpen key="book" />
                      ][i]}
                    </div>
                    <div>
                      <h3>{title}</h3>
                      <h4>{sub}</h4>
                      <p>{desc}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <HeritageNavigator
              categories={heritageThemes}
              onExplore={navScroll}
              onOpenTopic={(target, item) => {
                if (target === 'knowledge') setSelectedKnowledgeItem(item);
                else setSelectedDetailItem(getDetailCardData(item, heritageCollections[target].kind));
              }}
            />

            <section id="quiz" className="section quiz">
              <div className="quizCard">
                <div>
                  <div className="eyebrow dark">CULTURAL QUIZ</div>
                  <h2>Test Your Knowledge</h2>
                  <p>Question 1 of 4</p>
                  <h3>Which state is famous for Madhubani painting?</h3>
                  <div className="answers">
                    <button>Bihar</button>
                    <button>Gujarat</button>
                    <button>Kerala</button>
                    <button>Punjab</button>
                  </div>
                </div>

                <div className="quizVisual">
                  🇮🇳
                  <span>Learn<br />through<br />curiosity.</span>
                </div>
              </div>
            </section>

            <section id="gallery" className="section gallery">
              <div className="sectionHead">
                <div>
                  <div className="eyebrow dark">VISUAL JOURNEY</div>
                  <h2>Cultural Gallery</h2>
                </div>
              </div>

              <div className="galleryGrid">
                {galleryItems.map((item) => (
                  <figure className="galleryItem" key={item.name}>
                    <CardImage className="galleryCardMedia" keyword={item.image?.searchKeyword} title={item.name} stateName={item.category || 'India'} alt={item.name} />
                    <figcaption><span>{item.category}</span><strong>{item.name}</strong></figcaption>
                  </figure>
                ))}
              </div>
            </section>

            <section className="facts">
              <div>
                <div className="eyebrow">DID YOU KNOW?</div>
                <h2>{facts[factIndex]}</h2>
              </div>
              <button onClick={() => setFactIndex((prev) => (prev + 1) % facts.length)}>
                <Shuffle /> New fact
              </button>
            </section>

            <section id="about" className="about section">
              <div>
                <div className="eyebrow dark">ABOUT THE PROJECT</div>
                <h2>Indian Culture Explorer</h2>
                <p>
                  A presentation-ready educational interface for exploring cultural diversity across India's states.
                  The content is illustrative and intentionally avoids presenting any single tradition as representative of an entire state.
                </p>
              </div>

              <div className="refBox">
                <h3>Sources & References</h3>
                <p>
                  State/UT structure: Government of India portals. Cultural examples should be cross-checked with state tourism, culture departments, museums and authoritative cultural institutions before academic publication.
                </p>
                <p className="small">The current interface includes all 28 states; Union Territories can be added as a separate collection.</p>
              </div>
            </section>
          </>
        )}
        {activeView === 'home' && (
          <AIInsightsSection onAsk={(prompt) => window.dispatchEvent(new CustomEvent('bharat-ai:open', { detail: { prompt } }))} />
        )}
      </main>

      <footer>
        <div className="footerIntro">
          <div className="brand"><span className="brandMark">✦</span>Indian Culture Explorer</div>
          <p>Explore India's many languages, foods, festivals, arts, traditions and stories through one learning-focused cultural journey.</p>
          <p className="footerSmall">An educational college project celebrating unity in diversity.</p>
        </div>
        <div className="footerColumn">
          <h3>Quick Links</h3>
          <button onClick={() => navScroll('home')}>Home</button>
          <button onClick={() => navScroll('states')}>Explore States</button>
          <button onClick={() => navScroll('gallery')}>Cultural Gallery</button>
          <button onClick={() => navScroll('politics')}>Politics & Governance</button>
          <button onClick={() => navScroll('about')}>About the Project</button>
        </div>
        <div className="footerColumn footerConnect">
          <h3>Connect With Me</h3>
          <a href="mailto:yadavsagar1409@gmail.com"><Mail size={19} /> yadavsagar1409@gmail.com</a>
          <a href="https://www.instagram.com/yadav_sagar14/?hl=en" target="_blank" rel="noreferrer"><Instagram size={19} /> @yadav_sagar14</a>
          <div className="footerCreator"><p>Created by <strong>Suman Sagar</strong></p><button type="button" onClick={() => { setContactStatus(''); setContactOpen(true); }}><Mail size={15} /> Contact me</button></div>
        </div>
        <div className="footerSideActions">
          <span className="footerLine"></span>
        </div>
        <div className="footerBottom"><span>© 2026 Indian Culture Explorer</span><a href="https://www.india.gov.in/" target="_blank" rel="noreferrer">Official Government Sources</a></div>
      </footer>

      {mapExploreNames && <RegionExploreDialog names={mapExploreNames} onCancel={dismissMapExplore} onConfirm={confirmMapExplore} hasProfile={(name) => states.some((state) => state.name === name)} />}

      {contactOpen && (
        <div className="modal contactModal" onClick={() => setContactOpen(false)}>
          <div className="contactCard" onClick={(event) => event.stopPropagation()}>
            <button className="close" type="button" onClick={() => setContactOpen(false)} aria-label="Close contact form"><X /></button>
            <div className="eyebrow dark">GET IN TOUCH</div>
            <h2>Contact Suman Sagar</h2>
            <p className="contactIntro">Have a question or suggestion about Indian Culture Explorer? Send a message or connect through Instagram.</p>
            <form onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              setContactStatus('sending');
              try {
                const response = await fetch('https://formspree.io/f/myezkgra', {
                  method: 'POST',
                  body: new FormData(form),
                  headers: { Accept: 'application/json' }
                });
                if (!response.ok) {
                  const result = await response.json().catch(() => null);
                  throw new Error(result?.errors?.map((item) => item.message).join(', ') || `Submission failed (${response.status})`);
                }
                form.reset();
                setContactStatus('success');
              } catch (error) {
                setContactStatus(error.message || 'Message could not be sent. Please try again.');
              }
            }}>
              <label>Name<input name="name" required placeholder="Your name" /></label>
              <input type="hidden" name="_subject" value="Indian Culture Explorer contact message" />
              <label>Email<input name="_replyto" type="email" required placeholder="you@example.com" /></label>
              <label>Message<textarea name="message" required rows="4" placeholder="Write your message..."></textarea></label>
              <button className="primary contactSubmit" type="submit" disabled={contactStatus === 'sending'}><Mail size={16} /> {contactStatus === 'sending' ? 'Sending...' : 'Send message'}</button>
            </form>
            {contactStatus === 'success' && <p className="contactSuccess">Message sent successfully. Thank you for contacting me.</p>}
            {contactStatus && contactStatus !== 'sending' && contactStatus !== 'success' && <p className="contactError">{contactStatus}</p>}
            <a className="instagramLink" href="https://www.instagram.com/yadav_sagar14/?hl=en" target="_blank" rel="noreferrer"><Instagram size={18} /> Follow on Instagram <ExternalLink size={14} /></a>
          </div>
        </div>
      )}

      {selected && (
        <div className="modal" onClick={() => setSelected(null)}>
          <div className="modalCard" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>
              <X />
            </button>
            <img src={getStateImage(selected.name, selected.name.length)} alt={`${selected.name} cultural landscape`} onError={(event)=>{event.currentTarget.onerror=null;event.currentTarget.src=getStateImagePlaceholder(selected.name);}} />
            <div className="modalContent">
              <div className="eyebrow dark">{selected.region}</div>
              <h2>{selected.name}</h2>
              <p className="lead">{selected.tradition}</p>
              <div className="detailGrid">
                <div><b>Languages</b><span>{selected.languages}</span></div>
                <div><b>Traditional dress</b><span>{selected.dress}</span></div>
                <div><b>Food</b><span>{selected.food}</span></div>
                <div><b>Festivals</b><span>{selected.festival}</span></div>
                <div><b>Music & dance</b><span>{selected.dance}</span></div>
                <div><b>Art & craft</b><span>{selected.art}</span></div>
                <div><b>Heritage</b><span>{selected.heritage}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedPoliticalState && (
        <div className="modal politicsModal" onClick={() => setSelectedPoliticalState(null)}>
          <div className="modalCard politicsModalCard" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelectedPoliticalState(null)} aria-label="Close politics details"><X /></button>
            <div className="politicsModalHeader"><div className="eyebrow dark">POLITICS & GOVERNANCE</div><h2>{selectedPoliticalState.name}</h2><p>{selectedPoliticalState.region} · Capital: {selectedPoliticalState.capital}</p></div>
            <div className="politicsDetailGrid">
              <div><b>Chief Minister</b><span>{selectedPoliticalState.chiefMinister}</span><small>{selectedPoliticalState.party}</small></div>
              <div><b>Governor</b><span>{selectedPoliticalState.governor}</span><small>See official state profile</small></div>
              <div><b>Assembly Speaker</b><span>{selectedPoliticalState.speaker}</span></div>
              <div><b>Leader of Opposition</b><span>{selectedPoliticalState.opposition}</span></div>
            </div>
            <div className="politicsRepresentatives"><h3>Other Key Public Representatives</h3><p>Official legislative profiles should be used for current deputy ministers, speakers and opposition office-holders.</p><a href={selectedPoliticalState.source} target="_blank" rel="noreferrer">Open official state government source <ExternalLink size={14} /></a></div>
            <div className="politicsModalLinks"><a href={selectedPoliticalState.source} target="_blank" rel="noreferrer">State government source <ExternalLink size={14} /></a><button type="button" onClick={() => { setSelectedPoliticalState(null); openState(states.find((state) => state.name === selectedPoliticalState.name) || states[0]); }}>Open culture profile <ArrowRight size={14} /></button></div>
          </div>
        </div>
      )}

      {selectedKnowledgeItem && (
        <div className="modal knowledgeModal" onClick={() => setSelectedKnowledgeItem(null)}>
          <div className="modalCard knowledgeModalCard" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelectedKnowledgeItem(null)} aria-label="Close knowledge details">
              <X />
            </button>
            <CardImage className="detailModalMedia" keyword={selectedKnowledgeItem.image?.searchKeyword} title={selectedKnowledgeItem.title} stateName={selectedKnowledgeItem.region || 'India'} alt={selectedKnowledgeItem.title} />
            <div className="modalContent">
              <div className="eyebrow dark">LIVING KNOWLEDGE</div>
              <h2>{selectedKnowledgeItem.title}</h2>
              <p className="lead">{selectedKnowledgeItem.details}</p>
              <div className="knowledgeDetailMeta">
                <b>Focus</b>
                <span>{selectedKnowledgeItem.focus}</span>
              </div>
              <div className="knowledgeDetailGrid">
                {selectedKnowledgeItem.keyPoints.map((point) => (
                  <div key={point}>
                    <b>Why it matters</b>
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedDetailItem && (
        <div className="modal knowledgeModal" onClick={() => setSelectedDetailItem(null)}>
          <div className="modalCard knowledgeModalCard" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelectedDetailItem(null)} aria-label="Close details">
              <X />
            </button>
            {selectedDetailItem.image && <CardImage className="detailModalMedia" keyword={selectedDetailItem.image?.searchKeyword} title={selectedDetailItem.title} stateName={selectedDetailItem.state || selectedDetailItem.region || selectedDetailItem.location || 'India'} alt={selectedDetailItem.title} />}
            <div className="modalContent">
              <div className="eyebrow dark">{selectedDetailItem.focus}</div>
              <h2>{selectedDetailItem.title}</h2>
              <p className="lead">{selectedDetailItem.details}</p>
              <div className="knowledgeDetailMeta">
                <b>Culture focus</b>
                <span>{selectedDetailItem.focus}</span>
              </div>
              <div className="knowledgeDetailGrid">
                {selectedDetailItem.keyPoints.map((point) => (
                  <div key={point}>
                    <b>Detail</b>
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedCricketer && (
        <div className="modal sportsModal" onClick={() => setSelectedCricketer(null)}>
          <div className="modalCard sportsModalCard" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelectedCricketer(null)} aria-label="Close player details">
              <X />
            </button>
            <CardImage className="detailModalMedia" keyword={selectedCricketer.image?.searchKeyword} title={selectedCricketer.name} stateName={selectedCricketer.sport || 'India'} alt={selectedCricketer.name} />
            <div className="modalContent">
              <div className="eyebrow dark">{selectedCricketer.sport}</div>
              <h2>{selectedCricketer.name}</h2>
              <p className="sportsRole">{selectedCricketer.role}</p>
              <p className="lead">{selectedCricketer.details}</p>
              <div className="sportsHighlightBox">
                <b>Major highlights</b>
                <span>{selectedCricketer.highlights}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {activeView !== 'home' && <BackButton onBack={goBackToPreviousSection} />}
      <BackToTopButton />
    </div>
  );
}

function BharatAIPopup() {
  const [theme, setTheme] = useCultureTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);
  const [modalInitialTool, setModalInitialTool] = useState(() => location.pathname.startsWith('/bharat-ai/') ? (location.pathname.split('/').filter(Boolean)[1] || 'chat') : 'home');
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [orbPosition, setOrbPosition] = useState(null);
  const dragRef = useRef(null);
  const orbElementRef = useRef(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const openAssistant = (event) => {
      const prompt = event.detail?.prompt?.trim() || '';
      setAssistantPrompt(prompt);
      setModalInitialTool('chat');
      setExpanded(false);
      navigate('/bharat-ai/chat', { state: prompt ? { initialPrompt: prompt } : undefined });
    };
    window.addEventListener('bharat-ai:open', openAssistant);
    return () => window.removeEventListener('bharat-ai:open', openAssistant);
  }, []);

  useEffect(() => {
    try {
      const savedPosition = JSON.parse(localStorage.getItem('bharat-ai-orb-position') || 'null');
      if (savedPosition && Number.isFinite(savedPosition.left) && Number.isFinite(savedPosition.top)) {
        const orbSize = window.matchMedia('(max-width: 600px)').matches ? 112 : 150;
        setOrbPosition({
          left: Math.max(8, Math.min(savedPosition.left, window.innerWidth - orbSize - 8)),
          top: Math.max(8, Math.min(savedPosition.top, window.innerHeight - orbSize - 8))
        });
      }
    } catch {
      // Ignore unavailable or malformed saved placement and use the default corner.
    }
  }, []);

  useEffect(() => {
    if (!orbPosition || expanded) return undefined;
    const keepOrbInViewport = () => {
      const bounds = orbElementRef.current?.getBoundingClientRect();
      if (!bounds) return;
      setOrbPosition((position) => {
        if (!position) return position;
        const next = {
          left: Math.max(8, Math.min(position.left, window.innerWidth - bounds.width - 8)),
          top: Math.max(8, Math.min(position.top, window.innerHeight - bounds.height - 8))
        };
        if (next.left === position.left && next.top === position.top) return position;
        try { localStorage.setItem('bharat-ai-orb-position', JSON.stringify(next)); } catch { /* Keep the orb visible even when storage is unavailable. */ }
        return next;
      });
    };
    window.addEventListener('resize', keepOrbInViewport);
    keepOrbInViewport();
    return () => window.removeEventListener('resize', keepOrbInViewport);
  }, [orbPosition, expanded]);

  const startOrbDrag = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    dragRef.current = { pointerId: event.pointerId, offsetX: event.clientX - bounds.left, offsetY: event.clientY - bounds.top, startX: event.clientX, startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveOrb = (event) => {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const drag = dragRef.current;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) drag.moved = true;
    if (!drag.moved) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const nextPosition = {
      left: Math.max(0, Math.min(event.clientX - drag.offsetX, window.innerWidth - bounds.width)),
      top: Math.max(0, Math.min(event.clientY - drag.offsetY, window.innerHeight - bounds.height))
    };
    suppressClickRef.current = true;
    setOrbPosition(nextPosition);
  };

  const finishOrbDrag = () => {
    if (!dragRef.current) return;
    if (dragRef.current.moved) {
      try { localStorage.setItem('bharat-ai-orb-position', JSON.stringify(orbPosition)); } catch { /* Keep the orb draggable when storage is unavailable. */ }
    }
    dragRef.current = null;
    if (suppressClickRef.current) window.setTimeout(() => { suppressClickRef.current = false; }, 0);
  };

  const openMascotHome = () => {
    setAssistantPrompt('');
    setModalInitialTool('home');
    if (location.pathname.startsWith('/bharat-ai')) navigate('/');
    setExpanded(true);
  };

  useEffect(() => {
    if (!expanded) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => { if (event.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [expanded]);

  if (location.pathname.startsWith('/admin')) return null;

  if (location.pathname.startsWith('/bharat-ai')) return null;

  if (!expanded) {
    return <button ref={orbElementRef} className={`bharatAIPopupLauncher${orbPosition ? ' isPositioned' : ''}`} type="button" style={orbPosition ? { left: orbPosition.left, top: orbPosition.top, right: 'auto', bottom: 'auto' } : undefined} onPointerDown={startOrbDrag} onPointerMove={moveOrb} onPointerUp={finishOrbDrag} onPointerCancel={finishOrbDrag} onClick={(event) => { if (suppressClickRef.current) { event.preventDefault(); return; } openMascotHome(); }} aria-label="Drag or open Bharat AI assistant">
      <img className="bharatAIReferenceImage" src="/ask-bharat-ai-mascot.png" alt="Ask Bharat AI cute robot mascot" draggable="false" />
    </button>;
  }

  return <div className="bharatAIModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpanded(false); }}>
    <section className={`bharatAIModal bharatModalTheme-${theme}`} role="dialog" aria-modal="true" aria-label="Bharat AI assistant">
      <header className="bharatAIModalHead"><span className="bharatAIModalMark" aria-hidden="true"><Bot size={22}/></span><span className="bharatAIModalTitle"><strong>Bharat AI</strong><small>Your Cultural Guide to India</small><em><i/> Online</em></span><ThemeToggle theme={theme} setTheme={setTheme} /><button className="bharatModalMinimize" type="button" onClick={() => setExpanded(false)} aria-label="Minimize Bharat AI">—</button><button type="button" onClick={() => setExpanded(false)} aria-label="Close Bharat AI"><X size={19} /></button></header>
      <div className="bharatAIModalContent"><React.Suspense fallback={<div className="bharatModalLoading">Opening Bharat AI…</div>}><BharatAIPage embedded compact initialTool={modalInitialTool === 'chat' ? 'home' : modalInitialTool} initialPrompt={assistantPrompt} onInitialPromptSent={() => setAssistantPrompt('')} onClose={() => { setExpanded(false); navigate('/'); }} /></React.Suspense></div>
    </section>
  </div>;
}

function SearchResultsPage() {
  const [theme] = useCultureTheme();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(query);
  const gradient = useTypingGradient();
  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return getGlobalSearchItems().filter((item) => item.searchText.toLowerCase().includes(normalizedQuery));
  }, [query]);

  const submitSearch = (event) => {
    event.preventDefault();
    gradient.pause();
    const nextQuery = searchInput.trim();
    if (nextQuery) navigate(`/search?q=${encodeURIComponent(nextQuery)}`);
  };

  const openResult = (result) => {
    if (result.state) {
      navigate(`/state/${encodeURIComponent(result.state.name)}`);
      return;
    }
    const pageViews = ['newly-added', 'languages', 'states', 'sports', 'politics', 'about'];
    const activeView = pageViews.includes(result.target) ? result.target : 'home';
    navigate('/', { state: { activeView, target: result.target, explorer: result.explorer } });
  };

  return (
    <div className={`app theme-${theme} searchPage`}>
      <header className="nav searchPageNav">
        <button className="brand" type="button" onClick={() => navigate('/')}>
          <span className="brandMark">✦</span>
          Indian Culture
        </button>
        <button className="backButton" type="button" onClick={() => navigate('/')}>
          <ArrowRight className="backIcon" size={16} /> Back to explorer
        </button>
      </header>
      <main className="searchPageMain">
        <div className="eyebrow dark">INDIAN CULTURE EXPLORER</div>
        <h1>Search results</h1>
        <p className="searchPageIntro">Choose a result to open the exact state profile or culture section.</p>
        <form ref={gradient.ref} className="searchPageForm premiumSearch" onSubmit={submitSearch}>
          <span className="premiumSearchAura" aria-hidden="true" />
          <input value={searchInput} onChange={(event) => { setSearchInput(event.target.value); gradient.activity(); }} onClick={gradient.activity} onFocus={(event) => { if (event.relatedTarget) gradient.activity(); }} onBlur={gradient.pause} placeholder="Search across India..." aria-label="Search across India" autoFocus />
          <button className="premiumSearchSubmit" type="submit" aria-label="Search" title="Search"><ArrowRight size={22} strokeWidth={2.6} /></button>
        </form>
        {query && <div className="searchResultCount">{results.length} results for <strong>“{query}”</strong></div>}
        <div className="searchResultGrid">
          {results.map((result) => (
            <button className="searchResultCard" key={`${result.type}-${result.title}`} type="button" onClick={() => openResult(result)}>
              <span className="globalSearchType">{result.type}</span>
              <strong>{result.title}</strong>
              <p>{result.detail}</p>
              <span className="searchResultAction">Open result <ArrowRight size={15} /></span>
            </button>
          ))}
        </div>
        {query && results.length === 0 && <div className="searchNoResults">No matching culture found. Try a state, language, food, festival, sport or heritage name.</div>}
      </main>
      <BackButton />
      <BackToTopButton />
    </div>
  );
}

function Root() {
  const splash = useInitialSplash();
  // Keep the application mounted underneath so initial route code and
  // critical resources load in parallel with the cinematic introduction.
  const initialRoute = (element, fallback) => {
    const tracked = <InitialRouteCommit onCommit={splash.routeCommitted}>{element}</InitialRouteCommit>;
    return fallback ? <React.Suspense fallback={fallback}>{tracked}</React.Suspense> : tracked;
  };

  return (
    <>
      {splash.visible && <IndiaSplash progress={splash.progress} leaving={splash.leaving} stage={splash.stage} onMapComplete={splash.advanceMap} onSequenceComplete={splash.finishSequence} onExited={splash.finishExit} />}
      <div className="indiaSplashApplication" inert={splash.visible ? '' : undefined} aria-hidden={splash.visible ? true : undefined}>
        <BrowserRouter>
          <RefreshHomeRedirect />
          <Routes>
            <Route path="/" element={initialRoute(<App />)} />
            <Route path="/search" element={initialRoute(<SearchResultsPage />)} />
            <Route path="/travel-guide" element={initialRoute(<TravelGuidePage />, <div className="routeLoading">Opening Travel Guide…</div>)} />
            <Route path="/admin/*" element={initialRoute(<AdminPortal />, <div className="routeLoading">Loading admin portal…</div>)} />
            <Route path="/museum" element={initialRoute(<MuseumPage />, <div className="routeLoading">Loading virtual museum…</div>)} />
            <Route path="/membership" element={initialRoute(<MembershipLanding />, <div className="routeLoading">Loading membership…</div>)} />
            <Route path="/membership/login" element={initialRoute(<MembershipAuth />, <div className="routeLoading">Loading sign in…</div>)} />
            <Route path="/membership/signup" element={initialRoute(<MembershipAuth />, <div className="routeLoading">Loading sign up…</div>)} />
            <Route path="/membership/reset/:token" element={initialRoute(<MembershipReset />, <div className="routeLoading">Loading password reset…</div>)} />
            <Route path="/member" element={initialRoute(<MemberDashboard />, <div className="routeLoading">Loading member dashboard…</div>)} />
            <Route path="/member/checkout/:planSlug" element={initialRoute(<MembershipCheckout />, <div className="routeLoading">Loading secure checkout…</div>)} />
            <Route path="/timeline" element={initialRoute(<TimelinePage />, <div className="routeLoading">Loading cultural timeline…</div>)} />
            <Route path="/account" element={initialRoute(<AccountPage />, <div className="routeLoading">Loading account…</div>)} />
            <Route path="/state/:stateName" element={initialRoute(<StateDetailPage />)} />
            <Route path="/festivals" element={initialRoute(<FestivalCalendarPage />, <div className="routeLoading">Loading festival calendar…</div>)} />
            <Route path="/bharat-ai/*" element={initialRoute(<BharatAIPage />, <div className="routeLoading">Opening Bharat AI…</div>)} />
            <Route path="*" element={initialRoute(null)} />
          </Routes>
          <BharatAIPopup />
        </BrowserRouter>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')).render(<Root />);
