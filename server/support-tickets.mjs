
import { randomBytes } from "node:crypto";
const invalid=message=>Object.assign(new Error(message),{status:400});
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const text=(value,label,max)=>{
 if(value==null)return "";
 if(typeof value!=="string"||value.length>max)throw invalid("Invalid "+label+".");
 return value.replace(/[\u0000-\u001f\u007f]/g," ").trim();
};
export function supportTicketInput(body){
 if(!body||typeof body!=="object"||Array.isArray(body))throw invalid("Invalid request.");
 const contact_email=text(body.contactEmail,"contact email",254).toLowerCase();
 const remembered_email=text(body.rememberedEmail,"remembered email",254).toLowerCase();
 const remembered_tracking_id=text(body.rememberedTrackingId,"remembered tracking ID",80);
 const context=text(body.context,"context",500);
 if(!emailPattern.test(contact_email)||remembered_email&&!emailPattern.test(remembered_email))throw invalid("Enter a valid email address.");
 return {contact_email,remembered_email,remembered_tracking_id,context};
}
export const newSupportReference=()=>"TS-"+randomBytes(16).toString("hex").toUpperCase();
