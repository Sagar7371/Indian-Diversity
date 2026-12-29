const API=(import.meta.env.VITE_API_BASE_URL||(import.meta.env.DEV?'http://localhost:5000':'')).replace(/\/$/,'');
const tokenKey='indian-diversity-account-token';
export async function premiumRequest(path,options={}){
  const token=localStorage.getItem(tokenKey);
  const form=options.body instanceof FormData;
  const headers={...(form?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{}),...options.headers};
  const response=await fetch(API+'/api/premium'+path,{...options,headers,body:options.body===undefined?undefined:form?options.body:JSON.stringify(options.body)});
  if(options.photo&&response.ok)return response.blob();
  const data=await response.json().catch(()=>({}));
  if(!response.ok||data.success!==true){const error=new Error(data.error||'Premium service is unavailable. Please check your connection and backend.');error.status=response.status;throw error;}
  return data;
}
export const premiumLink=(experience='',item='',view='')=>{
  const params=new URLSearchParams({section:'premium'});
  if(experience)params.set('experience',experience);
  if(item)params.set('item',item);
  if(view)params.set('view',view);
  return '/member?'+params;
};
export const mapLink=(item)=>Number.isFinite(item.lat)&&Number.isFinite(item.lon)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(item.lat+','+item.lon):'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([item.title||item.name,item.region,item.state,'India'].filter(Boolean).join(' '));
export const directionsLink=(item)=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(item.lat+','+item.lon);
