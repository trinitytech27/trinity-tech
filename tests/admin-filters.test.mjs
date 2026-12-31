
import test from "node:test";
import assert from "node:assert/strict";
import { filterEnquiries, filterProjects } from "../src/adminFilters.mjs";
const enquiries=[
 {id:"a",read:false,status:"new",created_at:"2026-01-02",data:{name:"Ana",service:"Business",phone:123}},
 {id:"b",read:false,status:"new",created_at:"2026-01-01",data:{name:"Bob",service:"Portfolio"}},
 {id:"c",read:true,status:"closed",created_at:"2026-01-03",data:{name:"Ana",service:"Business"}}
];
test("unread, service and search combine without exposing unrelated rows",()=>{
 assert.deepEqual(filterEnquiries(enquiries,{statusFilter:"unread",serviceFilter:"Business",search:" 123 "}).map(r=>r.id),["a"]);
 assert.deepEqual(filterEnquiries(enquiries,{statusFilter:"unread",serviceFilter:"Portfolio",search:"ana"}),[]);
});
test("status and ordering are applied without mutating source",()=>{
 assert.deepEqual(filterEnquiries(enquiries,{statusFilter:"new",sortOrder:"oldest"}).map(r=>r.id),["b","a"]);
 assert.deepEqual(enquiries.map(r=>r.id),["a","b","c"]);
 assert.deepEqual(filterEnquiries(null),[]);
});
test("project search and exact status can be combined",()=>{
 const rows=[{id:"1",title:"Example",status:"completed"},{id:"2",title:"Example Two",tracking_code:"TT-4",status:"active"}];
 assert.deepEqual(filterProjects(rows,{search:"tt-4",statusFilter:"active"}).map(r=>r.id),["2"]);
 assert.deepEqual(filterProjects(rows,{search:"example",statusFilter:"completed"}).map(r=>r.id),["1"]);
 assert.deepEqual(filterProjects(null),[]);
});
