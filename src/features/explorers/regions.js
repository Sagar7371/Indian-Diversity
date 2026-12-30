// Representative city coordinates (approximate city centres), not statewide observations.
const rows = [
['an','Andaman & Nicobar Islands','UT','Sri Vijaya Puram',11.67,92.74],
['ap','Andhra Pradesh','State','Amaravati',16.57,80.36],
['ar','Arunachal Pradesh','State','Itanagar',27.10,93.62],
['as','Assam','State','Guwahati',26.14,91.74],
['br','Bihar','State','Patna',25.59,85.14],
['ch','Chandigarh','UT','Chandigarh',30.73,76.78],
['ct','Chhattisgarh','State','Raipur',21.25,81.63],
['dh','Dadra & Nagar Haveli and Daman & Diu','UT','Daman',20.40,72.83],
['dl','Delhi','UT','New Delhi',28.61,77.21],
['ga','Goa','State','Panaji',15.49,73.83],
['gj','Gujarat','State','Gandhinagar',23.22,72.65],
['hr','Haryana','State','Karnal',29.69,76.99],
['hp','Himachal Pradesh','State','Shimla',31.10,77.17],
['jk','Jammu & Kashmir','UT','Srinagar',34.08,74.80],
['jh','Jharkhand','State','Ranchi',23.34,85.31],
['ka','Karnataka','State','Bengaluru',12.97,77.59],
['kl','Kerala','State','Thiruvananthapuram',8.52,76.94],
['la','Ladakh','UT','Leh',34.15,77.58],
['ld','Lakshadweep','UT','Kavaratti',10.56,72.64],
['mp','Madhya Pradesh','State','Bhopal',23.26,77.41],
['mh','Maharashtra','State','Mumbai',19.08,72.88],
['mn','Manipur','State','Imphal',24.82,93.95],
['ml','Meghalaya','State','Shillong',25.58,91.89],
['mz','Mizoram','State','Aizawl',23.73,92.72],
['nl','Nagaland','State','Kohima',25.67,94.11],
['or','Odisha','State','Bhubaneswar',20.30,85.82],
['py','Puducherry','UT','Puducherry',11.94,79.81],
['pb','Punjab','State','Ludhiana',30.90,75.86],
['rj','Rajasthan','State','Jaipur',26.91,75.79],
['sk','Sikkim','State','Gangtok',27.34,88.61],
['tn','Tamil Nadu','State','Chennai',13.08,80.27],
['tg','Telangana','State','Hyderabad',17.39,78.49],
['tr','Tripura','State','Agartala',23.83,91.29],
['up','Uttar Pradesh','State','Lucknow',26.85,80.95],
['ut','Uttarakhand','State','Dehradun',30.32,78.03],
['wb','West Bengal','State','Kolkata',22.57,88.36],
];
export const REGIONS = rows.map(([id,name,kind,city,lat,lon])=>({id,name,kind,city,lat,lon}));
export const REGION = Object.fromEntries(REGIONS.map(r=>[r.id,r]));
export const fmt = (v,d=0)=>v==null||!Number.isFinite(v)?'—':new Intl.NumberFormat('en-IN',{maximumFractionDigits:d}).format(v);
export const pct=(n,d)=>Number.isFinite(n)&&Number.isFinite(d)&&d>0?100*n/d:null;
export const readStorage=(key)=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
export const writeStorage=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
