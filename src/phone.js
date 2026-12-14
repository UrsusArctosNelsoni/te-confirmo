import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength } from "libphonenumber-js/max";

const names = new Intl.DisplayNames(["es"], {type:"region"});
const fold = s => String(s).trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const countries = new Map(getCountries().flatMap(code => [[fold(code),code],[fold(names.of(code)),code]]));
for (const [alias,code] of [["usa","US"],["eeuu","US"],["united states","US"],["uk","GB"],["united kingdom","GB"],["spain","ES"]]) countries.set(alias,code);

export function checkPhone(value, expectedCountry="") {
  const country = expectedCountry && countries.get(fold(expectedCountry));
  const invalid = error => ({number:"",error});
  if (expectedCountry && !country) return invalid("Revisa el país del teléfono. Usa su código de dos letras.");
  let digits = String(value ?? "").trim().replace(/[\s.()\-]/g,"").replace(/^00/,"+");
  if (!digits) return invalid("Falta el teléfono.");
  if (!/^\+?\d+$/.test(digits)) return invalid("Usa un solo número, sin letras ni extensiones.");
  if ((!country || country==="MX") && /^\+?521\d{10}$/.test(digits)) digits="+52"+digits.slice(-10);
  if ((!country || country==="MX") && /^52\d{10}$/.test(digits)) digits="+"+digits;
  const explicit=digits.startsWith("+");
  const region=country || "MX";
  if (!explicit && region==="MX" && digits.length!==10)
    return invalid("México requiere 10 dígitos. Para otro país, incluye su prefijo con +.");
  const parsed=parsePhoneNumberFromString(digits,{defaultCountry:region,extract:false});
  if (!parsed || !parsed.isValid() || (explicit && parsed.number!==digits)) {
    const reason=validatePhoneNumberLength(digits,region);
    if(reason==="TOO_SHORT") return invalid("Faltan dígitos para ese prefijo.");
    if(reason==="TOO_LONG") return invalid("Sobran dígitos para ese prefijo.");
    return invalid("Revisa el prefijo y los dígitos del teléfono.");
  }
  if(country && parsed.country!==country) return invalid("El prefijo no corresponde al país indicado.");
  return {number:parsed.number, country:parsed.country, label:parsed.country ? names.of(parsed.country) : "+"+parsed.countryCallingCode, error:""};
}
export function needsManualInvitation(guest) {
  return guest.phone?.startsWith("+1") && checkPhone(guest.phone).country === "US";
}

export function pendingManualInvitation(guest) {
  return guest.status === "Pendiente" && needsManualInvitation(guest) && guest.manuallyContactedPhone !== guest.phone;
}

export const normalizePhone = value => checkPhone(value).number;
export const sendablePhone = guest => !!guest.phone && checkPhone(guest.phone,guest.phoneCountry).number===guest.phone;

export const dialingCountries = getCountries().map(code => ({
  code, name:names.of(code), prefix:"+"+getCountryCallingCode(code),
  flag:String.fromCodePoint(...Array.from(code,letter=>127397+letter.charCodeAt(0)))
})).sort((a,b)=>a.name.localeCompare(b.name,"es"));

export function editablePhone(value, expectedCountry) {
  const checked=checkPhone(value);
  const country=countries.get(fold(expectedCountry || "")) || checked.country || (checked.number ? "" : "MX");
  const parsed=checked.number && parsePhoneNumberFromString(checked.number);
  return {country, value:parsed && parsed.country===country ? parsed.nationalNumber : String(value || "")};
}
