import { siteTypes } from "./content";
import { typeById } from "./booking";

export type WebsiteDomain = (typeof siteTypes)[number];

const bookingIds: Record<string, string> = {
 business:"business", ecommerce:"ecommerce", booking:"booking", portfolio:"portfolio",
 restaurant:"restaurant", shop:"catalogue", blog:"blog", agency:"agency",
 educational:"school", quiz:"quiz", landing:"landing", invitation:"invitation",
 survey:"survey", gallery:"photography", custom:"webapp"
};

export const websiteDomain = (key: string | null | undefined) => siteTypes.find(t=>t.key===key);
export const domainServiceLink = (t: WebsiteDomain) => "/services?type="+encodeURIComponent(t.key);
export const domainBookingType = (t: WebsiteDomain) => typeById(bookingIds[t.key]);
export const domainProjectLink = (t: WebsiteDomain) => "/project?type="+encodeURIComponent(bookingIds[t.key]);
