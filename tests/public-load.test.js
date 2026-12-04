import test from "node:test";
import assert from "node:assert/strict";
import {createTournamentCache,publicSnapshotTtl,createStartupBundleLoader,shouldLoadPublicTournament} from "../src/utils/public-load.js";
function bundle(id,status="completed",matches=[],others=[]){
 return {tournaments:[{id,status},...others],selectedId:id,data:{tournament:{id,status},matches}};
}
test("Private screens do not load public tournament data",()=>{
 assert.equal(shouldLoadPublicTournament("#/admin"),false);
 assert.equal(shouldLoadPublicTournament("#/login"),false);
 assert.equal(shouldLoadPublicTournament("#/register-team"),true);
 assert.equal(shouldLoadPublicTournament("#/"),true);
});
test("Cache uses exact tournament ID and a bounded lifetime",()=>{
 let now=100;
 const cache=createTournamentCache({now:()=>now});
 cache.remember(bundle("a"));
 assert.equal(cache.read("a").data.tournament.id,"a");
 assert.equal(cache.read("b"),null);
 now+=30000;
 assert.equal(cache.read("a"),null);
 assert.equal(publicSnapshotTtl(bundle("a","in_progress",[{status:"live"}]).data),5000);
 assert.equal(publicSnapshotTtl(bundle("a","registration").data),10000);
});
test("Cache drops unpublished or changed-status entries and clears on refresh",()=>{
 const cache=createTournamentCache();
 cache.remember(bundle("a"));
 cache.remember(bundle("b","registration"));
 assert.equal(cache.read("a"),null);
 cache.remember(bundle("a","completed",[],[{id:"b",status:"in_progress"}]));
 assert.equal(cache.read("b"),null);
 assert.ok(cache.read("a"));cache.clear();assert.equal(cache.read("a"),null);
});
test("Cache caps memory and rejects a mismatched tournament",()=>{
 const cache=createTournamentCache({maxEntries:2});
 const all=[{id:"a",status:"completed"},{id:"b",status:"completed"},{id:"c",status:"completed"}];
 for(const t of all)cache.remember(bundle(t.id,t.status,[],all.filter(x=>x.id!==t.id)));
 assert.equal(cache.read("a"),null);assert.ok(cache.read("b"));assert.ok(cache.read("c"));
 cache.remember({...bundle("x"),data:{tournament:{id:"y"}}});
 assert.equal(cache.read("x"),null);
});
test("Bootstrap and StrictMode share a request; expired or cleared data is reloaded",async()=>{
 let now=100,calls=0;
 const loader=createStartupBundleLoader({now:()=>now,fetchBundle:async id=>{calls++;return bundle(id);}});
 const a=loader.load("a"),b=loader.load("a");assert.equal(a,b);
 await a;assert.equal(calls,1);
 assert.equal(loader.load("a"),a);
 now+=5000;await loader.load("a");assert.equal(calls,2);
 loader.clear();await loader.load("a");assert.equal(calls,3);
});
test("Failed startup requests are not retained",async()=>{
 let calls=0;
 const loader=createStartupBundleLoader({fetchBundle:async id=>{if(++calls===1)throw Error("offline");return bundle(id);}});
 await assert.rejects(loader.load("a"),/offline/);await loader.load("a");assert.equal(calls,2);
});
