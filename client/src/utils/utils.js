export function removeFromList(list, itemToRemove) {
  let index = list.indexOf(itemToRemove);
  if (index > -1) {
    list.splice(index, 1);
  }
}

export const cls = (input) =>
  input
    .replace(/\s+/gm, " ")
    .split(" ")
    .filter((cond) => typeof cond === "string")
    .join(" ")
    .trim();

export function validateLRN(LRN) {
  let validationStr = "";
  const trimmedLRN = LRN.trim();
  if (/[^\d]/.test(trimmedLRN)) {
    validationStr += `"${LRN}" contains non-integer characters.`;
    return validationStr;
  }
  if (trimmedLRN.length !== 12) {
    validationStr += `"${LRN}" is not a 12-digit value.`;
    return validationStr;
  }
}

export function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: "smooth", // you can also set this to "auto" or "instant"
  });
}

export function generateCode(name) {
  return name.substr(0, 2).toUpperCase();
}

export function sanitizeString(str) {
  return str.replace(/[^a-zA-Z0-9]/g, "");
}

export function capitalizeFirstLetter(str) {
  return str.charAt(0).toUpperCase() + str.substring(1);
}

export function isSameDate(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}
