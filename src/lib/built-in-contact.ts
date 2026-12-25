/** The contact details written into the website, used until the owner saves others in Settings. */
import { company } from "@/data/companyData";
import type { ContactValues } from "./public-map";

export const BUILT_IN_CONTACT: ContactValues = {
  phone: company.phone,
  whatsapp: company.whatsapp,
  emailInfo: company.emails.info,
  emailSales: company.emails.sales,
  address: company.address,
  hours: company.hours.display,
};
