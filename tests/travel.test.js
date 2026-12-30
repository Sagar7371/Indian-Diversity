import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import { travelRouter } from '../backend/routes/travel.js';

test('travel API validates coordinates, preserves provider errors and serves named places / Commons thumbnails',async()=>{
  const app=express();
  app.use('/travel',travelRouter);
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const realFetch=globalThis.fetch;
  const base='http://127.0.0.1:'+server.address().port+'/travel/';
  let query='';
  try{
    globalThis.fetch=async(url,options)=>{
      const value=String(url);
      if(value.includes('overpass-api.de')){
        query=new URLSearchParams(options.body).get('data');
        const named={type:'node',id:1,lat:27.17,lon:78.01,tags:{name:'ताज महल', 'name:en':'Taj Mahal',tourism:'attraction'}};
        return new Response(JSON.stringify({elements:[named,named,{type:'node',id:2,lat:27.18,lon:78.02,tags:{name:'Hotel',tourism:'hotel'}}]}));
      }
      if(value.includes('en.wikipedia.org'))return new Response(JSON.stringify({query:{pages:{1:{title:'Taj Mahal',pageimage:'Taj_Mahal.jpg',coordinates:[{lat:27.17,lon:78.01}]}}}}));
      if(value.includes('commons.wikimedia.org')) {
        if(value.includes('busy'))return new Response(JSON.stringify({error:{code:'cirrussearch-too-busy-error'}}));
        return new Response(JSON.stringify({query:{pages:{1:{title:'File:Taj Mahal.jpg',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/example.jpg',thumburl:'https://thumb.wikimedia.org/wikipedia/commons/thumb/example.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Taj_Mahal.jpg',extmetadata:{Artist:{value:'Example'},LicenseShortName:{value:'CC BY-SA 4.0'}}}]}}}}));
      }
      throw new Error('Unexpected provider '+value);
    };
    const invalid=await realFetch(base+'weather?lat=&lon=80');
    assert.equal(invalid.status,400);
    const places=await realFetch(base+'places?lat=27.17&lon=78.01&radius=15000');
    assert.equal(places.status,200);
    const data=await places.json();
    assert.equal(data.results.length,2);
    assert.equal(data.results[0].name,'Taj Mahal');
    assert.match(query,/\["name"\]/);
    assert.match(query,/out center tags 24/);
    assert.match(query,/out center tags 12/);
    assert.match(query,/out center tags 20/);
    const photos=await realFetch(base+'place-photos?q=Taj%20Mahal');
    const photoData=await photos.json();
    assert.equal(photoData.results.length,1);
    assert.match(photoData.results[0].thumbUrl,/^https:\/\/thumb\.wikimedia\.org/);
    assert.equal(photoData.results[0].license,'CC BY-SA 4.0');
    const busy=await realFetch(base+'place-photos?q=busy');
    assert.equal(busy.status,503);
    assert.equal((await busy.json()).success,false);
    const mapped=await realFetch(base+'place-photos?'+new URLSearchParams({q:'busy',name:'Taj Mahal',lat:27.17,lon:78.01,article:'https://en.wikipedia.org/wiki/Taj_Mahal'}));
    assert.equal(mapped.status,200);
    assert.equal((await mapped.json()).results.length,1);
    const nearby=await realFetch(base+'place-photos?'+new URLSearchParams({q:'busy',name:'Taj Mahal',lat:27.17,lon:78.01}));
    assert.equal(nearby.status,200);
    assert.equal((await nearby.json()).results.length,1);
    const wrongLocation=await realFetch(base+'place-photos?'+new URLSearchParams({q:'busy',name:'Taj Mahal',lat:20,lon:78}));
    assert.equal(wrongLocation.status,503);
  }finally{
    globalThis.fetch=realFetch;
    await new Promise(resolve=>server.close(resolve));
  }
});
