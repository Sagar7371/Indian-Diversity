import {REGIONS,REGION} from './regions.js';
import {RBI_CROPS,RBI_LAND,CROP_YEARS,RBI_SOURCES} from './rbiAgriculture.js';
export {CROP_YEARS};
// DES Agricultural Statistics at a Glance 2024, table 2.3(b) and 2.30.
// Units: million hectares, million tonnes, kg/hectare, percent irrigated in 2022–23.
const statsRows=`
up 20.41 57.51 2817 20.96 60.29 2876 79.20
mp 18.26 41.93 2296 18.28 41.47 2268 71.20
pb 6.76 30.24 4470 6.87 32.54 4737 98.76
rj 15.03 23.81 1584 14.44 21.87 1515 30.55
br 6.26 18.34 2931 6.83 21.20 3106 79.43
tg 5.70 19.38 3401 5.62 20.28 3606 86.43
wb 6.07 18.77 3093 6.15 19.32 3141 53.48
hr 4.52 17.39 3846 4.54 18.44 4058 93.44
mh 11.31 16.73 1479 10.77 14.51 1347 21.43
ka 7.74 14.18 1832 7.47 12.78 1710 30.91
national 132.20 329.69 2494 132.09 332.29 2516 58.38
`.trim().split('\n').map(r=>r.split(' '));
const stats=Object.fromEntries(statsRows.map(([id,...a])=>[id,a.map(Number)]));
const yieldExtra={
 an:[1938,1848],ap:[3301,3134],ar:[1656,1653],as:[2351,2374],ch:[4579,4966],ct:[2319,2281],dl:[3854,3860],ga:[2607,2710],gj:[2309,2320],hp:[2138,2392],jk:[2007,2074],jh:[1548,1436],kl:[3090,2731],mn:[1799,1923],ml:[2439,2334],mz:[1279,1618],nl:[1700,1692],or:[1777,1798],py:[3124,3001],sk:[1610,1577],tn:[3021,2839],tr:[3023,3023],ut:[2367,2532],
};
export function agStats(id,year='2023-24'){
 const idx=CROP_YEARS.indexOf(year),i=idx*3,row=RBI_CROPS[id],land=RBI_LAND[id],landIndex=idx*2;
 const netSown=idx<2?land?.[landIndex]??null:null,netIrrigated=idx<2?land?.[landIndex+1]??null:null;
 return {area:row?.[i]??null,production:row?.[i+1]??null,yield:row?.[i+2]??(idx<2?yieldExtra[id]?.[idx]:null)??null,irrigation:year==='2022-23'?stats[id]?.[6]??null:null,netSown,netIrrigated,landCoverage:netSown>0&&netIrrigated!=null?netIrrigated/netSown*100:null};
}
export const LAND={year:'2023-24',sown:138.992,irrigated:82.417};
export const TRENDS=[['2015-16',251.54],['2016-17',275.11],['2017-18',285.01],['2018-19',285.21],['2019-20',297.50],['2020-21',310.74],['2021-22',315.62],['2022-23',329.69],['2023-24',332.2983],['2024-25',357.7322]];
export const SOILS=[
 ['alluvial','Alluvial soil','Indo-Gangetic and river/delta plains','Rice, wheat, sugarcane, maize and jute','#e0b764'],
 ['black','Black soil','Deccan basaltic plateau','Cotton, soybean, pulses and sorghum','#9e87a6'],
 ['red','Red soil','Peninsular uplands and parts of eastern India','Millets, groundnut, pulses and crops with suitable irrigation','#e17d62'],
 ['laterite','Laterite soil','High-rainfall tropical uplands and Western Ghats','Tea, coffee and cashew with suitable management','#5ebda1'],
 ['desert','Desert soil','Arid north-western tracts','Pearl millet, pulses and mustard where water is suitable','#d4a866'],
 ['mountain','Mountain soil','Himalayan and hill areas','Temperate fruits, maize, tea and vegetables depending on elevation','#88b2dc'],
];
// Illustrative regional agroecological profiles, not a ranked or exhaustive crop inventory.
// Sources: ICAR India BRICS agriculture report and MANAGE agro-climatic study material.
const profiles={
 an:['rice,fruits','alluvial,red','Rain-fed lowlands and island horticulture','Rain-fed farming; small water harvesting systems'],
 ap:['rice,maize,sugarcane,cotton,pulses,fruits','alluvial,red,black','Krishna–Godavari delta; Rayalaseema','Canals, tanks, wells; dryland farming'],
 ar:['rice,maize,fruits','mountain,red','Foothills and river valleys','Rain-fed terraces; local irrigation'],
 as:['rice,tea,jute,mustard,fruits','alluvial,mountain','Brahmaputra and Barak valleys','Rain-fed fields, floodplain irrigation'],
 br:['rice,wheat,maize,pulses,mustard,sugarcane','alluvial','North and south Gangetic plains','Tube wells, canals, monsoon rainfall'],
 ch:['wheat,rice,fruits','alluvial','Peri-urban plains','Limited cultivated land; local irrigation'],
 ct:['rice,maize,pulses','red,alluvial,black','Chhattisgarh plains, Bastar plateau','Rain-fed paddy; tanks and canals'],
 dh:['rice,fruits','alluvial,red','Dadra and Nagar Haveli lowlands; coastal Daman','Rain-fed fields and local water sources'],
 dl:['wheat,rice,fruits,mustard','alluvial','Peri-urban Yamuna plains','Wells and canals where available'],
 ga:['rice,fruits','laterite,alluvial','Coastal lowlands; lateritic uplands','Monsoon rainfall and local water harvesting'],
 gj:['cotton,wheat,maize,mustard,pulses,sugarcane,fruits','black,alluvial,desert','Saurashtra, mainland plains, Kachchh','Canals, wells and drip irrigation'],
 hr:['rice,wheat,mustard,cotton,sugarcane','alluvial,desert','North-western Indo-Gangetic plains','Canals and tube wells'],
 hp:['maize,wheat,fruits','mountain','Kullu, Kangra and other hill valleys','Terrace cultivation; channels and rain-fed orchards'],
 jk:['rice,maize,wheat,fruits','mountain,alluvial','Kashmir Valley and Jammu foothills','Streams, channels, irrigated orchards and fields'],
 jh:['rice,maize,pulses,fruits','red,laterite','Chota Nagpur plateau and valley bottoms','Rain-fed farming, tanks and ponds'],
 ka:['rice,maize,sugarcane,cotton,coffee,pulses,fruits','red,black,laterite','Northern plateau; Malnad and Cauvery basin','Reservoir canals, wells, rain-fed coffee'],
 kl:['rice,tea,coffee,fruits','laterite,alluvial','Kuttanad wetlands; Western Ghats','Rain-fed plantation farming, canals and canalside fields'],
 la:['fruits','mountain,desert','High-altitude Indus and tributary valleys; barley and apricot also grown','Snowmelt-fed channels; short growing season'],
 ld:['fruits','','Coral islands; coconut-based horticulture','Freshwater is limited; rainfall and local water conservation'],
 mp:['wheat,soybean,pulses,maize,cotton,mustard','black,red,alluvial','Malwa plateau, Narmada valley, Bundelkhand','Wells, reservoirs, rain-fed soybean'],
 mh:['cotton,soybean,sugarcane,pulses,fruits,maize','black,laterite','Vidarbha, Marathwada, western Maharashtra and Konkan','Rain-fed systems, wells, canals and drip irrigation'],
 mn:['rice,maize,pulses,fruits','alluvial,mountain','Imphal valley and hill terraces','Monsoon rain, valley irrigation and terraces'],
 ml:['rice,maize,fruits,tea','mountain,laterite','Khasi, Jaintia and Garo hills','Rain-fed hill farming; water harvesting'],
 mz:['rice,maize,fruits','mountain,red','Hill slopes and valley bottomlands','Rain-fed hill agriculture; terraces'],
 nl:['rice,maize,pulses,fruits','mountain,red','Hills and valley terraces','Rain-fed terrace and valley cultivation'],
 or:['rice,pulses,maize,fruits','alluvial,red,laterite','Mahanadi delta and uplands','Canals, rain-fed fields, tanks'],
 py:['rice,sugarcane,pulses,fruits','alluvial','Puducherry and Karaikal coastal plains','Canals, groundwater and tanks'],
 pb:['rice,wheat,maize,cotton,sugarcane,mustard','alluvial','Central and south-western Punjab','Canals and tube wells'],
 rj:['wheat,mustard,pulses,maize,cotton','desert,alluvial,black','Thar margins, eastern plains, south-east plateau','Canals, wells and rain-fed dryland crops'],
 sk:['maize,rice,fruits','mountain','Eastern Himalayan terraces; cardamom also grown','Rain-fed terraces and local streams'],
 tn:['rice,sugarcane,cotton,maize,pulses,tea,coffee,fruits','red,black,alluvial,laterite','Cauvery delta, dry interior, Nilgiri hills','Tanks, canals, bore wells and rain-fed systems'],
 tg:['rice,cotton,maize,pulses,soybean','black,red','Godavari and Krishna basins; Deccan plateau','Reservoirs, canals, tanks and wells'],
 tr:['rice,tea,fruits','alluvial,red,laterite','Lowland valleys and hill slopes','Monsoon rainfall, local irrigation'],
 up:['wheat,rice,sugarcane,pulses,mustard,maize,fruits','alluvial','Upper, middle and eastern Gangetic plains; Bundelkhand','Canals, tube wells and rain-fed dryland farming'],
 ut:['rice,wheat,maize,fruits','mountain,alluvial','Terai, Doon valley and hill terraces','Canals in plains; springs and rain-fed hills'],
 wb:['rice,jute,tea,fruits,maize,pulses','alluvial,mountain,laterite','Ganga delta, northern plains, Darjeeling hills','Canals, wells and monsoon rainfall'],
};
export const AG_PROFILES=Object.fromEntries(REGIONS.map(r=>{const [c,s,areas,water]=profiles[r.id];return [r.id,{...r,crops:c.split(','),soils:s?s.split(','):[],areas,water}];}));
export const CROPS=[
 ['rice','Rice','Kharif; also Rabi/summer in irrigated areas','Alluvial and clayey soils','wb,up,pb,ap,tg,ct,or','Staple foodgrain; monsoon and irrigated paddy systems','rice paddy field India'],
 ['wheat','Wheat','Rabi','Fertile well-drained alluvial soils','up,mp,pb,hr,rj,br','Major winter staple and flour crop','wheat growing field India'],
 ['maize','Maize','Kharif; Rabi and spring in some regions','Well-drained loam','ka,mp,mh,br,tg','Food, feed and industrial starch','maize corn crop field India'],
 ['sugarcane','Sugarcane','Planting varies by region; long-duration crop','Deep fertile loam','up,mh,ka,tn,gj','Sugar, jaggery, ethanol and rural industries','sugarcane cultivation India field'],
 ['cotton','Cotton','Mostly Kharif','Black and well-drained soils','gj,mh,tg,rj,pb','Natural textile fibre and cottonseed','cotton boll field India'],
 ['mustard','Mustard','Rabi','Well-drained alluvial or loam','rj,hr,mp,up','Oilseed and condiment crop','yellow mustard field India'],
 ['pulses','Pulses','Kharif and Rabi depending on species','Well-drained loam and dryland soils','mp,rj,mh,up,ka','Plant protein and legumes in crop rotations','chickpea pigeon pea crop India field'],
 ['tea','Tea','Perennial; plucking seasons vary','Acidic, well-drained upland soil','as,wb,tn,kl','Plantation beverage and employment','tea plantation Assam India'],
 ['coffee','Coffee','Perennial; harvest varies','Well-drained acidic organic-rich soil','ka,kl,tn','Shade-grown plantation beverage','coffee plantation Karnataka India'],
 ['jute','Jute','Warm wet spring/monsoon season','Fertile alluvial floodplain soil','wb,as,br','Natural fibre for sacks and textiles','jute crop field West Bengal India'],
 ['soybean','Soybean','Kharif','Well-drained black soils','mp,mh,rj','Oilseed, protein and animal feed','soybean crop field India'],
 ['fruits','Fruits & vegetables','Varies by crop, climate and irrigation','Varies widely; loam often suitable','mh,up,ap,tn,wb,hp,jk','Nutrition, horticulture, markets and processing','Indian vegetable fruit farm orchard'],
].map(([id,name,season,soil,regions,importance,keyword])=>({id,name,season,soil,regions:regions.split(','),importance,keyword}));
export const CROP=Object.fromEntries(CROPS.map(c=>[c.id,c]));
export const SEASONS=[
 {id:'kharif',name:'Kharif',sow:'June–July',harvest:'September–November',sowMonths:[5,6],harvestMonths:[8,9,10],crops:['rice','maize','cotton','soybean','pulses'],description:'Monsoon-season crops. Timing moves with onset of rain and local varieties.'},
 {id:'rabi',name:'Rabi',sow:'October–December',harvest:'March–April',sowMonths:[9,10,11],harvestMonths:[2,3],crops:['wheat','mustard','pulses','maize'],description:'Cool-season crops, often supported by irrigation.'},
 {id:'zaid',name:'Zaid',sow:'March–April',harvest:'May–June',sowMonths:[2,3],harvestMonths:[4,5],crops:['fruits','maize','pulses'],description:'Short summer cycle between Rabi and Kharif, often irrigated. Examples include cucurbits and summer mung.'},
];
export const SCHEMES=[
 ['PM-KISAN','Income support for eligible farmer families. Verify eligibility and application details on the official portal.','https://pmkisan.gov.in/'],
 ['Pradhan Mantri Fasal Bima Yojana','Crop insurance information, notified crops and enrolment resources.','https://pmfby.gov.in/'],
 ['Kisan Credit Card','Institutional crop credit information and official eligibility guidance.','https://www.myscheme.gov.in/schemes/kcc'],
 ['Soil Health Card','Soil testing, nutrient status and soil-health information.','https://soilhealth.dac.gov.in/'],
];
export const STATE_SCHEMES={
 or:['CM-KISAN','https://cmkisan.odisha.gov.in/'],
 mh:['Agricultural schemes — Maharashtra MahaDBT','https://mahadbt.maharashtra.gov.in/Farmer/'],
};
const des='https://desagri.gov.in/wp-content/uploads/2025/11/Agricultural-Statistics-at-a-Glance-2024_%E0%A4%95%E0%A5%83%E0%A4%B7%E0%A4%BF-%E0%A4%B8%E0%A4%BE%E0%A4%82%E0%A4%96%E0%A5%8D%E0%A4%AF%E0%A4%BF%E0%A4%95%E0%A5%80-%E0%A4%8F%E0%A4%95-%E0%A4%9D%E0%A4%B2%E0%A4%95-2024.pdf';
export const AG_SOURCES=[
 ...RBI_SOURCES,
 ['DES — Agricultural Statistics at a Glance 2024, foodgrains table 2.3(b)',des+'#page=46'],
 ['DES — state-wise yield, table 2.30',des+'#page=110'],
 ['DES — Land Use Statistics 2024–25, net sown/irrigated area','https://desagri.gov.in/wp-content/uploads/2026/06/LUS-2024-25.pdf#page=98'],
 ['ICAR — India agriculture and agro-climatic zones','https://www.icar.gov.in/sites/default/files/Circulars/India_BRICS_Agriculture_Report.pdf'],
 ['MANAGE — agro-climatic study material','https://www.manage.gov.in/publications/eBooks/DAESI_%20Vol%20I_Study%20Material.pdf'],
 ['Official farming crop calendar / agricultural statistics','https://nccd.gov.in/uploads/Agricultural_Statisitcs_at_a_Glance_2024_25_11da3cd37d.pdf#page=443'],
 ['IMD Agromet — advisories','https://imdagrimet.gov.in/AGNARP.php']
];
